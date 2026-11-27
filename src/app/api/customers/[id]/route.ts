import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { customerUpdateSchema } from "@/lib/validators";
import { STAGE_MAP } from "@/lib/constants";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

async function loadOwned(id: string, actor: { id: string; role: string }) {
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) throw new ApiError(404, "مشتری یافت نشد");
  if (isScoped(actor.role) && customer.ownerId !== actor.id) {
    throw new ApiError(403, "این مشتری به کارشناس دیگری تخصیص یافته است");
  }
  return customer;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:view")) throw new ApiError(403, "دسترسی ندارید");
    const { id } = await ctx.params;
    await loadOwned(id, actor);

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, color: true, phone: true, role: true } },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 60,
          include: { user: { select: { id: true, name: true, color: true } } },
        },
        tasks: {
          orderBy: { dueAt: "asc" },
          take: 40,
          include: { assignee: { select: { id: true, name: true, color: true } } },
        },
      },
    });

    return ok({ customer });
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:edit")) throw new ApiError(403, "اجازه ویرایش مشتری ندارید");
    const { id } = await ctx.params;
    const before = await loadOwned(id, actor);

    const body = await req.json().catch(() => ({}));
    const data = customerUpdateSchema.parse(body);

    if (isScoped(actor.role)) delete data.ownerId;

    if (data.ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: data.ownerId }, select: { id: true, active: true } });
      if (!owner || !owner.active) throw new ApiError(400, "کارشناس انتخابی معتبر نیست");
    }

    if (data.ownerId !== undefined && data.ownerId !== before.ownerId) {
      if (!can(actor.role, "customers:assign")) throw new ApiError(403, "اجازه تغییر کارشناس مسئول را ندارید");
    }

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.company !== undefined ? { company: data.company } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.stage !== undefined ? { stage: data.stage } : {}),
        ...(data.stage ? { wonAt: data.stage === "WON" ? (before.wonAt ?? new Date()) : null } : {}),
        ...(data.value !== undefined ? { value: data.value } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
        ...(data.ownerId !== undefined ? { ownerId: data.ownerId } : {}),
      },
      include: { owner: { select: { id: true, name: true, color: true } } },
    });

    if (data.stage && data.stage !== before.stage) {
      await prisma.activity.create({
        data: {
          type: "STAGE",
          body: `مرحله از «${STAGE_MAP[before.stage]?.label ?? before.stage}» به «${STAGE_MAP[data.stage]?.label ?? data.stage}» تغییر کرد`,
          userId: actor.id,
          customerId: id,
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
          body: owner ? `مشتری به ${owner.name} واگذار شد` : "کارشناس مسئول مشتری حذف شد",
          userId: actor.id,
          customerId: id,
        },
      });
    }

    return ok({ customer });
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:delete")) throw new ApiError(403, "اجازه حذف مشتری ندارید");
    const { id } = await ctx.params;
    await loadOwned(id, actor);

    await prisma.customer.delete({ where: { id } });
    return ok({ deleted: true });
  });
}
