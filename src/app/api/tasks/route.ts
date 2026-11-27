import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { taskCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "tasks:view")) throw new ApiError(403, "دسترسی به تسک‌ها ندارید");

    const sp = req.nextUrl.searchParams;
    const from = sp.get("from");
    const to = sp.get("to");
    const status = sp.get("status");
    const assigneeFilter = sp.get("assigneeId");
    const q = sp.get("q")?.trim();

    const where: Prisma.TaskWhereInput = {};

    if (isScoped(actor.role)) where.assigneeId = actor.id;
    else if (assigneeFilter && assigneeFilter !== "ALL") where.assigneeId = assigneeFilter;

    if (from || to) {
      where.dueAt = {};
      if (from && !Number.isNaN(new Date(from).getTime())) where.dueAt.gte = new Date(from);
      if (to && !Number.isNaN(new Date(to).getTime())) where.dueAt.lte = new Date(to);
    }

    if (status === "open") where.status = { in: ["TODO", "IN_PROGRESS"] };
    else if (status && status !== "ALL") where.status = status;

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ dueAt: "asc" }],
      include: {
        assignee: { select: { id: true, name: true, color: true } },
        creator: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true } },
        lead: { select: { id: true, name: true } },
      },
    });

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 3600 * 1000);

    return ok({
      tasks,
      summary: {
        total: tasks.length,
        open: tasks.filter((t) => t.status === "TODO" || t.status === "IN_PROGRESS").length,
        overdue: tasks.filter(
          (t) => t.dueAt < now && (t.status === "TODO" || t.status === "IN_PROGRESS"),
        ).length,
        today: tasks.filter((t) => t.dueAt >= startOfToday && t.dueAt < endOfToday).length,
      },
    });
  });
}

export async function POST(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "tasks:create")) throw new ApiError(403, "اجازه ساخت تسک ندارید");

    const body = await req.json().catch(() => ({}));
    const data = taskCreateSchema.parse(body);

    let assigneeId = data.assigneeId || actor.id;
    if (isScoped(actor.role)) assigneeId = actor.id;

    const assignee = await prisma.user.findUnique({ where: { id: assigneeId }, select: { active: true } });
    if (!assignee || !assignee.active) throw new ApiError(400, "کارشناس انتخابی معتبر نیست");

    if (data.customerId) {
      const customer = await prisma.customer.findUnique({ where: { id: data.customerId } });
      if (!customer) throw new ApiError(400, "مشتری انتخابی یافت نشد");
      if (isScoped(actor.role) && customer.ownerId !== actor.id) {
        throw new ApiError(403, "این مشتری به کارشناس دیگری تخصیص یافته است");
      }
    }

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        type: data.type,
        priority: data.priority,
        status: data.status,
        dueAt: data.dueAt,
        assigneeId,
        creatorId: actor.id,
        customerId: data.customerId || null,
        leadId: data.leadId || null,
      },
      include: {
        assignee: { select: { id: true, name: true, color: true } },
        customer: { select: { id: true, name: true } },
      },
    });

    if (data.customerId) {
      await prisma.activity.create({
        data: {
          type: "SYSTEM",
          body: `تسک «${task.title}» برای ${task.assignee.name} تعیین شد`,
          userId: actor.id,
          customerId: data.customerId,
        },
      });
    }

    return ok({ task }, 201);
  });
}
