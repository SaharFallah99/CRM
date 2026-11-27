"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { apiPost } from "@/lib/api";
import { ROLE_BADGE, ROLE_LABELS } from "@/lib/constants";
import { faDigits } from "@/lib/format";
import { cn } from "@/components/ui";

type Mode = "otp" | "password";
type Stage = "phone" | "code";

const DEMO = [
  { role: "ADMIN", name: "علی رضایی", phone: "09120000001" },
  { role: "SALES_MANAGER", name: "سارا محمدی", phone: "09120000002" },
  { role: "SALES_AGENT", name: "محمد کریمی", phone: "09120000003" },
];

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("otp");
  const [stage, setStage] = useState<Stage>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  useEffect(() => {
    if (stage === "code") setTimeout(() => codeRef.current?.focus(), 80);
  }, [stage]);

  function pickDemo(d: (typeof DEMO)[number]) {
    setPhone(d.phone);
    setPassword("123456");
    setError("");
    setInfo("");
  }

  async function sendOtp() {
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await apiPost<{ ttl: number; devCode?: string }>("/api/auth/otp/request", { phone });
      setStage("code");
      setCountdown(res.ttl || 120);
      setDevCode(res.devCode ?? null);
      setInfo(`کد تایید به شماره ${faDigits(phone)} ارسال شد.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ارسال کد ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    setError("");
    setLoading(true);
    try {
      const res = await apiPost<{ user: { role: string } }>("/api/auth/otp/verify", { phone, code });
      router.replace(res.user.role === "SALES_AGENT" ? "/customers" : "/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ورود ناموفق بود");
      setLoading(false);
    }
  }

  async function loginPassword() {
    setError("");
    setLoading(true);
    try {
      const res = await apiPost<{ user: { role: string } }>("/api/auth/login", { phone, password });
      router.replace(res.user.role === "SALES_AGENT" ? "/customers" : "/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ورود ناموفق بود");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* form */}
      <div className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-black text-white shadow-lg shadow-brand-600/30">
              ر
            </div>
            <div>
              <p className="text-base font-extrabold text-slate-900">رهبر CRM</p>
              <p className="text-[10px] text-slate-400">مدیریت هوشمند فروش</p>
            </div>
          </div>

          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[11px] font-medium text-brand-700">
            <Sparkles className="h-3 w-3" />
            سامانه یکپارچه مدیریت فروش
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">ورود به حساب کاربری</h1>
          <p className="mt-1.5 text-[13px] text-slate-500">
            برای ادامه، شماره موبایل خود را وارد کنید. ورود با کد یکبار مصرف انجام می‌شود.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => {
                setMode("otp");
                setStage("phone");
                setError("");
                setInfo("");
              }}
              className={cn(
                "rounded-lg px-3 py-2 text-xs font-medium transition",
                mode === "otp" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              <Smartphone className="ml-1 inline h-3.5 w-3.5" />
              ورود با کد یکبار مصرف
            </button>
            <button
              onClick={() => {
                setMode("password");
                setError("");
                setInfo("");
              }}
              className={cn(
                "rounded-lg px-3 py-2 text-xs font-medium transition",
                mode === "password" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
              )}
            >
              <KeyRound className="ml-1 inline h-3.5 w-3.5" />
              ورود با رمز عبور
            </button>
          </div>

          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (loading) return;
              if (mode === "password") return void loginPassword();
              if (stage === "phone") return void sendOtp();
              return void verifyOtp();
            }}
          >
            <div>
              <label className="label">شماره موبایل</label>
              <div className="relative">
                <Smartphone className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                  dir="ltr"
                  inputMode="tel"
                  disabled={mode === "otp" && stage === "code"}
                  className="input pr-10 text-left tracking-wide disabled:bg-slate-50 disabled:text-slate-500"
                />
              </div>
              {mode === "otp" && stage === "code" ? (
                <button
                  type="button"
                  onClick={() => {
                    setStage("phone");
                    setCode("");
                    setDevCode(null);
                    setInfo("");
                    setError("");
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 hover:text-brand-700"
                >
                  <ArrowRight className="h-3 w-3" />
                  ویرایش شماره موبایل
                </button>
              ) : null}
            </div>

            {mode === "password" ? (
              <div>
                <label className="label">رمز عبور</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    dir="ltr"
                    className="input px-10 text-left"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                    aria-label="نمایش رمز"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ) : null}

            {mode === "otp" && stage === "code" ? (
              <div>
                <label className="label">کد تایید ۶ رقمی</label>
                <input
                  ref={codeRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9۰-۹٠-٩]/g, "").slice(0, 6))}
                  placeholder="۱۲۳۴۵۶"
                  inputMode="numeric"
                  dir="ltr"
                  className="input auth-input-code py-3 text-center text-xl font-bold"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    {countdown > 0 ? `${faDigits(countdown)} ثانیه تا ارسال مجدد` : "کد را دریافت نکردید؟"}
                  </span>
                  <button
                    type="button"
                    disabled={countdown > 0 || loading}
                    onClick={sendOtp}
                    className="font-medium text-brand-600 disabled:text-slate-400"
                  >
                    ارسال مجدد کد
                  </button>
                </div>
              </div>
            ) : null}

            {devCode ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/70 px-3 py-2.5 text-[11px] text-brand-800">
                <span>
                  حالت توسعه — کد تایید: <b className="tracking-widest">{faDigits(devCode)}</b>
                </span>
                <button
                  type="button"
                  onClick={() => setCode(devCode)}
                  className="rounded-lg bg-white px-2 py-1 text-[10px] font-medium text-brand-700 shadow-sm"
                >
                  درج خودکار
                </button>
              </div>
            ) : null}

            {error ? (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-600">{error}</p>
            ) : null}
            {info && !error ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">{info}</p>
            ) : null}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === "password"
                ? "ورود به حساب"
                : stage === "phone"
                  ? "دریافت کد تایید"
                  : "تایید و ورود"}
            </button>
          </form>

          <div className="mt-8">
            <div className="mb-3 flex items-center gap-2">
              <div className="divider" />
              <span className="whitespace-nowrap text-[10px] text-slate-400">حساب‌های نمونه برای ورود سریع</span>
              <div className="divider" />
            </div>
            <div className="space-y-1.5">
              {DEMO.map((d) => (
                <button
                  key={d.phone}
                  type="button"
                  onClick={() => pickDemo(d)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-right transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-600">
                      {d.name.slice(0, 1)}
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-800">{d.name}</p>
                      <p className="text-[10px] text-slate-400" dir="ltr">
                        {d.phone}
                      </p>
                    </div>
                  </div>
                  <span className={cn("badge", ROLE_BADGE[d.role])}>{ROLE_LABELS[d.role]}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-[10px] text-slate-400">
              رمز عبور همه حساب‌های نمونه: <b>۱۲۳۴۵۶</b> — کد یکبار مصرف در حالت توسعه نمایش داده می‌شود.
            </p>
          </div>
        </div>
      </div>

      {/* brand panel */}
      <div className="login-grid relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-xl font-black text-white ring-1 ring-white/20 backdrop-blur">
            ر
          </div>
          <div>
            <p className="text-lg font-extrabold text-white">رهبر CRM</p>
            <p className="text-[11px] text-white/50">پلتفرم مدیریت فروش و ارتباط با مشتری</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] text-white/70 ring-1 ring-white/15">
            <Zap className="h-3.5 w-3.5 text-amber-300" />
            ساخته‌شده برای تیم‌های فروش حرفه‌ای
          </div>
          <h2 className="text-balance text-3xl font-extrabold leading-[1.5] text-white">
            همه چیز از لید تا قرارداد،
            <br />
            در یک داشبورد.
          </h2>
          <p className="mt-4 text-[13px] leading-7 text-white/60">
            مشتریان، لیدها، پایپ‌لاین، تسک‌های تیم و کمپین‌های پیامکی و ایمیلی را یکجا مدیریت کنید و
            نرخ تبدیل فروش را بالا ببرید.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: Users, title: "مدیریت مشتریان و لیدها", desc: "تخصیص کارشناس، تاریخچه فعالیت و منبع جذب" },
              { icon: TrendingUp, title: "پایپ‌لاین فروش بصری", desc: "از مذاکره اولیه تا تولید و قرارداد نهایی" },
              { icon: ShieldCheck, title: "سطوح دسترسی دقیق", desc: "مدیر، مدیر فروش و کارشناس فروش" },
            ].map((f) => (
              <div key={f.title} className="flex items-start gap-3 rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10 backdrop-blur">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-200">
                  <f.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-white">{f.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/45">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-white/40">
          <span className="text-[10px]">Next.js</span>
          <span className="h-1 w-1 rounded-full bg-white/20" />
          <span className="text-[10px]">PostgreSQL</span>
          <span className="h-1 w-1 rounded-full bg-white/20" />
          <span className="text-[10px]">Redis + BullMQ</span>
        </div>

        <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl" />
      </div>
    </div>
  );
}
