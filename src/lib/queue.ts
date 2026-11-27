import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "./prisma";
import { getRedis } from "./redis";
import { sendSms } from "./providers/sms";
import { sendEmail } from "./providers/email";

const QUEUE_NAME = "crm-campaigns";

type GlobalQueue = {
  __crmQueue?: Queue | null;
  __crmWorker?: Worker | null;
  __crmQueueInit?: Promise<Queue | null> | null;
  __crmMemoryJobs?: string[];
  __crmMemoryRunning?: boolean;
};

const g = globalThis as unknown as GlobalQueue;

async function processCampaign(campaignId: string): Promise<void> {
  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return;
  if (campaign.status === "DONE" || campaign.status === "SENDING") return;

  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: "SENDING", startedAt: campaign.startedAt ?? new Date() },
  });

  const messages = await prisma.message.findMany({
    where: { campaignId, status: "PENDING" },
    orderBy: { createdAt: "asc" },
  });

  const BATCH = 10;
  for (let i = 0; i < messages.length; i += BATCH) {
    const batch = messages.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (m) => {
        try {
          if (campaign.channel === "EMAIL") {
            const html = campaign.body
              .split("\n")
              .map((line) => `<p style="margin:0 0 8px">${line}</p>`)
              .join("");
            await sendEmail(m.recipient, campaign.subject || campaign.name, html);
          } else {
            await sendSms(m.recipient, campaign.body);
          }
          await prisma.message.update({
            where: { id: m.id },
            data: { status: "SENT", sentAt: new Date() },
          });
        } catch (err) {
          await prisma.message.update({
            where: { id: m.id },
            data: {
              status: "FAILED",
              error: (err instanceof Error ? err.message : "خطای نامشخص").slice(0, 300),
            },
          });
        }
      }),
    );

    const grouped = await prisma.message.groupBy({
      by: ["status"],
      where: { campaignId },
      _count: { _all: true },
    });
    const sent = grouped.find((x) => x.status === "SENT")?._count._all ?? 0;
    const failed = grouped.find((x) => x.status === "FAILED")?._count._all ?? 0;
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { sentCount: sent, failedCount: failed },
    });
  }

  const grouped = await prisma.message.groupBy({
    by: ["status"],
    where: { campaignId },
    _count: { _all: true },
  });
  const sent = grouped.find((x) => x.status === "SENT")?._count._all ?? 0;
  const failed = grouped.find((x) => x.status === "FAILED")?._count._all ?? 0;

  await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: "DONE", sentCount: sent, failedCount: failed, finishedAt: new Date() },
  });
}

function makeConnection(): IORedis {
  return new IORedis(process.env.REDIS_URL as string, {
    maxRetriesPerRequest: null,
    enableOfflineQueue: true,
  });
}

/** Lazily boots the BullMQ queue + worker when Redis is reachable. */
async function getQueue(): Promise<Queue | null> {
  if (g.__crmQueue !== undefined) return g.__crmQueue;
  if (g.__crmQueueInit) return g.__crmQueueInit;

  g.__crmQueueInit = (async () => {
    const redis = await getRedis();
    if (!redis) {
      g.__crmQueue = null;
      return null;
    }
    try {
      const queue = new Queue(QUEUE_NAME, { connection: makeConnection() });
      const worker = new Worker(
        QUEUE_NAME,
        async (job) => {
          if (job.name === "send-campaign") {
            await processCampaign(job.data.campaignId as string);
          }
        },
        { connection: makeConnection(), concurrency: 2 },
      );
      worker.on("failed", (job, err) => {
        console.error(`[queue] job ${job?.id} failed:`, err.message);
      });
      g.__crmQueue = queue;
      g.__crmWorker = worker;
      return queue;
    } catch (err) {
      console.error("[queue] falling back to in-memory queue:", err);
      g.__crmQueue = null;
      return null;
    }
  })();

  return g.__crmQueueInit;
}

async function drainMemoryQueue(): Promise<void> {
  if (g.__crmMemoryRunning) return;
  g.__crmMemoryRunning = true;
  try {
    while (g.__crmMemoryJobs && g.__crmMemoryJobs.length > 0) {
      const id = g.__crmMemoryJobs.shift() as string;
      try {
        await processCampaign(id);
      } catch (err) {
        console.error("[queue:memory] campaign failed:", err);
      }
    }
  } finally {
    g.__crmMemoryRunning = false;
  }
}

/** Adds a campaign to the send queue. Returns the backend that was used. */
export async function enqueueCampaign(campaignId: string): Promise<"redis" | "memory"> {
  const queue = await getQueue();
  if (queue) {
    await queue.add(
      "send-campaign",
      { campaignId },
      { jobId: `campaign-${campaignId}-${Date.now()}`, removeOnComplete: 200, removeOnFail: 200, attempts: 2 },
    );
    return "redis";
  }

  g.__crmMemoryJobs ??= [];
  g.__crmMemoryJobs.push(campaignId);
  setTimeout(() => {
    void drainMemoryQueue();
  }, 30);
  return "memory";
}

export async function queueMode(): Promise<"redis" | "memory"> {
  const queue = await getQueue();
  return queue ? "redis" : "memory";
}
