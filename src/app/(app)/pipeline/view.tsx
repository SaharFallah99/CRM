"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  GripVertical,
  LayoutGrid,
  Plus,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { apiGet, apiPatch } from "@/lib/api";
import type { Customer, UserLite } from "@/lib/types";
import { PIPELINE_STAGES, STAGE_MAP } from "@/lib/constants";
import { formatCompactToman, formatNumber, relativeTime } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { CustomerForm } from "@/components/CustomerForm";
import { useToast } from "@/components/Toast";
import { Avatar, Badge, PageHeader, Spinner, StatCard, cn } from "@/components/ui";

type Response = {
  items: Customer[];
  total: number;
  stageCounts: Record<string, number>;
  stageValues: Record<string, number>;
  totalValue: number;
};

export function PipelineView() {
  const router = useRouter();
  const toast = useToast();
  const { permissions } = useSession();
  const canCreate = permissions.includes("customers:create");
  const canEdit = permissions.includes("customers:edit");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [summary, setSummary] = useState<Response | null>(null);
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<Response>("/api/customers?pageSize=100&sort=value");
      setCustomers(res.items);
      setSummary(res);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت پایپ‌لاین");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    apiGet<{ users: UserLite[] }>("/api/users")
      .then((r) => setAgents(r.users.filter((u) => u.role !== "ADMIN")))
      .catch(() => {});
  }, [load]);

  async function move(customerId: string, stage: string) {
    const current = customers.find((c) => c.id === customerId);
    if (!current || current.stage === stage) return;

    const snapshot = customers;
    setCustomers((prev) => prev.map((c) => (c.id === customerId ? { ...c, stage } : c)));
    try {
      await apiPatch(`/api/customers/${customerId}`, { stage });
      toast.push(`«${current.name}» به مرحله «${STAGE_MAP[stage]?.label}» منتقل شد`);
      void load();
    } catch (e) {
      setCustomers(snapshot);
      toast.push(e instanceof Error ? e.message : "جابه‌جایی کارت ناموفق بود", "error");
    }
  }

  const openValue = PIPELINE_STAGES.filter((s) => s.key !== "WON" && s.key !== "LOST").reduce(
    (sum, s) => sum + (summary?.stageValues[s.key] ?? 0),
    0,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="پایپ‌لاین فروش"
        description="وضعیت هر مشتری در فرآیند فروش — برای تغییر مرحله، کارت را بکشید و رها کنید"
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
          label="کل فرصت‌های فروش"
          value={formatNumber(summary?.total ?? 0)}
          hint="در همه مراحل"
          icon={<Users className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="ارزش پایپ‌لاین باز"
          value={formatCompactToman(openValue)}
          hint="بدون قراردادهای بسته‌شده"
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="فروش موفق"
          value={formatCompactToman(summary?.stageValues.WON ?? 0)}
          hint={`${formatNumber(summary?.stageCounts.WON ?? 0)} قرارداد`}
          icon={<TrendingUp className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="از دست رفته"
          value={formatNumber(summary?.stageCounts.LOST ?? 0)}
          hint={formatCompactToman(summary?.stageValues.LOST ?? 0) + " تومان"}
          icon={<LayoutGrid className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
      </div>

      {error ? <div className="card p-6 text-center text-xs text-rose-600">{error}</div> : null}

      {loading && !customers.length ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-7 w-7" />
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const items = customers.filter((c) => c.stage === stage.key);
            const value = items.reduce((s, c) => s + c.value, 0);
            return (
              <div
                key={stage.key}
                onDragOver={(e) => {
                  if (!canEdit) return;
                  e.preventDefault();
                  setOverStage(stage.key);
                }}
                onDragLeave={() => setOverStage((s) => (s === stage.key ? null : s))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOverStage(null);
                  const id = e.dataTransfer.getData("text/plain");
                  if (id) void move(id, stage.key);
                }}
                className={cn(
                  "flex w-[270px] shrink-0 flex-col rounded-2xl border bg-slate-50/60 transition",
                  overStage === stage.key ? "border-brand-400 bg-brand-50/50 ring-2 ring-brand-100" : "border-slate-200/70",
                )}
              >
                <div className="rounded-t-2xl border-b border-slate-200/70 bg-white px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-full", stage.dot)} />
                    <p className="flex-1 truncate text-[12px] font-semibold text-slate-800">{stage.label}</p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {formatNumber(items.length)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">{formatCompactToman(value)} تومان</p>
                </div>

                <div className="flex-1 space-y-2 p-2.5">
                  {items.map((c) => (
                    <div
                      key={c.id}
                      draggable={canEdit}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", c.id);
                        e.dataTransfer.effectAllowed = "move";
                        setDragging(c.id);
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setOverStage(null);
                      }}
                      onClick={() => router.push(`/customers/${c.id}`)}
                      className={cn(
                        "group cursor-pointer rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-300 hover:shadow-md",
                        dragging === c.id && "opacity-50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-semibold text-slate-800">{c.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-slate-400">
                            <Building2 className="h-2.5 w-2.5 shrink-0" />
                            {c.company || "بدون شرکت"}
                          </p>
                        </div>
                        {canEdit ? (
                          <GripVertical className="h-3.5 w-3.5 shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100" />
                        ) : null}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-700">
                          {formatCompactToman(c.value)}
                          <span className="mr-1 text-[9px] font-normal text-slate-400">تومان</span>
                        </span>
                        <Badge className={stage.badge}>{stage.short}</Badge>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                        {c.owner ? (
                          <div className="flex items-center gap-1.5">
                            <Avatar name={c.owner.name} color={c.owner.color} size={20} />
                            <span className="text-[10px] text-slate-500">{c.owner.name}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">بدون کارشناس</span>
                        )}
                        <span className="text-[9px] text-slate-400">
                          {c.lastContactAt ? relativeTime(c.lastContactAt) : "بدون تماس"}
                        </span>
                      </div>
                    </div>
                  ))}

                  {!items.length ? (
                    <div className="rounded-xl border border-dashed border-slate-200 px-3 py-8 text-center text-[10px] text-slate-400">
                      {overStage === stage.key ? "کارت را اینجا رها کنید" : "موردی در این مرحله نیست"}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CustomerForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        agents={agents}
        onSaved={(c) => {
          toast.push(`مشتری «${c.name}» ثبت شد`);
          void load();
        }}
      />
    </div>
  );
}
