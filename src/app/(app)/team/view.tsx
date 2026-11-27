"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Wallet,
} from "lucide-react";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";
import type { TeamUser } from "@/lib/types";
import { ROLE_BADGE, ROLE_LABELS } from "@/lib/constants";
import { formatCompactToman, formatNumber } from "@/lib/format";
import { formatJalaliShort } from "@/lib/jalali";
import { useSession } from "@/components/AppShell";
import { UserForm } from "@/components/UserForm";
import { useToast } from "@/components/Toast";
import {
  Avatar,
  Badge,
  ErrorBox,
  PageHeader,
  SkeletonRows,
  StatCard,
  cn,
} from "@/components/ui";

export function TeamView() {
  const toast = useToast();
  const { user, permissions } = useSession();
  const canManage = permissions.includes("users:manage");
  const canDelete = permissions.includes("users:delete");

  const [users, setUsers] = useState<TeamUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeamUser | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<{ users: TeamUser[] }>("/api/users?stats=1");
      setUsers(res.users);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت تیم");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function canEdit(target: TeamUser) {
    if (!canManage) return false;
    if (target.id === user.id && user.role === "SALES_MANAGER") return false;
    if (user.role === "ADMIN") return true;
    return target.role === "SALES_AGENT";
  }

  async function toggleActive(target: TeamUser) {
    const next = !target.active;
    if (!next && !confirm(`حساب «${target.name}» غیرفعال شود؟ ورود این کاربر مسدود می‌شود.`)) return;
    setBusyId(target.id);
    try {
      await apiPatch(`/api/users/${target.id}`, { active: next });
      toast.push(next ? "کاربر فعال شد" : "کاربر غیرفعال شد");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "تغییر وضعیت ناموفق بود", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(target: TeamUser) {
    if (!confirm(`کاربر «${target.name}» حذف شود؟ مشتریان او بدون کارشناس می‌شوند.`)) return;
    try {
      await apiDelete(`/api/users/${target.id}`);
      toast.push("کاربر حذف شد");
      void load();
    } catch (e) {
      toast.push(e instanceof Error ? e.message : "حذف ناموفق بود", "error");
    }
  }

  const totals = users.reduce(
    (acc, u) => {
      acc.customers += u.stats?.customers ?? 0;
      acc.won += u.stats?.wonValue ?? 0;
      acc.openTasks += u.stats?.openTasks ?? 0;
      return acc;
    },
    { customers: 0, won: 0, openTasks: 0 },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="تیم فروش"
        description={
          user.role === "ADMIN"
            ? "مدیریت کاربران، نقش‌ها و سطوح دسترسی سیستم"
            : "مدیریت کارشناسان فروش و مشاهده عملکرد آن‌ها"
        }
      >
        {canManage ? (
          <button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            className="btn-primary btn-sm"
          >
            <Plus className="h-4 w-4" />
            عضو جدید
          </button>
        ) : null}
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="اعضای تیم"
          value={formatNumber(users.length)}
          hint={`${formatNumber(users.filter((u) => u.active).length)} حساب فعال`}
          icon={<Users className="h-5 w-5" />}
          accent="bg-brand-50 text-brand-600"
        />
        <StatCard
          label="مشتریان تحت مدیریت"
          value={formatNumber(totals.customers)}
          hint="مجموع پرونده‌های تیم"
          icon={<UserCheck className="h-5 w-5" />}
          accent="bg-sky-50 text-sky-600"
        />
        <StatCard
          label="فروش موفق تیم"
          value={formatCompactToman(totals.won)}
          hint="مجموع قراردادهای موفق"
          icon={<Wallet className="h-5 w-5" />}
          accent="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="تسک‌های باز"
          value={formatNumber(totals.openTasks)}
          hint="در انتظار پیگیری"
          icon={<ShieldCheck className="h-5 w-5" />}
          accent="bg-amber-50 text-amber-600"
        />
      </div>

      {error ? <ErrorBox message={error} /> : null}

      <div className="table-wrap">
        {loading && !users.length ? (
          <SkeletonRows rows={6} />
        ) : (
          <table className="w-full min-w-[980px]">
            <thead className="bg-slate-50/70">
              <tr>
                <th className="th">عضو تیم</th>
                <th className="th">نقش</th>
                <th className="th">مشتریان</th>
                <th className="th">لیدها</th>
                <th className="th">تسک باز</th>
                <th className="th">فروش موفق</th>
                <th className="th">وضعیت</th>
                <th className="th w-[100px]">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="td">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar name={u.name} color={u.color} size={38} />
                        <span
                          className={cn(
                            "absolute -bottom-0.5 -left-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
                            u.active ? "bg-emerald-500" : "bg-slate-300",
                          )}
                        />
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-slate-800">{u.name}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400" dir="ltr">
                          {u.phone}
                          {u.email ? ` · ${u.email}` : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="td">
                    <Badge className={ROLE_BADGE[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                  </td>
                  <td className="td text-xs">{formatNumber(u.stats?.customers ?? 0)}</td>
                  <td className="td text-xs">{formatNumber(u.stats?.leads ?? 0)}</td>
                  <td className="td text-xs">{formatNumber(u.stats?.openTasks ?? 0)}</td>
                  <td className="td whitespace-nowrap text-[11px] font-semibold text-slate-700">
                    {formatCompactToman(u.stats?.wonValue ?? 0)}
                    <span className="mr-1 text-[9px] font-normal text-slate-400">
                      ({formatNumber(u.stats?.wonCount ?? 0)})
                    </span>
                  </td>
                  <td className="td">
                    <button
                      onClick={() => toggleActive(u)}
                      disabled={!canEdit(u) || busyId === u.id}
                      className={cn(
                        "badge transition disabled:cursor-default",
                        u.active
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-slate-100 text-slate-500 ring-slate-200",
                      )}
                      title={canEdit(u) ? "تغییر وضعیت حساب" : "دسترسی ندارید"}
                    >
                      {u.active ? <CheckCircle2 className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                      {u.active ? "فعال" : "غیرفعال"}
                    </button>
                  </td>
                  <td className="td">
                    <div className="flex items-center gap-0.5">
                      {canEdit(u) ? (
                        <button
                          onClick={() => {
                            setEditing(u);
                            setFormOpen(true);
                          }}
                          className="icon-btn h-7 w-7"
                          title="ویرایش"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                      {canDelete && u.id !== user.id && u.role !== "ADMIN" ? (
                        <button
                          onClick={() => remove(u)}
                          className="icon-btn h-7 w-7 text-rose-500 hover:bg-rose-50"
                          title="حذف"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card p-5">
        <h2 className="text-sm font-bold text-slate-900">سطوح دسترسی</h2>
        <p className="mt-1 text-[11px] text-slate-400">
          این ماتریس در سرور اعمال می‌شود؛ حتی با دستکاری آدرس‌ها، APIها دسترسی غیرمجاز را رد می‌کنند.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-right">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="th">قابلیت</th>
                <th className="th">مدیر سیستم</th>
                <th className="th">مدیر فروش</th>
                <th className="th">کارشناس فروش</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-[11px]">
              {[
                ["داشبورد مدیریتی و گزارش فروش", true, true, false],
                ["مشاهده همه مشتریان و لیدها", true, true, false],
                ["تخصیص مشتری/لید به کارشناس", true, true, false],
                ["حذف مشتری و لید", true, true, false],
                ["ساخت و ارسال کمپین پیامک/ایمیل", true, true, false],
                ["مدیریت کاربران و نقش‌ها", true, "فقط کارشناسان", false],
                ["حذف کاربر", true, false, false],
                ["مشاهده پرونده‌های خود و ثبت فعالیت", true, true, true],
              ].map(([label, a, b, c]) => (
                <tr key={String(label)}>
                  <td className="td py-2.5 text-[11px] text-slate-600">{label}</td>
                  {[a, b, c].map((v, i) => (
                    <td key={i} className="td py-2.5">
                      {v === true ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : v === false ? (
                        <span className="text-slate-300">—</span>
                      ) : (
                        <span className="text-[10px] text-amber-600">{v}</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <UserForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initial={editing}
        onSaved={(u, temp) => {
          toast.push(
            editing
              ? "اطلاعات کاربر ذخیره شد"
              : `کاربر «${u.name}» اضافه شد${temp ? ` — رمز موقت: ${temp}` : ""}`,
          );
          void load();
        }}
      />
    </div>
  );
}
