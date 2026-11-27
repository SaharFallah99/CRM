"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiPatch, apiPost } from "@/lib/api";
import type { TeamUser } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/constants";
import { assignableRoles } from "@/lib/rbac";
import { ErrorBox, Field, Modal } from "./ui";
import { useSession } from "./AppShell";

type Props = {
  open: boolean;
  onClose: () => void;
  initial?: TeamUser | null;
  onSaved: (user: TeamUser, temporaryPassword?: string) => void;
};

export function UserForm({ open, onClose, initial, onSaved }: Props) {
  const { user } = useSession();
  const roles = useMemo(() => assignableRoles(user.role), [user.role]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(roles[0] ?? "SALES_AGENT");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setPhone(initial?.phone ?? "");
    setEmail(initial?.email ?? "");
    setRole(initial?.role ?? roles[0] ?? "SALES_AGENT");
    setPassword("");
    setError("");
  }, [open, initial, roles]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("نام کاربر را وارد کنید");
    if (!initial && !phone.trim()) return setError("شماره موبایل را وارد کنید");
    if (password && password.length < 6) return setError("رمز عبور حداقل ۶ کاراکتر باشد");

    setLoading(true);
    try {
      if (initial) {
        const res = await apiPatch<{ user: TeamUser }>(`/api/users/${initial.id}`, {
          name: name.trim(),
          email: email.trim() || null,
          role,
          ...(password ? { password } : {}),
        });
        onSaved(res.user);
      } else {
        const res = await apiPost<{ user: TeamUser; temporaryPassword?: string }>("/api/users", {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          role,
          ...(password ? { password } : {}),
        });
        onSaved(res.user, res.temporaryPassword);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره کاربر ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "ویرایش کاربر" : "افزودن عضو جدید"}
      subtitle={initial ? initial.name : "یک کارشناس یا مدیر جدید به تیم اضافه کنید"}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="user-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {initial ? "ذخیره تغییرات" : "افزودن کاربر"}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} className="space-y-4">
        {error ? <ErrorBox message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام و نام خانوادگی" required>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="مثلاً سارا محمدی" />
          </Field>
          <Field label="شماره موبایل" required hint={initial ? "شماره موبایل قابل ویرایش نیست" : "برای ورود با کد یکبار مصرف استفاده می‌شود"}>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={Boolean(initial)}
              className="input disabled:bg-slate-50 disabled:text-slate-400"
              dir="ltr"
              placeholder="09121234567"
            />
          </Field>
          <Field label="ایمیل">
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="input" dir="ltr" placeholder="name@company.ir" />
          </Field>
          <Field label="نقش و سطح دسترسی">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="input" disabled={roles.length <= 1}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          label={initial ? "رمز عبور جدید (اختیاری)" : "رمز عبور (اختیاری)"}
          hint={initial ? "در صورت خالی بودن، رمز فعلی حفظ می‌شود" : "در صورت خالی بودن، ۱۲۳۴۵۶ تنظیم می‌شود"}
        >
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="text"
            className="input"
            dir="ltr"
            placeholder="حداقل ۶ کاراکتر"
          />
        </Field>

        <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-[10px] leading-5 text-slate-500">
          <b className="text-slate-600">نکته دسترسی:</b> کارشناس فروش فقط مشتریان، لیدها و تسک‌های خودش را
          می‌بیند؛ داشبورد مدیریتی و کمپین‌ها برای او نمایش داده نمی‌شود.
        </div>
      </form>
    </Modal>
  );
}
