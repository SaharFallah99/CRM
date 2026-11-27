"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  List,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";
import type { Customer, Task, UserLite } from "@/lib/types";
import { PRIORITIES, TASK_STATUSES, TASK_STATUS_MAP, TASK_TYPES, TASK_TYPE_MAP } from "@/lib/constants";
import {
  JALALI_MONTHS,
  WEEKDAYS,
  faDigits,
  formatJalali,
  formatTime,
  jalaliMonthGrid,
  shiftJalaliMonth,
  toJalali,
} from "@/lib/jalali";
import { formatNumber } from "@/lib/format";
import { useSession } from "@/components/AppShell";
import { TaskForm } from "@/components/TaskForm";
import { useToast } from "@/components/Toast";
import {
  Avatar,
  Badge,
  EmptyState,
  ErrorBox,
  Modal,
  PageHeader,
  Spinner,
  StatCard,
  cn,
} from "@/components/ui";

type Summary = { total: number; open: number; overdue: number; today: number };

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export function TasksView() {
  const toast = useToast();
  const { permissions } = useSession();
  const canCreate = permissions.includes("tasks:create");
  const canAssign = permissions.includes("tasks:assign");

  const initial = useMemo(() => toJalali(new Date()), []);
  const [jy, setJy] = useState(initial.jy);
  const [jm, setJm] = useState(initial.jm);
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [statusFilter, setStatusFilter] = useState("open");
  const [assignee, setAssignee] = useState("ALL");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<Summary>({ total: 0, open: 0, overdue: 0, today: 0 });
  const [agents, setAgents] = useState<UserLite[]>([]);
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState<Date | undefined>(undefined);
  const [dayView, setDayView] = useState<{ date: Date; tasks: Task[] } | null>(null);

  const cells = useMemo(() => jalaliMonthGrid(jy, jm), [jy, jm]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (assignee !== "ALL") params.set("assigneeId", assignee);
      if (view === "calendar") {
        const start = new Date(cells[0].date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(cells[cells.length - 1].date);
        end.setDate(end.getDate() + 1);
        end.setHours(0, 0, 0, 0);
        params.set("from", start.toISOString());
        params.set("to", end.toISOString());
      }
      const res = await apiGet<{ tasks: Task[]; summary: Summary }>(`/api/tasks?${params.toString()}`);
      setTasks(res.tasks);
      setSummary(res.summary);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت تسک‌ها");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, assignee, view, cells]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    apiGet<{ users: UserLite[] }>("/api/users")
      .then((r) => setAgents(r.users.filter((u) => u.role !== "ADMIN")))
      .catch(() => {});
    apiGet<{ items: Customer[] }>("/api/customers?pageSize=100")
      .then((r) => setCustomers(r.items.map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => {});
  }, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      const key = dayKey(new Date(t.dueAt));
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    }
    return map;
  }, [tasks]);

  async function toggle(task: Task) {
    const next = task.status === "DONE" ? "TODO" : "DONE";
    try {
      const res = await apiPatch<{ task: Task }>(`/api/tasks/${task.id}`, { status: next });
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...res.task } : t)));
      toast.push(next === "DONE" ? "تسک انجام شد" : "تسک به حالت انجام‌نشده برگشت");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "تغییر وضعیت ناموفق بود", "error");
    }
  }

  async function remove(task: Task) {
    if (!confirm(`تسک «${task.title}» حذف شود؟`)) return;
    try {
      await apiDelete(`/api/tasks/${task.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setDayView(null);
      toast.push("تسک حذف شد");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "حذف ناموفق بود", "error");
    }
  }

  function openCreate(date?: Date) {
    setEditing(null);
    setDefaultDate(date);
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setDefaultDate(undefined);
    setFormOpen(true);
  }

  function goMonth(delta: number) {
    const next = shiftJalaliMonth(jy, jm, delta);
    setJy(next.jy);
    setJm(next.jm);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="تقویم و تسک‌ها"
        description={
          canAssign
            ? "برنامه کاری کارشناسان فروش؛ تسک تعریف کنید و پیشرفت را دنبال کنید"
            : "تسک‌ها و پیگیری‌های شما در تقویم شمسی"
        }
      >
        {canCreate ? (
          <button onClick={() => openCreate()} className="btn-primary btn-sm">
            <Plus className="h-4 w-4" />
            تسک جدید
          </button>
        ) : null}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="تسک‌های باز"
          value={formatNumber(summary.open)}
          hint="در انتظار انجام"
          icon={<CalendarDays className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="تسک‌های امروز"
          value={formatNumber(summary.today)}
          hint="برای امروز برنامه‌ریزی شده"
          icon={<Clock className="h-5 w-5" />}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="عقب‌افتاده"
          value={formatNumber(summary.overdue)}
          hint="نیازمند پیگیری فوری"
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="کل تسک‌ها"
          value={formatNumber(summary.total)}
          hint="در بازه انتخاب‌شده"
          icon={<List className="h-5 w-5" />}
          accent="bg-slate-100 text-slate-600"
        />
      </div>

      <div className="card p-3.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setView("calendar")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[11px] font-medium transition",
                  view === "calendar" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500",
                )}
              >
                <CalendarDays className="ml-1 inline h-3.5 w-3.5" />
                تقویم
              </button>
              <button
                onClick={() => setView("list")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[11px] font-medium transition",
                  view === "list" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500",
                )}
              >
                <List className="ml-1 inline h-3.5 w-3.5" />
                لیست
              </button>
            </div>

            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input input-sm w-auto">
              <option value="open">تسک‌های باز</option>
              <option value="ALL">همه وضعیت‌ها</option>
              {TASK_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>

            {canAssign ? (
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="input input-sm w-auto">
                <option value="ALL">همه کارشناسان</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {view === "calendar" ? (
            <div className="flex items-center gap-1">
              <button onClick={() => goMonth(-1)} className="icon-btn" title="ماه قبل">
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="min-w-[130px] text-center">
                <p className="text-xs font-bold text-slate-800">
                  {JALALI_MONTHS[jm - 1]} {faDigits(jy)}
                </p>
              </div>
              <button onClick={() => goMonth(1)} className="icon-btn" title="ماه بعد">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  const j = toJalali(new Date());
                  setJy(j.jy);
                  setJm(j.jm);
                }}
                className="btn-ghost btn-sm mr-1"
              >
                امروز
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {error ? <ErrorBox message={error} /> : null}

      {loading && !tasks.length ? (
        <div className="flex justify-center py-20">
          <Spinner className="h-7 w-7" />
        </div>
      ) : view === "calendar" ? (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
            {WEEKDAYS.map((d, i) => (
              <div
                key={d}
                className={cn(
                  "px-2 py-2.5 text-center text-[10px] font-medium",
                  i === 6 ? "text-rose-500" : "text-slate-500",
                )}
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((cell, idx) => {
              const dayTasks = byDay.get(dayKey(cell.date)) ?? [];
              return (
                <div
                  key={idx}
                  onClick={() => canCreate && openCreate(new Date(cell.date.getFullYear(), cell.date.getMonth(), cell.date.getDate(), 10, 0))}
                  className={cn(
                    "min-h-[104px] border-b border-l border-slate-100 p-1.5 transition sm:min-h-[120px]",
                    !cell.inMonth && "bg-slate-50/70",
                    cell.isToday && "bg-brand-50/40",
                    canCreate && "cursor-pointer hover:bg-slate-50",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[10px]",
                        cell.isToday
                          ? "bg-brand-600 font-bold text-white"
                          : cell.isFriday
                            ? "text-rose-500"
                            : cell.inMonth
                              ? "text-slate-600"
                              : "text-slate-300",
                      )}
                    >
                      {faDigits(cell.jd)}
                    </span>
                    {dayTasks.length ? (
                      <span className="text-[9px] text-slate-400">{formatNumber(dayTasks.length)}</span>
                    ) : null}
                  </div>

                  <div className="mt-1 space-y-1">
                    {dayTasks.slice(0, 2).map((t) => {
                      const done = t.status === "DONE";
                      return (
                        <button
                          key={t.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(t);
                          }}
                          className={cn(
                            "w-full rounded-md bg-white px-1.5 py-1 text-right shadow-sm ring-1 ring-slate-100 transition hover:ring-brand-300",
                            done && "opacity-60",
                          )}
                        >
                          <div className="flex items-center gap-1">
                            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", TASK_TYPE_MAP[t.type]?.color)} />
                            <span className={cn("truncate text-[9px] text-slate-600", done && "line-through")}>
                              {t.title}
                            </span>
                          </div>
                          <p className="mt-0.5 pr-2.5 text-[8px] text-slate-400">{formatTime(new Date(t.dueAt))}</p>
                        </button>
                      );
                    })}
                    {dayTasks.length > 2 ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDayView({ date: cell.date, tasks: dayTasks });
                        }}
                        className="w-full rounded-md px-1 py-0.5 text-right text-[9px] font-medium text-brand-600 hover:bg-brand-50"
                      >
                        + {formatNumber(dayTasks.length - 2)} مورد دیگر
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5">
            {TASK_TYPES.map((t) => (
              <span key={t.key} className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <span className={cn("h-2 w-2 rounded-full", t.color)} />
                {t.label}
              </span>
            ))}
            <span className="mr-auto text-[10px] text-slate-400">برای افزودن تسک روی روز کلیک کنید</span>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          {tasks.length ? (
            <table className="w-full min-w-[940px]">
              <thead className="bg-slate-50/70">
                <tr>
                  <th className="th w-10" />
                  <th className="th">تسک</th>
                  <th className="th">نوع</th>
                  <th className="th">مسئول</th>
                  <th className="th">مشتری</th>
                  <th className="th">موعد</th>
                  <th className="th">اولویت</th>
                  <th className="th">وضعیت</th>
                  <th className="th w-[90px]">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const done = t.status === "DONE";
                  const overdue = !done && new Date(t.dueAt) < new Date();
                  const pr = PRIORITIES[t.priority];
                  const st = TASK_STATUS_MAP[t.status];
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60">
                      <td className="td">
                        <button
                          onClick={() => toggle(t)}
                          className={cn(
                            "flex h-5 w-5 items-center justify-center rounded-full border-2 transition",
                            done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 hover:border-brand-400",
                          )}
                        >
                          {done ? <Check className="h-3 w-3" /> : null}
                        </button>
                      </td>
                      <td className="td">
                        <p className={cn("text-xs font-medium", done ? "text-slate-400 line-through" : "text-slate-800")}>
                          {t.title}
                        </p>
                        {t.description ? (
                          <p className="mt-0.5 max-w-[280px] truncate text-[10px] text-slate-400">{t.description}</p>
                        ) : null}
                      </td>
                      <td className="td">
                        <span className="flex items-center gap-1.5 text-[11px] text-slate-600">
                          <span className={cn("h-1.5 w-1.5 rounded-full", TASK_TYPE_MAP[t.type]?.color)} />
                          {TASK_TYPE_MAP[t.type]?.label ?? t.type}
                        </span>
                      </td>
                      <td className="td">
                        {t.assignee ? (
                          <div className="flex items-center gap-1.5">
                            <Avatar name={t.assignee.name} color={t.assignee.color} size={22} />
                            <span className="text-[11px] text-slate-600">{t.assignee.name}</span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="td text-[11px] text-slate-500">{t.customer?.name ?? "—"}</td>
                      <td className="td whitespace-nowrap text-[11px]">
                        <span className={overdue ? "font-medium text-rose-500" : "text-slate-600"}>
                          {formatJalali(new Date(t.dueAt), { time: true })}
                        </span>
                      </td>
                      <td className="td">
                        <Badge className={pr?.badge} dot={pr?.dot}>
                          {pr?.label ?? t.priority}
                        </Badge>
                      </td>
                      <td className="td">
                        <Badge className={st?.badge}>{st?.label ?? t.status}</Badge>
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-0.5">
                          <button onClick={() => openEdit(t)} className="icon-btn h-7 w-7" title="ویرایش">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => remove(t)}
                            className="icon-btn h-7 w-7 text-rose-500 hover:bg-rose-50"
                            title="حذف"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" />}
              title="تسکی پیدا نشد"
              description="با دکمه «تسک جدید» اولین کار را برنامه‌ریزی کنید."
              action={
                canCreate ? (
                  <button onClick={() => openCreate()} className="btn-primary btn-sm">
                    <Plus className="h-4 w-4" /> تسک جدید
                  </button>
                ) : null
              }
            />
          )}
        </div>
      )}

      <Modal
        open={Boolean(dayView)}
        onClose={() => setDayView(null)}
        title={dayView ? `تسک‌های ${formatJalali(dayView.date, { weekday: true })}` : ""}
        size="md"
      >
        <div className="space-y-2">
          {dayView?.tasks.map((t) => {
            const st = TASK_STATUS_MAP[t.status];
            return (
              <button
                key={t.id}
                onClick={() => {
                  setDayView(null);
                  openEdit(t);
                }}
                className="flex w-full items-start gap-2.5 rounded-xl border border-slate-100 px-3 py-2.5 text-right transition hover:border-brand-200 hover:bg-brand-50/30"
              >
                <span className={cn("mt-1.5 h-2 w-2 rounded-full", TASK_TYPE_MAP[t.type]?.color)} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-700">{t.title}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {formatTime(new Date(t.dueAt))} · {t.assignee?.name ?? "بدون مسئول"}
                  </p>
                </div>
                <Badge className={st?.badge}>{st?.label}</Badge>
              </button>
            );
          })}
        </div>
      </Modal>

      <TaskForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initial={editing}
        agents={agents}
        customers={customers}
        defaultDate={defaultDate}
        onSaved={() => {
          toast.push(editing ? "تسک به‌روزرسانی شد" : "تسک جدید ثبت شد");
          void load();
        }}
      />
    </div>
  );
}
