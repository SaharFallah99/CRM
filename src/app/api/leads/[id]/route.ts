import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { leadUpdateSchema } from "@/lib/validators";
import { LEAD_STATUS_MAP } from "@/lib/constants";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

async function loadOwned(id: string, actor: { id: string; role: string }) {
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead) throw new ApiError(404, "لید یافت نشد");
  if (isScoped(actor.role) && lead.ownerId !== actor.id) {
    throw new ApiError(403, "این لید به کارشناس دیگری تخصیص یافته است");
  }
  return lead;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:view")) throw new ApiError(403, "دسترسی ندارید");
    const { id } = await ctx.params;
    await loadOwned(id, actor);

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, color: true, phone: true } },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 40,
          include: { user: { select: { id: true, name: true, color: true } } },
        },
        tasks: { orderBy: { dueAt: "asc" }, include: { assignee: { select: { id: true, name: true, color: true } } } },
      },
    });

    return ok({ lead });
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:edit")) throw new ApiError(403, "اجازه ویرایش لید ندارید");
    const { id } = await ctx.params;
    const before = await loadOwned(id, actor);

    const body = await req.json().catch(() => ({}));
    const data = leadUpdateSchema.parse(body);

    if (isScoped(actor.role)) delete data.ownerId;

    if (data.ownerId !== undefined && data.ownerId !== before.ownerId && !can(actor.role, "leads:assign")) {
      throw new ApiError(403, "اجازه تغییر کارشناس مسئول را ندارید");
    }

    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.company !== undefined ? { company: data.company } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.score !== undefined ? { score: data.score } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.ownerId !== undefined ? { ownerId: data.ownerId } : {}),
      },
      include: { owner: { select: { id: true, name: true, color: true } } },
    });

    if (data.status && data.status !== before.status) {
      await prisma.activity.create({
        data: {
          type: "SYSTEM",
          body: `وضعیت لید از «${LEAD_STATUS_MAP[before.status]?.label ?? before.status}» به «${
            LEAD_STATUS_MAP[data.status]?.label ?? data.status
          }» تغییر کرد`,
          userId: actor.id,
          leadId: id,
        },
      });
    }

    if (data.ownerId !== undefined && data.ownerId !== before.ownerId) {
      const owner = data.ownerId
        ? await prisma.user.findUnique({ where: { id: data.ownerId }, select: { name: true } })
        : null;
      await prisma.activity.create({
        data: {
          type: "SYSTEM",
          body: owner ? `لید به ${owner.name} واگذار شد` : "کارشناس مسئول لید حذف شد",
          userId: actor.id,
          leadId: id,
        },
      });
    }

    return ok({ lead });
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:delete")) throw new ApiError(403, "اجازه حذف لید ندارید");
    const { id } = await ctx.params;
    await loadOwned(id, actor);

    await prisma.lead.delete({ where: { id } });
    return ok({ deleted: true });
  });
}
