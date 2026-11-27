import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { activityCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:edit")) throw new ApiError(403, "اجازه ثبت فعالیت ندارید");
    const { id } = await ctx.params;

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new ApiError(404, "مشتری یافت نشد");
    if (isScoped(actor.role) && customer.ownerId !== actor.id) {
      throw new ApiError(403, "این مشتری به کارشناس دیگری تخصیص یافته است");
    }

    const body = await req.json().catch(() => ({}));
    const data = activityCreateSchema.parse(body);

    const [activity] = await prisma.$transaction([
      prisma.activity.create({
        data: { type: data.type, body: data.body, userId: actor.id, customerId: id },
        include: { user: { select: { id: true, name: true, color: true } } },
      }),
      prisma.customer.update({ where: { id }, data: { lastContactAt: new Date() } }),
    ]);

    return ok({ activity }, 201);
  });
}
