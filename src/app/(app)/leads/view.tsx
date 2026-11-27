"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";
import type { Lead, UserLite } from "@/lib/types";
import { LEAD_SOURCES, LEAD_STATUSES, LEAD_STATUS_MAP, SOURCE_MAP } from "@/lib/constants";
import { formatNumber, relativeTime } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { LeadForm } from "@/components/LeadForm";
import { ConvertLeadModal } from "@/components/ConvertLeadModal";
import { useToast } from "@/components/Toast";
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorBox,
  PageHeader,
  Progress,
  SearchInput,
  SkeletonRows,
  StatCard,
  cn,
} from "@/components/ui";

type Response = {
  items: Lead[];
  total: number;
  page: number;
  pageSize: number;
  statusCounts: Record<string, number>;
  sourceCounts: Record<string, number>;
};

export function LeadsView() {
  const toast = useToast();
  const { permissions } = useSession();
  const canCreate = permissions.includes("leads:create");
  const canEdit = permissions.includes("leads:edit");
  const canDelete = permissions.includes("leads:delete");
  const canConvert = permissions.includes("leads:convert");
  const canAssign = permissions.includes("leads:assign");

  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [ownerId, setOwnerId] = useState("ALL");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<Response | null>(null);
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [converting, setConverting] = useState<Lead | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => setPage(1), [debounced, status, source, ownerId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: debounced,
        status,
        source,
        ownerId,
        page: String(page),
        pageSize: "20",
      });
      const res = await apiGet<Response>(`/api/leads?${params.toString()}`);
      setData(res);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت لیدها");
    } finally {
      setLoading(false);
    }
  }, [debounced, status, source, ownerId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    apiGet<{ users: UserLite[] }>("/api/users")
      .then((r) => setAgents(r.users.filter((u) => u.role !== "ADMIN")))
      .catch(() => {});
  }, []);

  async function changeStatus(lead: Lead, next: string) {
    setUpdatingId(lead.id);
    try {
      const res = await apiPatch<{ lead: Lead }>(`/api/leads/${lead.id}`, { status: next });
      setData((prev) =>
        prev ? { ...prev, items: prev.items.map((l) => (l.id === lead.id ? res.lead : l)) } : prev,
      );
      toast.push("وضعیت لید به‌روزرسانی شد");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "تغییر وضعیت ناموفق بود", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  async function remove(lead: Lead) {
    if (!confirm(`لید «${lead.name}» حذف شود؟`)) return;
    try {
      await apiDelete(`/api/leads/${lead.id}`);
      toast.push("لید حذف شد");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "حذف ناموفق بود", "error");
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const counts = data?.statusCounts ?? {};

  return (
    <div className="space-y-5">
      <PageHeader
        title="مدیریت لیدها"
        description={
          canAssign
            ? "ثبت سرنخ‌ها، شناسایی منبع جذب و تخصیص آن‌ها به کارشناسان فروش"
            : "لیدهای تخصیص‌یافته به شما و پیگیری سرنخ‌های فروش"
        }
      >
        {canCreate ? (
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="btn-primary btn-sm"
          >
            <Plus className="h-4 w-4" />
            لید جدید
          </button>
        ) : null}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="کل لیدها"
          value={formatNumber(data?.total ?? 0)}
          hint="در محدوده دسترسی شما"
          icon={<Users className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="لیدهای جدید"
          value={formatNumber(counts.NEW ?? 0)}
          hint="در انتظار تماس اولیه"
          icon={<UserPlus className="h-5 w-5" />}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="واجد شرایط"
          value={formatNumber(counts.QUALIFIED ?? 0)}
          hint="آماده تبدیل به مشتری"
          icon={<UserCheck className="h-5 w-5" />}
          accent="bg-violet-50 text-violet-600"
        />
        <StatCard
          label="تبدیل‌شده"
          value={formatNumber(counts.CONVERTED ?? 0)}
          hint="به پرونده مشتری تبدیل شدند"
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
      </div>

      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-slate-500">
          <Filter className="h-3.5 w-3.5" />
          منبع جذب لیدها
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSource("ALL")}
            className={cn(
              "badge transition",
              source === "ALL"
                ? "bg-brand-600 text-white ring-brand-600"
                : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50",
            )}
          >
            همه ({formatNumber(Object.values(data?.sourceCounts ?? {}).reduce((a, b) => a + b, 0))})
          </button>
          {LEAD_SOURCES.map((s) => (
            <button
              key={s.key}
              onClick={() => setSource(source === s.key ? "ALL" : s.key)}
              className={cn(
                "badge transition",
                source === s.key ? "bg-slate-900 text-white ring-slate-900" : s.badge,
              )}
            >
              {s.label} ({formatNumber(data?.sourceCounts?.[s.key] ?? 0)})
            </button>
          ))}
        </div>
      </div>

      <div className="card p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="جستجوی نام، شرکت، تلفن یا ایمیل..."
            className="flex-1"
          />
          <div className="grid grid-cols-2 gap-2 lg:w-auto lg:grid-cols-3">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input input-sm">
              <option value="ALL">همه وضعیت‌ها</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <select value={source} onChange={(e) => setSource(e.target.value)} className="input input-sm">
              <option value="ALL">همه منابع</option>
              {LEAD_SOURCES.map((s) => (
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
              <div className="input input-sm flex items-center text-slate-500">لیدهای من</div>
            )}
          </div>
        </div>
      </div>

      {error ? <ErrorBox message={error} /> : null}

      <div className="table-wrap">
        {loading && !data ? (
          <SkeletonRows rows={8} />
        ) : data && data.items.length ? (
          <table className="w-full min-w-[980px]">
            <thead className="bg-slate-50/70">
              <tr>
                <th className="th">لید</th>
                <th className="th">اطلاعات تماس</th>
                <th className="th">منبع</th>
                <th className="th">وضعیت</th>
                <th className="th">کارشناس</th>
                <th className="th w-[120px]">امتیاز</th>
                <th className="th">ثبت</th>
                <th className="th w-[110px]">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((l) => {
                const src = SOURCE_MAP[l.source];
                const st = LEAD_STATUS_MAP[l.status];
                return (
                  <tr
                    key={l.id}
                    className="row-hover"
                    onClick={() => {
                      if (!canEdit) return;
                      setEditing(l);
                      setFormOpen(true);
                    }}
                  >
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={l.name} color={l.owner?.color ?? "#94a3b8"} size={34} />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-slate-800">{l.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-400">{l.company || "بدون شرکت"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <p className="text-xs text-slate-600" dir="ltr">
                        {l.phone}
                      </p>
                      <p className="mt-0.5 max-w-[160px] truncate text-[11px] text-slate-400" dir="ltr">
                        {l.email || "—"}
                      </p>
                    </td>
                    <td className="td">
                      <Badge className={src?.badge}>{src?.label ?? l.source}</Badge>
                    </td>
                    <td className="td">
                      <select
                        value={l.status}
                        disabled={!canEdit || updatingId === l.id || l.status === "CONVERTED"}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => changeStatus(l, e.target.value)}
                        className={cn(
                          "rounded-full border-0 px-2 py-1 text-[10px] font-medium outline-none ring-1 ring-inset transition disabled:opacity-70",
                          st?.badge,
                        )}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="td">
                      {l.owner ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={l.owner.name} color={l.owner.color} size={24} />
                          <span className="text-xs text-slate-600">{l.owner.name}</span>
                        </div>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500 ring-slate-200">تخصیص نیافته</span>
                      )}
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <Progress value={l.score} color="bg-brand-500" className="w-14" />
                        <span className="text-[10px] text-slate-500">{formatNumber(l.score)}</span>
                      </div>
                    </td>
                    <td className="td whitespace-nowrap text-[11px] text-slate-500">{relativeTime(l.createdAt)}</td>
                    <td className="td">
                      <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                        {canConvert && l.status !== "CONVERTED" ? (
                          <button
                            onClick={() => setConverting(l)}
                            className="icon-btn h-7 w-7 text-emerald-600 hover:bg-emerald-50"
                            title="تبدیل به مشتری"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        {canEdit ? (
                          <button
                            onClick={() => {
                              setEditing(l);
                              setFormOpen(true);
                            }}
                            className="icon-btn h-7 w-7"
                            title="ویرایش"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            onClick={() => remove(l)}
                            className="icon-btn h-7 w-7 text-rose-500 hover:bg-rose-50"
                            title="حذف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <EmptyState
            icon={<UserPlus className="h-6 w-6" />}
            title="لیدی پیدا نشد"
            description={
              debounced || status !== "ALL" || source !== "ALL"
                ? "فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید."
                : "اولین لید را ثبت کنید تا فرآیند پیگیری شروع شود."
            }
            action={
              canCreate ? (
                <button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                  className="btn-primary btn-sm"
                >
                  <Plus className="h-4 w-4" /> افزودن لید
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
            {formatNumber(Math.min(data.page * data.pageSize, data.total))} از {formatNumber(data.total)} لید
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={data.page <= 1} className="btn-ghost btn-sm">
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

      <LeadForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initial={editing}
        agents={agents}
        onSaved={() => {
          toast.push(editing ? "لید به‌روزرسانی شد" : "لید جدید ثبت شد");
          void load();
        }}
      />

      <ConvertLeadModal
        lead={converting}
        agents={agents}
        onClose={() => setConverting(null)}
        onConverted={(c) => {
          toast.push(`لید به مشتری «${c.name}» تبدیل شد`);
          void load();
        }}
      />
    </div>
  );
}
