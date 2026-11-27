"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import { LEAD_SOURCES, PIPELINE_STAGES, SOURCE_MAP, STAGE_MAP } from "@/lib/constants";
import { formatCompactToman, formatNumber, formatToman, relativeTime } from "@/lib/format";
import { Avatar, EmptyState, PageHeader, Progress, SkeletonRows, StatCard, cn } from "@/components/ui";
import { formatJalali } from "@/lib/jalali";

type Health = {
  database: { status: string; latency: number };
  redis: string;
  queue: string;
  sms: string;
  email: string;
};

export function DashboardView() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [d, h] = await Promise.all([
        apiGet<DashboardData>("/api/dashboard"),
        apiGet<Health>("/api/health").catch(() => null),
      ]);
      setData(d);
      setHealth(h);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت اطلاعات");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div className="card p-10 text-center">
        <p className="text-sm font-semibold text-rose-600">{error}</p>
        <button onClick={load} className="btn-ghost mt-4">
          تلاش مجدد
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-28 p-5">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-3 h-7 w-32" />
            </div>
          ))}
        </div>
        <div className="card">
          <SkeletonRows rows={7} />
        </div>
      </div>
    );
  }

  const { kpi, pipeline, monthlySeries, topAgents, sources, recentActivities } = data;
  const maxSeries = Math.max(...monthlySeries.map((m) => m.value), 1);
  const maxStage = Math.max(...PIPELINE_STAGES.map((s) => pipeline.counts[s.key] ?? 0), 1);
  const maxAgent = Math.max(...topAgents.map((a) => a.wonValue), 1);
  const totalSources = sources.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="داشبورد فروش"
        description={
          <>
            نمای کلی عملکرد فروش در <b className="text-slate-700">{data.month.label}</b> — فقط برای مدیران
          </>
        }
      >
        <button onClick={load} disabled={refreshing} className="btn-ghost btn-sm">
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          به‌روزرسانی
        </button>
        <Link href="/pipeline" className="btn-primary btn-sm">
          مشاهده پایپ‌لاین
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="فروش این ماه"
          value={formatCompactToman(kpi.salesValue)}
          hint={`${formatNumber(kpi.salesCount)} قرارداد موفق`}
          trend={kpi.salesDelta}
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="مشتریان جدید"
          value={formatNumber(kpi.newCustomers)}
          hint={`مجموع مشتریان: ${formatNumber(kpi.totalCustomers)}`}
          trend={kpi.newCustomersDelta}
          icon={<Users className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="لیدهای جدید"
          value={formatNumber(kpi.leadsThisMonth)}
          hint={`تبدیل‌شده: ${formatNumber(kpi.convertedLeads)} لید`}
          trend={kpi.leadsDelta}
          icon={<UserPlus className="h-5 w-5" />}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="ارزش پایپ‌لاین باز"
          value={formatCompactToman(kpi.openPipelineValue)}
          hint={`${formatNumber(kpi.openPipelineCount)} فرصت در جریان`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-violet-50 text-violet-600"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {/* sales chart */}
          <div className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">روند فروش ۶ ماه گذشته</h3>
                <p className="mt-1 text-[11px] text-slate-400">مجموع ارزش قراردادهای موفق هر ماه شمسی</p>
              </div>
              <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                {formatToman(monthlySeries.reduce((s, m) => s + m.value, 0))}
              </span>
            </div>

            <div className="mt-6 flex h-48 items-end gap-2 sm:gap-4">
              {monthlySeries.map((m) => (
                <div key={`${m.jy}-${m.jm}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium text-slate-500 opacity-0 transition group-hover:opacity-100">
                    {formatCompactToman(m.value)}
                  </span>
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    <div
                      className={cn(
                        "w-full max-w-[54px] rounded-t-xl bg-gradient-to-t transition-all duration-300",
                        m.jm === data.month.jm
                          ? "from-brand-600 to-brand-400 shadow-lg shadow-brand-500/20"
                          : "from-slate-300 to-slate-200 group-hover:from-brand-400 group-hover:to-brand-300",
                      )}
                      style={{ height: `${Math.max(5, (m.value / maxSeries) * 100)}%` }}
                      title={`${m.label}: ${formatToman(m.value)}`}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] font-medium text-slate-500">{m.label}</p>
                    <p className="text-[9px] text-slate-400">{formatNumber(m.count)} قرارداد</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* pipeline */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">توزیع پایپ‌لاین فروش</h3>
                <p className="mt-1 text-[11px] text-slate-400">وضعیت فعلی مشتریان در مراحل فروش</p>
              </div>
              <Link href="/pipeline" className="text-[11px] font-medium text-brand-600 hover:text-brand-700">
                مشاهده همه
              </Link>
            </div>
            <div className="mt-4 space-y-3.5">
              {PIPELINE_STAGES.map((stage) => {
                const count = pipeline.counts[stage.key] ?? 0;
                const value = pipeline.values[stage.key] ?? 0;
                return (
                  <div key={stage.key}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2">
                        <span className={cn("h-2 w-2 rounded-full", stage.dot)} />
                        <span className="font-medium text-slate-700">{stage.label}</span>
                        <span className="text-slate-400">({formatNumber(count)})</span>
                      </div>
                      <span className="font-medium text-slate-500">{formatCompactToman(value)} تومان</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", stage.bar)}
                        style={{ width: `${Math.max(2, (count / maxStage) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* agents */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">عملکرد کارشناسان فروش</h3>
                <p className="mt-1 text-[11px] text-slate-400">فروش موفق در {data.month.label}</p>
              </div>
              <Link href="/team" className="text-[11px] font-medium text-brand-600 hover:text-brand-700">
                مدیریت تیم
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead className="bg-slate-50/70">
                  <tr>
                    <th className="th">کارشناس</th>
                    <th className="th">مشتریان</th>
                    <th className="th">لیدها</th>
                    <th className="th">تسک باز</th>
                    <th className="th w-[190px]">فروش این ماه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topAgents.map((a) => (
                    <tr key={a.id}>
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={a.name} color={a.color} size={32} />
                          <div>
                            <p className="text-xs font-semibold text-slate-800">{a.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {a.wonCount} قرارداد موفق
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="td text-xs">{formatNumber(a.customers)}</td>
                      <td className="td text-xs">{formatNumber(a.leads)}</td>
                      <td className="td text-xs">{formatNumber(a.openTasks)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <Progress value={a.wonValue} max={maxAgent} color="bg-emerald-500" className="w-24" />
                          <span className="whitespace-nowrap text-[11px] font-medium text-slate-600">
                            {formatCompactToman(a.wonValue)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!topAgents.length ? (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState title="کارشناس فروشی ثبت نشده است" />
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* side column */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-900">شاخص‌های عملیاتی</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <Target className="h-3 w-3" /> نرخ تبدیل
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">{formatNumber(kpi.conversionRate)}٪</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <Wallet className="h-3 w-3" /> میانگین قرارداد
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">{formatCompactToman(kpi.avgDeal)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <CalendarClock className="h-3 w-3" /> تسک‌های امروز
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">{formatNumber(kpi.todayTasks)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-rose-600">
                  <AlertTriangle className="h-3 w-3" /> تسک عقب‌افتاده
                </div>
                <p className="mt-1 text-lg font-bold text-rose-600">{formatNumber(kpi.overdueTasks)}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-[11px]">
              <span className="text-slate-500">تسک‌های باز تیم</span>
              <span className="font-bold text-slate-800">{formatNumber(kpi.openTasks)}</span>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-900">منابع جذب لید</h3>
            <p className="mt-1 text-[11px] text-slate-400">سهم هر کانال از {formatNumber(totalSources)} لید</p>
            <div className="mt-4 space-y-3">
              {sources.slice(0, 6).map((s) => {
                const label = SOURCE_MAP[s.source]?.label ?? s.source;
                return (
                  <div key={s.source}>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600">{label}</span>
                      <span className="text-slate-400">
                        {formatNumber(s.count)} ({formatNumber(Math.round((s.count / Math.max(totalSources, 1)) * 100))}٪)
                      </span>
                    </div>
                    <Progress value={s.count} max={Math.max(...sources.map((x) => x.count), 1)} color="bg-sky-400" />
                  </div>
                );
              })}
              {!sources.length ? <p className="text-xs text-slate-400">لیدی ثبت نشده است.</p> : null}
            </div>
            <div className="mt-4 flex flex-wrap gap-1">
              {LEAD_SOURCES.slice(0, 4).map((s) => (
                <span key={s.key} className={cn("badge", s.badge)}>
                  {s.label}
                </span>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">آخرین فعالیت‌ها</h3>
              <span className="text-[10px] text-slate-400">{formatJalali(new Date())}</span>
            </div>
            <div className="mt-3 space-y-3">
              {recentActivities.slice(0, 6).map((a) => (
                <div key={a.id} className="flex gap-2.5">
                  <Avatar name={a.user.name} color={a.user.color} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[11px] leading-5 text-slate-600">{a.body}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">
                      {a.user.name} · {relativeTime(a.createdAt)}
                      {a.customer ? ` · ${a.customer.name}` : a.lead ? ` · ${a.lead.name}` : ""}
                    </p>
                  </div>
                </div>
              ))}
              {!recentActivities.length ? <p className="text-xs text-slate-400">فعالیتی ثبت نشده است.</p> : null}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-slate-400" />
              <h3 className="text-sm font-bold text-slate-900">وضعیت سیستم</h3>
            </div>
            <div className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Database className="h-3 w-3" /> PostgreSQL
                </span>
                <span className="flex items-center gap-1.5 font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {health ? `${health.database.latency}ms` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Zap className="h-3 w-3" /> Redis
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1.5 font-medium",
                    health?.redis === "connected" ? "text-emerald-600" : "text-amber-600",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      health?.redis === "connected" ? "bg-emerald-500" : "bg-amber-400",
                    )}
                  />
                  {health ? (health.redis === "connected" ? "متصل" : "جایگزین حافظه") : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">صف ارسال</span>
                <span className="font-medium text-slate-700">
                  {health ? (health.queue === "redis" ? "BullMQ" : "درون‌فرآیندی") : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">پیامک / ایمیل</span>
                <span className="font-medium text-slate-700">
                  {health ? `${health.sms === "kavenegar" ? "کاوه‌نگار" : "شبیه‌سازی"} / ${health.email === "smtp" ? "SMTP" : "شبیه‌سازی"}` : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
