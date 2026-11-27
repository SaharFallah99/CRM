import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { passwordLoginSchema } from "@/lib/validators";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return guard(async () => {
    const body = await req.json().catch(() => ({}));
    const { phone, password } = passwordLoginSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.passwordHash || !user.active) {
      throw new ApiError(401, "شماره موبایل یا رمز عبور اشتباه است");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new ApiError(401, "شماره موبایل یا رمز عبور اشتباه است");

    await createSession(user);

    return ok({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        phone: user.phone,
        email: user.email,
        color: user.color,
      },
    });
  });
}
