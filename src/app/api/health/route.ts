import { prisma } from "@/lib/prisma";
import { ok, guard } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { redisStatus } from "@/lib/redis";
import { queueMode } from "@/lib/queue";

export const runtime = "nodejs";

export async function GET() {
  return guard(async () => {
    await requireUser();

    const started = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatency = Date.now() - started;

    return ok({
      database: { status: "connected", latency: dbLatency },
      redis: await redisStatus(),
      queue: await queueMode(),
      sms: process.env.KAVENEGAR_API_KEY ? "kavenegar" : "simulated",
      email: process.env.SMTP_HOST ? "smtp" : "simulated",
      time: new Date().toISOString(),
    });
  });
}
