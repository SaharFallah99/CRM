import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { otpVerifySchema } from "@/lib/validators";
import { verifyOtp } from "@/lib/otp";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return guard(async () => {
    const body = await req.json().catch(() => ({}));
    const { phone, code } = otpVerifySchema.parse(body);

    await verifyOtp(phone, code);

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.active) throw new ApiError(404, "حساب کاربری فعال نیست");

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
