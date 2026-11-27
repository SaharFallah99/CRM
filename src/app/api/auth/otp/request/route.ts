import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { otpRequestSchema } from "@/lib/validators";
import { issueOtp } from "@/lib/otp";
import { sendSms } from "@/lib/providers/sms";
import { redisStatus } from "@/lib/redis";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return guard(async () => {
    const body = await req.json().catch(() => ({}));
    const { phone } = otpRequestSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || !user.active) {
      throw new ApiError(404, "کاربری با این شماره موبایل در سیستم ثبت نشده است");
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const { code, ttl } = await issueOtp(phone, ip);
    const devMode = process.env.OTP_DEV_MODE !== "false";

    try {
      await sendSms(phone, `کد ورود شما به رهبر CRM: ${code}\nاین کد ${ttl} ثانیه اعتبار دارد.`);
    } catch (err) {
      console.error("[otp] sms delivery failed:", err);
      if (!devMode) throw new ApiError(502, "ارسال پیامک ناموفق بود. لطفاً دوباره تلاش کنید.");
    }

    if (devMode) console.log(`[OTP] ${phone} => ${code}`);

    return ok({
      sent: true,
      ttl,
      phone,
      devCode: devMode ? code : undefined,
      redis: await redisStatus(),
    });
  });
}
