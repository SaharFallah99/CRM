import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "campaigns:view")) throw new ApiError(403, "دسترسی ندارید");
    const { id } = await ctx.params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, color: true } },
        messages: { orderBy: { createdAt: "asc" }, take: 500 },
      },
    });
    if (!campaign) throw new ApiError(404, "کمپین یافت نشد");

    return ok({ campaign });
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "campaigns:create")) throw new ApiError(403, "دسترسی ندارید");
    const { id } = await ctx.params;

    const campaign = await prisma.campaign.findUnique({ where: { id } });
    if (!campaign) throw new ApiError(404, "کمپین یافت نشد");
    if (campaign.status === "SENDING") throw new ApiError(400, "کمپین در حال ارسال است و قابل حذف نیست");

    await prisma.campaign.delete({ where: { id } });
    return ok({ deleted: true });
  });
}
