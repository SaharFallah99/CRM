import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { taskUpdateSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

async function loadTask(id: string, actor: { id: string; role: string }) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new ApiError(404, "تسک یافت نشد");
  if (isScoped(actor.role) && task.assigneeId !== actor.id && task.creatorId !== actor.id) {
    throw new ApiError(403, "این تسک متعلق به کارشناس دیگری است");
  }
  return task;
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "tasks:edit")) throw new ApiError(403, "اجازه ویرایش تسک ندارید");
    const { id } = await ctx.params;
    const before = await loadTask(id, actor);

    const body = await req.json().catch(() => ({}));
    const data = taskUpdateSchema.parse(body);

    if (isScoped(actor.role)) {
      delete data.assigneeId;
      if (before.assigneeId !== actor.id && before.creatorId !== actor.id) {
        throw new ApiError(403, "اجازه ویرایش این تسک را ندارید");
      }
    } else if (data.assigneeId && data.assigneeId !== before.assigneeId) {
      if (!can(actor.role, "tasks:assign")) throw new ApiError(403, "اجازه تغییر مسئول تسک را ندارید");
      const assignee = await prisma.user.findUnique({ where: { id: data.assigneeId }, select: { active: true } });
      if (!assignee || !assignee.active) throw new ApiError(400, "کارشناس انتخابی معتبر نیست");
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.dueAt !== undefined ? { dueAt: data.dueAt } : {}),
        ...(data.assigneeId ? { assigneeId: data.assigneeId } : {}),
        ...(data.customerId !== undefined ? { customerId: data.customerId } : {}),
        ...(data.leadId !== undefined ? { leadId: data.leadId } : {}),
        ...(data.status
          ? { completedAt: data.status === "DONE" ? new Date() : null }
          : {}),
      },
      include: {
        assignee: { select: { id: true, name: true, color: true } },
        creator: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true } },
        lead: { select: { id: true, name: true } },
      },
    });

    return ok({ task });
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "tasks:delete")) throw new ApiError(403, "اجازه حذف تسک ندارید");
    const { id } = await ctx.params;
    const task = await loadTask(id, actor);
    if (isScoped(actor.role) && task.assigneeId !== actor.id && task.creatorId !== actor.id) {
      throw new ApiError(403, "اجازه حذف این تسک را ندارید");
    }

    await prisma.task.delete({ where: { id } });
    return ok({ deleted: true });
  });
}
