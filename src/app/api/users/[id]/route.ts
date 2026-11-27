import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, canManageUser } from "@/lib/rbac";
import { userUpdateSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    const { id } = await ctx.params;

    if (!can(actor.role, "users:manage")) throw new ApiError(403, "شما اجازه ویرایش کاربر را ندارید");
    if (id === actor.id && actor.role === "SALES_MANAGER") {
      // managers cannot edit their own record (avoids privilege confusion)
      throw new ApiError(403, "برای ویرایش اطلاعات خود به مدیر سیستم مراجعه کنید");
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "کاربر یافت نشد");
    if (!canManageUser(actor.role, target.role)) {
      throw new ApiError(403, "شما اجازه ویرایش این کاربر را ندارید");
    }

    const body = await req.json().catch(() => ({}));
    const data = userUpdateSchema.parse(body);

    if (data.role && !canManageUser(actor.role, data.role)) {
      throw new ApiError(403, "نمی‌توانید این نقش را اختصاص دهید");
    }
    if (id === actor.id && ((data.role && data.role !== target.role) || data.active === false)) {
      throw new ApiError(400, "امکان تغییر نقش یا غیرفعال‌کردن حساب خودتان وجود ندارد");
    }

    if (data.email && data.email !== target.email) {
      const dup = await prisma.user.findUnique({ where: { email: data.email } });
      if (dup) throw new ApiError(409, "این ایمیل قبلاً ثبت شده است");
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.role ? { role: data.role } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(data.color ? { color: data.color } : {}),
        ...(data.password ? { passwordHash: await bcrypt.hash(data.password, 10) } : {}),
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        color: true,
        active: true,
        createdAt: true,
      },
    });

    return ok({ user });
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    const { id } = await ctx.params;

    if (!can(actor.role, "users:delete")) throw new ApiError(403, "فقط مدیر سیستم می‌تواند کاربر حذف کند");
    if (id === actor.id) throw new ApiError(400, "امکان حذف حساب خودتان وجود ندارد");

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, "کاربر یافت نشد");

    if (target.role === "ADMIN") {
      const admins = await prisma.user.count({ where: { role: "ADMIN" } });
      if (admins <= 1) throw new ApiError(400, "حداقل یک مدیر سیستم باید باقی بماند");
    }

    await prisma.user.delete({ where: { id } });
    return ok({ deleted: true });
  });
}
