"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type { Campaign, CampaignMessage } from "@/lib/types";
import { CAMPAIGN_STATUS } from "@/lib/constants";
import { formatJalali } from "@/lib/jalali";
import { formatNumber, relativeTime } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { CampaignForm } from "@/components/CampaignForm";
import { useToast } from "@/components/Toast";
import {
  Badge,
  EmptyState,
  ErrorBox,
  Modal,
  PageHeader,
  Progress,
  SkeletonRows,
  StatCard,
  cn,
} from "@/components/ui";

const AUDIENCE_LABEL: Record<string, string> = {
  CUSTOMERS: "همه مشتریان",
  LEADS: "لیدهای فعال",
  SELECTED: "انتخاب دستی",
};

const MESSAGE_STATUS: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
  SENT: { label: "ارسال شد", className: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: <CheckCircle2 className="h-3 w-3" /> },
  FAILED: { label: "ناموفق", className: "bg-rose-50 text-rose-700 ring-rose-200", icon: <XCircle className="h-3 w-3" /> },
  PENDING: { label: "در انتظار", className: "bg-slate-100 text-slate-600 ring-slate-200", icon: <Clock className="h-3 w-3" /> },
};

export function CampaignsView() {
  const toast = useToast();
  const { permissions } = useSession();
  const canCreate = permissions.includes("campaigns:create");
  const canSend = permissions.includes("campaigns:send");

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<(Campaign & { messages: CampaignMessage[] }) | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiGet<{ campaigns: Campaign[] }>("/api/campaigns");
      setCampaigns(res.campaigns);
      setError("");
    } catch (e) {
      if (!silent) setError(e instanceof Error ? e.message : "خطا در دریافت کمپین‌ها");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await apiGet<{ campaign: Campaign & { messages: CampaignMessage[] } }>(`/api/campaigns/${id}`);
      setDetail(res.campaign);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "خطا در دریافت کمپین", "error");
    } finally {
      setDetailLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const active = campaigns.some((c) => c.status === "QUEUED" || c.status === "SENDING");
    if (!active) return;
    const timer = setInterval(() => void load(true), 3500);
    return () => clearInterval(timer);
  }, [campaigns, load]);

  useEffect(() => {
    if (!detailId) {
      setDetail(null);
      return;
    }
    void loadDetail(detailId);
  }, [detailId, loadDetail]);

  useEffect(() => {
    if (!detail || (detail.status !== "QUEUED" && detail.status !== "SENDING")) return;
    const timer = setInterval(() => void loadDetail(detail.id), 3500);
    return () => clearInterval(timer);
  }, [detail, loadDetail]);

  async function send(campaign: Campaign) {
    if (
      !confirm(
        `کمپین «${campaign.name}» برای ${formatNumber(campaign.totalCount)} مخاطب ارسال شود؟ این عمل قابل بازگشت نیست.`,
      )
    )
      return;
    setSendingId(campaign.id);
    try {
      const res = await apiPost<{ queued: boolean; backend: string; count: number }>(
        `/api/campaigns/${campaign.id}/send`,
      );
      toast.push(
        `کمپین در صف ارسال قرار گرفت (${formatNumber(res.count)} پیام، صف ${
          res.backend === "redis" ? "BullMQ" : "درون‌فرآیندی"
        })`,
      );
      void load(true);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "ارسال کمپین ناموفق بود", "error");
    } finally {
      setSendingId(null);
    }
  }

  async function remove(campaign: Campaign) {
    if (!confirm(`کمپین «${campaign.name}» حذف شود؟`)) return;
    try {
      await apiDelete(`/api/campaigns/${campaign.id}`);
      toast.push("کمپین حذف شد");
      void load(true);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "حذف ناموفق بود", "error");
    }
  }

  const totals = campaigns.reduce(
    (acc, c) => {
      acc.sent += c.sentCount;
      acc.failed += c.failedCount;
      acc.pending += Math.max(0, c.totalCount - c.sentCount - c.failedCount);
      return acc;
    },
    { sent: 0, failed: 0, pending: 0 },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="کمپین‌های پیامکی و ایمیلی"
        description="ارسال گروهی به مشتریان و لیدها؛ ارسال‌ها از طریق صف Redis انجام می‌شود"
      >
        <button onClick={() => void load(true)} className="btn-ghost btn-sm">
          <RefreshCw className="h-3.5 w-3.5" />
          به‌روزرسانی
        </button>
        {canCreate ? (
          <button onClick={() => setFormOpen(true)} className="btn-primary btn-sm">
            <Plus className="h-4 w-4" />
            کمپین جدید
          </button>
        ) : null}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="کل کمپین‌ها"
          value={formatNumber(campaigns.length)}
          hint={`${formatNumber(campaigns.filter((c) => c.status === "DONE").length)} کمپین تکمیل‌شده`}
          icon={<Send className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="پیام‌های ارسال‌شده"
          value={formatNumber(totals.sent)}
          hint="مجموع پیامک و ایمیل"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="در صف / در انتظار"
          value={formatNumber(totals.pending)}
          hint="آماده ارسال یا در حال پردازش"
          icon={<Zap className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="ناموفق"
          value={formatNumber(totals.failed)}
          hint="نیازمند بررسی مجدد"
          icon={<AlertCircle className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
      </div>

      {error ? <ErrorBox message={error} /> : null}

      <div className="table-wrap">
        {loading && !campaigns.length ? (
          <SkeletonRows rows={6} />
        ) : campaigns.length ? (
          <table className="w-full min-w-[920px]">
            <thead className="bg-slate-50/70">
              <tr>
                <th className="th">کمپین</th>
                <th className="th">کانال</th>
                <th className="th">مخاطبین</th>
                <th className="th">وضعیت</th>
                <th className="th w-[180px]">پیشرفت</th>
                <th className="th">تاریخ ساخت</th>
                <th className="th w-[120px]">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((c) => {
                const status = CAMPAIGN_STATUS[c.status] ?? CAMPAIGN_STATUS.DRAFT;
                const done = c.sentCount + c.failedCount;
                const active = c.status === "QUEUED" || c.status === "SENDING";
                return (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-xl",
                            c.channel === "EMAIL" ? "bg-violet-50 text-violet-600" : "bg-sky-50 text-sky-600",
                          )}
                        >
                          {c.channel === "EMAIL" ? <Mail className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{c.name}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            توسط {c.createdBy?.name ?? "—"} · {formatNumber(c.totalCount)} گیرنده
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <span className="text-[11px] text-slate-600">{c.channel === "EMAIL" ? "ایمیل" : "پیامک"}</span>
                    </td>
                    <td className="td">
                      <span className="flex items-center gap-1 text-[11px] text-slate-600">
                        <Users className="h-3 w-3 text-slate-400" />
                        {AUDIENCE_LABEL[c.audience] ?? c.audience}
                      </span>
                    </td>
                    <td className="td">
                      <Badge className={status.badge}>
                        {active ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-500" /> : null}
                        {status.label}
                      </Badge>
                    </td>
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <Progress
                          value={done}
                          max={c.totalCount || 1}
                          color={c.failedCount ? "bg-amber-500" : "bg-emerald-500"}
                          className="w-24"
                        />
                        <span className="whitespace-nowrap text-[10px] text-slate-500">
                          {formatNumber(c.sentCount)}/{formatNumber(c.totalCount)}
                          {c.failedCount ? ` (${formatNumber(c.failedCount)} خطا)` : ""}
                        </span>
                      </div>
                    </td>
                    <td className="td whitespace-nowrap text-[11px] text-slate-500">{relativeTime(c.createdAt)}</td>
                    <td className="td">
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => setDetailId(c.id)}
                          className="icon-btn h-7 w-7"
                          title="جزئیات و گیرندگان"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canSend && c.status === "DRAFT" ? (
                          <button
                            onClick={() => send(c)}
                            disabled={sendingId === c.id}
                            className="icon-btn h-7 w-7 text-emerald-600 hover:bg-emerald-50"
                            title="ارسال کمپین"
                          >
                            {sendingId === c.id ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                          </button>
                        ) : null}
                        {canCreate ? (
                          <button
                            onClick={() => remove(c)}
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
            icon={<Send className="h-6 w-6" />}
            title="هنوز کمپینی ساخته نشده است"
            description="یک کمپین پیامکی یا ایمیلی بسازید و آن را برای مشتریان ارسال کنید."
            action={
              canCreate ? (
                <button onClick={() => setFormOpen(true)} className="btn-primary btn-sm">
                  <Plus className="h-4 w-4" /> ساخت کمپین
                </button>
              ) : null
            }
          />
        )}
      </div>

      <CampaignForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={(c) => {
          toast.push(`کمپین «${c.name}» ساخته شد؛ برای ارسال دکمه ارسال را بزنید`);
          void load(true);
        }}
      />

      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title={detail?.name ?? "جزئیات کمپین"}
        subtitle={detail ? `${detail.channel === "EMAIL" ? "ایمیل" : "پیامک"} · ${AUDIENCE_LABEL[detail.audience] ?? detail.audience}` : ""}
        size="lg"
      >
        {detailLoading && !detail ? (
          <div className="py-10 text-center">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-brand-500" />
          </div>
        ) : detail ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[10px] text-slate-400">کل گیرندگان</p>
                <p className="mt-1 text-sm font-bold text-slate-800">{formatNumber(detail.totalCount)}</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-[10px] text-emerald-600">ارسال موفق</p>
                <p className="mt-1 text-sm font-bold text-emerald-700">{formatNumber(detail.sentCount)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3 text-center">
                <p className="text-[10px] text-rose-500">ناموفق</p>
                <p className="mt-1 text-sm font-bold text-rose-600">{formatNumber(detail.failedCount)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <p className="text-[10px] text-slate-400">وضعیت</p>
                <p className="mt-1">
                  <Badge className={CAMPAIGN_STATUS[detail.status]?.badge}>
                    {CAMPAIGN_STATUS[detail.status]?.label}
                  </Badge>
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-medium text-slate-600">
                {detail.channel === "EMAIL" ? "موضوع و متن ایمیل" : "متن پیامک"}
              </p>
              {detail.subject ? (
                <p className="mb-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-700">
                  {detail.subject}
                </p>
              ) : null}
              <div className="whitespace-pre-line rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-6 text-slate-600">
                {detail.body}
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                ساخته‌شده در {formatJalali(new Date(detail.createdAt), { time: true })}
                {detail.finishedAt ? ` · پایان ارسال ${formatJalali(new Date(detail.finishedAt), { time: true })}` : ""}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-medium text-slate-600">وضعیت گیرندگان</p>
                <span className="text-[10px] text-slate-400">
                  {formatNumber(detail.messages.length)} پیام
                  {detail.status === "SENDING" ? " · در حال ارسال..." : ""}
                </span>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {detail.messages.map((m) => {
                  const ms = MESSAGE_STATUS[m.status] ?? MESSAGE_STATUS.PENDING;
                  return (
                    <div key={m.id} className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-medium text-slate-700">{m.recipientName ?? "—"}</p>
                        <p className="truncate text-[10px] text-slate-400" dir="ltr">
                          {m.recipient}
                        </p>
                        {m.error ? <p className="mt-0.5 text-[9px] text-rose-500">{m.error}</p> : null}
                      </div>
                      <span className={cn("badge shrink-0", ms.className)}>
                        {ms.icon}
                        {ms.label}
                      </span>
                    </div>
                  );
                })}
                {!detail.messages.length ? (
                  <p className="px-3 py-6 text-center text-[11px] text-slate-400">گیرنده‌ای ثبت نشده است.</p>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
