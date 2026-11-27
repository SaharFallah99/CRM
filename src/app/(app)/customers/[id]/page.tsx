"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CalendarPlus,
  Check,
  Circle,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Send,
  Trash2,
  UserRound,
  Wallet,
} from "lucide-react";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import type { Activity, Customer, Task, UserLite } from "@/lib/types";
import { ACTIVITY_ICONS, PIPELINE_STAGES, SOURCE_MAP, STAGE_MAP, TASK_TYPE_MAP } from "@/lib/constants";
import { formatJalali, formatJalaliShort } from "@/lib/jalali";
import { formatToman, relativeTime } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { CustomerForm } from "@/components/CustomerForm";
import { TaskForm } from "@/components/TaskForm";
import { useToast } from "@/components/Toast";
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorBox,
  PageHeader,
  Spinner,
  cn,
} from "@/components/ui";

type FullCustomer = Customer & {
  owner: UserLite | null;
  activities: Activity[];
  tasks: Task[];
};

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const toast = useToast();
  const { permissions } = useSession();
  const canEdit = permissions.includes("customers:edit");
  const canDelete = permissions.includes("customers:delete");
  const canAssign = permissions.includes("customers:assign");

  const [customer, setCustomer] = useState<FullCustomer | null>(null);
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [actType, setActType] = useState("NOTE");
  const [actBody, setActBody] = useState("");
  const [savingAct, setSavingAct] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ customer: FullCustomer }>(`/api/customers/${id}`);
      setCustomer(res.customer);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت مشتری");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
    apiGet<{ users: UserLite[] }>("/api/users")
      .then((r) => setAgents(r.users.filter((u) => u.role !== "ADMIN")))
      .catch(() => {});
  }, [load]);

  async function patch(data: Record<string, unknown>, message: string) {
    try {
      const res = await apiPatch<{ customer: Customer & { owner: UserLite | null } }>(
        `/api/customers/${id}`,
        data,
      );
      setCustomer((prev) => (prev ? { ...prev, ...res.customer } : prev));
      toast.push(message);
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "عملیات ناموفق بود", "error");
    }
  }

  async function addActivity(e: React.FormEvent) {
    e.preventDefault();
    if (!actBody.trim()) return;
    setSavingAct(true);
    try {
      const res = await apiPost<{ activity: Activity }>(`/api/customers/${id}/activities`, {
        type: actType,
        body: actBody.trim(),
      });
      setCustomer((prev) =>
        prev
          ? {
              ...prev,
              activities: [res.activity, ...prev.activities],
              lastContactAt: new Date().toISOString(),
            }
          : prev,
      );
      setActBody("");
      toast.push("فعالیت ثبت شد");
    } catch (err) {
      toast.push(err instanceof Error ? err.message : "ثبت فعالیت ناموفق بود", "error");
    } finally {
      setSavingAct(false);
    }
  }

  async function toggleTask(task: Task) {
    const next = task.status === "DONE" ? "TODO" : "DONE";
    try {
      const res = await apiPatch<{ task: Task }>(`/api/tasks/${task.id}`, { status: next });
      setCustomer((prev) =>
        prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, ...res.task } : t)) } : prev,
      );
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "تغییر وضعیت تسک ناموفق بود", "error");
    }
  }

  async function remove() {
    if (!confirm("این مشتری و تمام تاریخچه آن حذف شود؟ این عمل قابل بازگشت نیست.")) return;
    try {
      await apiDelete(`/api/customers/${id}`);
      toast.push("مشتری حذف شد");
      router.push("/customers");
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "حذف ناموفق بود", "error");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner className="h-7 w-7" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="card p-10 text-center">
        <ErrorBox message={error || "مشتری یافت نشد"} />
        <Link href="/customers" className="btn-ghost mt-4">
          بازگشت به لیست مشتریان
        </Link>
      </div>
    );
  }

  const stage = STAGE_MAP[customer.stage];
  const source = customer.source ? SOURCE_MAP[customer.source] : null;
  const openTasks = customer.tasks.filter((t) => t.status === "TODO" || t.status === "IN_PROGRESS").length;
  const days = Math.max(0, Math.floor((Date.now() - new Date(customer.createdAt).getTime()) / 86400000));

  return (
    <div className="space-y-5">
      <Link
        href="/customers"
        className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 transition hover:text-brand-600"
      >
        <ArrowRight className="h-3.5 w-3.5" />
        بازگشت به مشتریان
      </Link>

      <div className="card overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-l from-brand-500 via-brand-400 to-sky-400" />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={customer.name} color={customer.owner?.color ?? "#6366f1"} size={56} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">{customer.name}</h1>
                <Badge className={stage?.badge} dot={stage?.dot}>
                  {stage?.label ?? customer.stage}
                </Badge>
                {source ? <Badge className={source.badge}>{source.label}</Badge> : null}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Building2 className="h-3.5 w-3.5" />
                {customer.company || "بدون شرکت"} · {customer.city || "شهر نامشخص"}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                ایجاد: {formatJalali(new Date(customer.createdAt))} · {days} روز در پایپ‌لاین
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setTaskOpen(true)} className="btn-ghost btn-sm">
              <CalendarPlus className="h-4 w-4" />
              تسک جدید
            </button>
            {canEdit ? (
              <button onClick={() => setEditOpen(true)} className="btn-soft btn-sm">
                <Pencil className="h-3.5 w-3.5" />
                ویرایش
              </button>
            ) : null}
            {canDelete ? (
              <button onClick={remove} className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50">
                <Trash2 className="h-3.5 w-3.5" />
                حذف
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900">اطلاعات مشتری</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">شماره تماس</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700" dir="ltr">
                    {customer.phone}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-slate-400">ایمیل</p>
                  <p className="mt-0.5 truncate text-xs font-medium text-slate-700" dir="ltr">
                    {customer.email || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">شهر</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">{customer.city || "—"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <UserRound className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">کارشناس مسئول</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {customer.owner?.name ?? "تخصیص نیافته"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
                  <CalendarClock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">آخرین تماس</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {customer.lastContactAt ? formatJalali(new Date(customer.lastContactAt), { time: true }) : "ثبت نشده"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">ارزش قرارداد</p>
                  <p className="mt-0.5 text-xs font-bold text-slate-800">{formatToman(customer.value)}</p>
                </div>
              </div>
            </div>

            {customer.notes ? (
              <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3">
                <p className="mb-1 text-[10px] font-medium text-slate-400">یادداشت</p>
                <p className="whitespace-pre-line text-xs leading-6 text-slate-600">{customer.notes}</p>
              </div>
            ) : null}
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">تاریخچه فعالیت‌ها</h2>
              <span className="text-[10px] text-slate-400">{customer.activities.length} فعالیت</span>
            </div>

            {canEdit ? (
              <form onSubmit={addActivity} className="mt-4 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <textarea
                  value={actBody}
                  onChange={(e) => setActBody(e.target.value)}
                  rows={2}
                  placeholder="خلاصه تماس، جلسه یا یادداشت را بنویسید..."
                  className="input resize-none border-slate-200 bg-white"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <select
                    value={actType}
                    onChange={(e) => setActType(e.target.value)}
                    className="input input-sm w-auto"
                  >
                    <option value="NOTE">یادداشت</option>
                    <option value="CALL">تماس تلفنی</option>
                    <option value="MEETING">جلسه</option>
                    <option value="EMAIL">ایمیل</option>
                    <option value="SMS">پیامک</option>
                  </select>
                  <button type="submit" disabled={savingAct || !actBody.trim()} className="btn-primary btn-sm">
                    {savingAct ? <Spinner className="h-3.5 w-3.5 text-white" /> : <Send className="h-3.5 w-3.5" />}
                    ثبت فعالیت
                  </button>
                </div>
              </form>
            ) : null}

            <div className="relative mt-5 space-y-4 pr-6">
              <div className="absolute bottom-2 right-[11px] top-2 w-px bg-slate-100" />
              {customer.activities.map((a) => (
                <div key={a.id} className="relative">
                  <span className="absolute -right-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[11px] ring-1 ring-slate-200">
                    {ACTIVITY_ICONS[a.type] ?? "📝"}
                  </span>
                  <div className="rounded-xl border border-slate-100 bg-white px-3.5 py-2.5">
                    <p className="text-xs leading-6 text-slate-700">{a.body}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
                      <Avatar name={a.user.name} color={a.user.color} size={18} />
                      <span>{a.user.name}</span>
                      <span>·</span>
                      <span>{relativeTime(a.createdAt)}</span>
                      <span className="mr-auto">{formatJalali(new Date(a.createdAt), { time: true })}</span>
                    </div>
                  </div>
                </div>
              ))}
              {!customer.activities.length ? (
                <p className="pr-2 text-xs text-slate-400">هنوز فعالیتی ثبت نشده است.</p>
              ) : null}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">تسک‌های مرتبط</h2>
                <p className="mt-1 text-[10px] text-slate-400">{openTasks} تسک باز</p>
              </div>
              <button onClick={() => setTaskOpen(true)} className="btn-soft btn-sm">
                <Plus className="h-3.5 w-3.5" />
                افزودن تسک
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100">
              {customer.tasks.map((t) => {
                const done = t.status === "DONE";
                const overdue = !done && new Date(t.dueAt) < new Date();
                return (
                  <div key={t.id} className="flex items-start gap-3 py-3">
                    <button
                      onClick={() => toggleTask(t)}
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
                        done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 hover:border-brand-400",
                      )}
                      title={done ? "برگرداندن به انجام‌نشده" : "علامت‌گذاری به‌عنوان انجام‌شده"}
                    >
                      {done ? <Check className="h-3 w-3" /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-xs font-medium", done ? "text-slate-400 line-through" : "text-slate-700")}>
                        {t.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                        <span>{TASK_TYPE_MAP[t.type]?.label ?? t.type}</span>
                        <span>·</span>
                        <span className={overdue ? "font-medium text-rose-500" : ""}>
                          {formatJalali(new Date(t.dueAt), { time: true })}
                        </span>
                        {t.assignee ? (
                          <>
                            <span>·</span>
                            <span>{t.assignee.name}</span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setEditTask(t);
                        setTaskOpen(true);
                      }}
                      className="icon-btn h-7 w-7"
                      title="ویرایش تسک"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
              {!customer.tasks.length ? (
                <EmptyState title="تسکی برای این مشتری ثبت نشده" description="اولین پیگیری را برنامه‌ریزی کنید." />
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900">وضعیت فروش</h2>
            <p className="mt-1 text-[10px] text-slate-400">برای جابه‌جایی، مرحله جدید را انتخاب کنید</p>
            <div className="mt-3 space-y-1.5">
              {PIPELINE_STAGES.map((s) => {
                const active = s.key === customer.stage;
                return (
                  <button
                    key={s.key}
                    disabled={!canEdit || active}
                    onClick={() => patch({ stage: s.key }, `مرحله به «${s.label}» تغییر کرد`)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-right text-[11px] transition",
                      active
                        ? "border-brand-300 bg-brand-50 font-semibold text-brand-800"
                        : "border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-50 disabled:hover:border-transparent disabled:hover:bg-transparent",
                    )}
                  >
                    <span className={cn("flex h-4 w-4 items-center justify-center rounded-full", active ? s.bar : "bg-slate-100")}>
                      {active ? <Check className="h-2.5 w-2.5 text-white" /> : <Circle className="h-2 w-2 text-slate-300" />}
                    </span>
                    <span className="flex-1">{s.label}</span>
                    {active ? <span className="text-[9px] text-brand-500">فعلی</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900">کارشناس مسئول</h2>
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              {customer.owner ? (
                <>
                  <Avatar name={customer.owner.name} color={customer.owner.color} size={38} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{customer.owner.name}</p>
                    <p className="text-[10px] text-slate-400" dir="ltr">
                      {customer.owner.phone ?? ""}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">هنوز کارشناسی تخصیص نیافته است.</p>
              )}
            </div>
            {canAssign ? (
              <select
                value={customer.ownerId ?? ""}
                onChange={(e) => patch({ ownerId: e.target.value || null }, "کارشناس مسئول به‌روزرسانی شد")}
                className="input input-sm mt-3"
              >
                <option value="">بدون کارشناس</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900">خلاصه پرونده</h2>
            <div className="mt-3 space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">ارزش قرارداد</span>
                <span className="font-bold text-slate-800">{formatToman(customer.value)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">تسک‌های باز</span>
                <span className="font-medium text-slate-700">{openTasks}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">تاریخ ایجاد</span>
                <span className="font-medium text-slate-700">{formatJalaliShort(new Date(customer.createdAt))}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">آخرین به‌روزرسانی</span>
                <span className="font-medium text-slate-700">{relativeTime(customer.updatedAt)}</span>
              </div>
              {customer.wonAt ? (
                <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-2 text-emerald-700">
                  <span>تاریخ فروش</span>
                  <span className="font-bold">{formatJalaliShort(new Date(customer.wonAt))}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <CustomerForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={customer}
        agents={agents}
        onSaved={(c) => {
          setCustomer((prev) => (prev ? { ...prev, ...c } : prev));
          toast.push("اطلاعات مشتری ذخیره شد");
        }}
      />

      <TaskForm
        open={taskOpen}
        onClose={() => {
          setTaskOpen(false);
          setEditTask(null);
        }}
        initial={editTask}
        agents={agents}
        defaultCustomerId={customer.id}
        onSaved={() => {
          toast.push("تسک ذخیره شد");
          void load();
        }}
      />
    </div>
  );
}
