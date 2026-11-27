"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Phone,
  Plus,
  Users,
  Wallet,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { apiGet } from "@/lib/api";
import type { Customer, UserLite } from "@/lib/types";
import { PIPELINE_STAGES, STAGE_MAP } from "@/lib/constants";
import { formatCompactToman, formatNumber, relativeTime } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { CustomerForm } from "@/components/CustomerForm";
import { useToast } from "@/components/Toast";
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorBox,
  PageHeader,
  SearchInput,
  SkeletonRows,
  StatCard,
  cn,
} from "@/components/ui";

type Response = {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
  stageCounts: Record<string, number>;
  stageValues: Record<string, number>;
  totalValue: number;
};

export function CustomersView() {
  const router = useRouter();
  const toast = useToast();
  const { user, permissions } = useSession();
  const canAssign = permissions.includes("customers:assign");
  const canCreate = permissions.includes("customers:create");

  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [stage, setStage] = useState("ALL");
  const [ownerId, setOwnerId] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<Response | null>(null);
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => setPage(1), [debounced, stage, ownerId, sort]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: debounced,
        stage,
        ownerId,
        sort,
        page: String(page),
        pageSize: "20",
      });
      const res = await apiGet<Response>(`/api/customers?${params.toString()}`);
      setData(res);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت مشتریان");
    } finally {
      setLoading(false);
    }
  }, [debounced, stage, ownerId, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    apiGet<{ users: UserLite[] }>("/api/users")
      .then((r) => setAgents(r.users.filter((u) => u.role !== "ADMIN")))
      .catch(() => {});
  }, []);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const negotiating = (data?.stageCounts.INITIAL_NEGOTIATION ?? 0) + (data?.stageCounts.FOLLOW_UP ?? 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="مشتریان"
        description={
          canAssign
            ? "مدیریت پرونده مشتریان، تخصیص کارشناس و پیگیری وضعیت فروش"
            : "مشتریان تخصیص‌یافته به شما و پیگیری وضعیت فروش"
        }
      >
        {canCreate ? (
          <button onClick={() => setFormOpen(true)} className="btn-primary btn-sm">
            <Plus className="h-4 w-4" />
            مشتری جدید
          </button>
        ) : null}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="کل مشتریان"
          value={formatNumber(data?.total ?? 0)}
          hint={canAssign ? "در محدوده دسترسی شما" : "تخصیص‌یافته به شما"}
          icon={<Users className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="ارزش کل پرونده‌ها"
          value={formatCompactToman(data?.totalValue ?? 0)}
          hint="مجموع ارزش قراردادهای ثبت‌شده"
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="فروش موفق"
          value={formatNumber(data?.stageCounts.WON ?? 0)}
          hint={`${formatCompactToman(data?.stageValues.WON ?? 0)} تومان`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="در حال مذاکره و پیگیری"
          value={formatNumber(negotiating)}
          hint="فرصت‌های فعال فروش"
          icon={<UserCheck className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
      </div>

      <div className="card p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="جستجوی نام، شرکت، تلفن یا ایمیل..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:w-auto lg:grid-cols-3">
            <select value={stage} onChange={(e) => setStage(e.target.value)} className="input input-sm">
              <option value="ALL">همه مراحل</option>
              {PIPELINE_STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            {canAssign ? (
              <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="input input-sm">
                <option value="ALL">همه کارشناسان</option>
                <option value="unassigned">بدون کارشناس</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="input input-sm flex items-center text-slate-500">{user.name}</div>
            )}
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input input-sm">
              <option value="newest">جدیدترین</option>
              <option value="value">بیشترین ارزش</option>
              <option value="name">الفبایی</option>
            </select>
          </div>
        </div>
      </div>

      {error ? <ErrorBox message={error} /> : null}

      <div className="table-wrap">
        {loading && !data ? (
          <SkeletonRows rows={8} />
        ) : data && data.items.length ? (
          <table className="w-full min-w-[860px]">
            <thead className="bg-slate-50/70">
              <tr>
                <th className="th">مشتری</th>
                <th className="th">اطلاعات تماس</th>
                <th className="th">مرحله فروش</th>
                <th className="th">کارشناس مسئول</th>
                <th className="th">ارزش قرارداد</th>
                <th className="th">آخرین تماس</th>
                <th className="th w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((c) => {
                const st = STAGE_MAP[c.stage];
                return (
                  <tr key={c.id} className="row-hover" onClick={() => router.push(`/customers/${c.id}`)}>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} color={c.owner?.color ?? "#94a3b8"} size={36} />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-slate-800">{c.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-400">
                            <Building2 className="h-3 w-3" />
                            {c.company || "بدون شرکت"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <p className="text-xs text-slate-600" dir="ltr">
                        {c.phone}
                      </p>
                      <p className="mt-0.5 max-w-[170px] truncate text-[11px] text-slate-400" dir="ltr">
                        {c.email || "—"}
                      </p>
                    </td>
                    <td className="td">
                      <Badge className={st?.badge} dot={st?.dot}>
                        {st?.short ?? c.stage}
                      </Badge>
                    </td>
                    <td className="td">
                      {c.owner ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={c.owner.name} color={c.owner.color} size={26} />
                          <span className="text-xs text-slate-600">{c.owner.name}</span>
                        </div>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500 ring-slate-200">تخصیص نیافته</span>
                      )}
                    </td>
                    <td className="td whitespace-nowrap text-xs font-semibold text-slate-800">
                      {formatCompactToman(c.value)}
                      <span className="mr-1 text-[10px] font-normal text-slate-400">تومان</span>
                    </td>
                    <td className="td whitespace-nowrap text-[11px] text-slate-500">
                      {c.lastContactAt ? relativeTime(c.lastContactAt) : "بدون تماس"}
                    </td>
                    <td className="td">
                      <ChevronLeft className="h-4 w-4 text-slate-300" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="مشتری‌ای پیدا نشد"
            description={debounced || stage !== "ALL" ? "فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید." : "اولین مشتری را ثبت کنید."}
            action={
              canCreate ? (
                <button onClick={() => setFormOpen(true)} className="btn-primary btn-sm">
                  <Plus className="h-4 w-4" /> افزودن مشتری
                </button>
              ) : null
            }
          />
        )}
      </div>

      {data && data.total > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            نمایش {formatNumber((data.page - 1) * data.pageSize + 1)} تا{" "}
            {formatNumber(Math.min(data.page * data.pageSize, data.total))} از {formatNumber(data.total)} مشتری
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={data.page <= 1}
              className="btn-ghost btn-sm"
            >
              <ChevronRight className="h-3.5 w-3.5" /> قبلی
            </button>
            <span className="px-2 text-[11px]">
              صفحه {formatNumber(data.page)} از {formatNumber(totalPages)}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={data.page >= totalPages}
              className="btn-ghost btn-sm"
            >
              بعدی <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <CustomerForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        agents={agents}
        onSaved={(c) => {
          toast.push(`مشتری «${c.name}» با موفقیت ثبت شد`);
          void load();
        }}
      />
    </div>
  );
}
