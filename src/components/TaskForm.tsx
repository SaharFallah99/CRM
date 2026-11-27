"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiPatch, apiPost } from "@/lib/api";
import type { Task, UserLite } from "@/lib/types";
import { PRIORITIES, TASK_STATUSES, TASK_TYPES } from "@/lib/constants";
import { toDateTimeInput } from "@/lib/format";
import { ErrorBox, Field, Modal } from "./ui";
import { useSession } from "./AppShell";

type Props = {
  open: boolean;
  onClose: () => void;
  initial?: Task | null;
  agents: UserLite[];
  customers?: { id: string; name: string }[];
  defaultCustomerId?: string;
  defaultDate?: Date;
  onSaved: (task: Task) => void;
};

export function TaskForm({
  open,
  onClose,
  initial,
  agents,
  customers = [],
  defaultCustomerId,
  defaultDate,
  onSaved,
}: Props) {
  const { user, permissions } = useSession();
  const canAssign = permissions.includes("tasks:assign");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("CALL");
  const [priority, setPriority] = useState("MEDIUM");
  const [status, setStatus] = useState("TODO");
  const [dueAt, setDueAt] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setDescription(initial?.description ?? "");
    setType(initial?.type ?? "CALL");
    setPriority(initial?.priority ?? "MEDIUM");
    setStatus(initial?.status ?? "TODO");
    setDueAt(toDateTimeInput(initial ? new Date(initial.dueAt) : defaultDate ?? new Date(Date.now() + 3600_000)));
    setAssigneeId(initial?.assigneeId ?? user.id);
    setCustomerId(initial?.customerId ?? defaultCustomerId ?? "");
    setError("");
  }, [open, initial, defaultDate, defaultCustomerId, user.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("عنوان تسک را وارد کنید");
    if (!dueAt) return setError("تاریخ و ساعت را انتخاب کنید");

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        type,
        priority,
        status,
        dueAt: new Date(dueAt).toISOString(),
        assigneeId: assigneeId || null,
        customerId: customerId || null,
      };
      const res = initial
        ? await apiPatch<{ task: Task }>(`/api/tasks/${initial.id}`, payload)
        : await apiPost<{ task: Task }>("/api/tasks", payload);
      onSaved(res.task);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره تسک ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "ویرایش تسک" : "ایجاد تسک جدید"}
      subtitle={initial ? initial.title : "تسک را برای خود یا یکی از کارشناسان تعیین کنید"}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="task-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {initial ? "ذخیره تغییرات" : "ثبت تسک"}
          </button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} className="space-y-4">
        {error ? <ErrorBox message={error} /> : null}

        <Field label="عنوان تسک" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="مثلاً تماس پیگیری فاکتور" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نوع فعالیت">
            <select value={type} onChange={(e) => setType(e.target.value)} className="input">
              {TASK_TYPES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="اولویت">
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input">
              {Object.entries(PRIORITIES).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="تاریخ و ساعت" required>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="input"
              dir="ltr"
            />
          </Field>
          {initial ? (
            <Field label="وضعیت">
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
                {TASK_STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {canAssign ? (
            <Field label="مسئول انجام">
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="input">
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {customers.length ? (
            <Field label="مشتری مرتبط">
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input">
                <option value="">بدون مشتری</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </div>

        <Field label="توضیحات">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="input resize-none"
            placeholder="جزئیات یا چک‌لیست انجام کار..."
          />
        </Field>
      </form>
    </Modal>
  );
}
