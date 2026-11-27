import crypto from "node:crypto";
import { kv } from "./redis";
import { ApiError } from "./http";

const OTP_TTL = Number(process.env.OTP_TTL_SECONDS || 120);
const MAX_ATTEMPTS = 5;

/** Converts Persian/Arabic digits and normalizes Iranian mobile numbers to 09xxxxxxxxx. */
export function normalizePhone(input: string): string {
  const fa = "۰۱۲۳۴۵۶۷۸۹";
  const ar = "٠١٢٣٤٥٦٧٨٩";
  let s = (input || "")
    .trim()
    .replace(/[۰-۹]/g, (d) => String(fa.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ar.indexOf(d)))
    .replace(/[\s\-()]/g, "");

  if (s.startsWith("+98")) s = "0" + s.slice(3);
  else if (s.startsWith("0098")) s = "0" + s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
  else if (/^9\d{9}$/.test(s)) s = "0" + s;
  return s;
}

export function isValidPhone(phone: string): boolean {
  return /^09\d{9}$/.test(phone);
}

function hashCode(code: string, phone: string): string {
  return crypto
    .createHmac("sha256", process.env.AUTH_SECRET || "crm-otp-secret")
    .update(`${phone}:${code}`)
    .digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export type OtpIssue = { code: string; ttl: number };

/** Creates a 6-digit OTP in Redis with per-phone and per-IP rate limits. */
export async function issueOtp(phone: string, ip: string): Promise<OtpIssue> {
  const phoneCount = await kv.incr(`otp:rl:phone:${phone}`, 300);
  const ipCount = await kv.incr(`otp:rl:ip:${ip}`, 3600);

  if (phoneCount > 3) {
    throw new ApiError(429, "تعداد درخواست کد برای این شماره زیاد است. لطفاً ۵ دقیقه دیگر تلاش کنید.");
  }
  if (ipCount > 25) {
    throw new ApiError(429, "تعداد درخواست‌ها از این شبکه زیاد است. کمی بعد تلاش کنید.");
  }

  const code = String(crypto.randomInt(100000, 1000000));
  await kv.set(`otp:code:${phone}`, hashCode(code, phone), OTP_TTL);
  await kv.del(`otp:attempts:${phone}`);
  return { code, ttl: OTP_TTL };
}

/** Verifies an OTP, with a maximum of 5 wrong attempts. */
export async function verifyOtp(phone: string, code: string): Promise<void> {
  const saved = await kv.get(`otp:code:${phone}`);
  if (!saved) {
    throw new ApiError(400, "کد تایید منقضی شده است. لطفاً کد جدید دریافت کنید.");
  }

  const attempts = await kv.incr(`otp:attempts:${phone}`, OTP_TTL + 60);
  if (attempts > MAX_ATTEMPTS) {
    await kv.del(`otp:code:${phone}`);
    throw new ApiError(429, "تعداد تلاش‌های ناموفق بیش از حد مجاز شد. کد جدید بگیرید.");
  }

  if (!safeEqual(saved, hashCode(code, phone))) {
    throw new ApiError(400, "کد وارد شده صحیح نیست");
  }

  await kv.del(`otp:code:${phone}`, `otp:attempts:${phone}`);
}

export async function otpTtl(phone: string): Promise<number> {
  return kv.ttl(`otp:code:${phone}`);
}
