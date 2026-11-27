import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { enqueueCampaign } from "@/lib/queue";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "campaigns:send")) throw new ApiError(403, "اجازه ارسال کمپین ندارید");
    const { id } = await ctx.params;

    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) throw new ApiError(404, "کمپین یافت نشد");
    if (campaign.status === "QUEUED" || campaign.status === "SENDING" || campaign.status === "DONE") {
      throw new ApiError(400, "این کمپین قبلاً ارسال شده یا در صف ارسال است");
    }

    const pending = await prisma.message.count({ where: { campaignId: id, status: "PENDING" } });
    if (pending === 0) throw new ApiError(400, "پیامی برای ارسال باقی نمانده است");

    await prisma.campaign.update({
      where: { id },
      data: { status: "QUEUED", startedAt: new Date(), sentCount: 0, failedCount: 0 },
    });

    const backend = await enqueueCampaign(id);

    return ok({ queued: true, backend, count: pending });
  });
}
