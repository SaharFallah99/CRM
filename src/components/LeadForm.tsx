"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiPatch, apiPost } from "@/lib/api";
import type { Lead, UserLite } from "@/lib/types";
import { CITIES, LEAD_SOURCES, LEAD_STATUSES } from "@/lib/constants";
import { ErrorBox, Field, Modal } from "./ui";
import { useSession } from "./AppShell";

type Props = {
  open: boolean;
  onClose: () => void;
  initial?: Lead | null;
  agents: UserLite[];
  onSaved: (lead: Lead) => void;
};

export function LeadForm({ open, onClose, initial, agents, onSaved }: Props) {
  const { permissions } = useSession();
  const canAssign = permissions.includes("leads:assign");

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("تهران");
  const [source, setSource] = useState("WEBSITE");
  const [status, setStatus] = useState("NEW");
  const [score, setScore] = useState("50");
  const [ownerId, setOwnerId] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? "");
    setCompany(initial?.company ?? "");
    setPhone(initial?.phone ?? "");
    setEmail(initial?.email ?? "");
    setCity(initial?.city ?? "تهران");
    setSource(initial?.source ?? "WEBSITE");
    setStatus(initial?.status ?? "NEW");
    setScore(String(initial?.score ?? 50));
    setOwnerId(initial?.ownerId ?? "");
    setNotes(initial?.notes ?? "");
    setError("");
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("نام لید را وارد کنید");
    if (!phone.trim()) return setError("شماره تماس را وارد کنید");

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        company: company.trim() || null,
        phone: phone.trim(),
        email: email.trim() || null,
        city: city || null,
        source,
        status,
        score: Number(score) || 0,
        ownerId: ownerId || null,
        notes: notes.trim() || null,
      };
      const res = initial
        ? await apiPatch<{ lead: Lead }>(`/api/leads/${initial.id}`, payload)
        : await apiPost<{ lead: Lead }>("/api/leads", payload);
      onSaved(res.lead);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره لید ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "ویرایش لید" : "افزودن لید جدید"}
      subtitle={initial ? initial.name : "اطلاعات فرد علاقه‌مند به محصولات را ثبت کنید"}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="lead-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {initial ? "ذخیره تغییرات" : "ثبت لید"}
          </button>
        </>
      }
    >
      <form id="lead-form" onSubmit={submit} className="space-y-4">
        {error ? <ErrorBox message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام و نام خانوادگی" required>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="مثلاً نیما اسدی" />
          </Field>
          <Field label="نام شرکت">
            <input value={company} onChange={(e) => setCompany(e.target.value)} className="input" placeholder="مثلاً آریوس تجارت" />
          </Field>
          <Field label="شماره تماس" required>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" dir="ltr" placeholder="09121112233" />
          </Field>
          <Field label="ایمیل">
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="input" dir="ltr" placeholder="name@company.ir" />
          </Field>
          <Field label="شهر">
            <select value={city} onChange={(e) => setCity(e.target.value)} className="input">
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="منبع جذب" required>
            <select value={source} onChange={(e) => setSource(e.target.value)} className="input">
              {LEAD_SOURCES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="وضعیت">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
              {LEAD_STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="امتیاز علاقه‌مندی (۰ تا ۱۰۰)" hint={`${score} از ۱۰۰`}>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="mt-3 w-full accent-brand-600"
            />
          </Field>
        </div>

        {canAssign ? (
          <Field label="کارشناس پیگیری">
            <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="input">
              <option value="">بدون کارشناس (تخصیص نیافته)</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <Field label="یادداشت">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="input resize-none"
            placeholder="نیاز مشتری، منبع دقیق آشنایی و نکات پیگیری..."
          />
        </Field>
      </form>
    </Modal>
  );
}
