"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { apiPatch, apiPost } from "@/lib/api";
import type { Customer, UserLite } from "@/lib/types";
import { CITIES, LEAD_SOURCES, PIPELINE_STAGES } from "@/lib/constants";
import { formatToman } from "@/lib/format";
import { ErrorBox, Field, Modal } from "./ui";
import { useSession } from "./AppShell";

type Props = {
  open: boolean;
  onClose: () => void;
  initial?: Customer | null;
  agents: UserLite[];
  onSaved: (customer: Customer) => void;
};

export function CustomerForm({ open, onClose, initial, agents, onSaved }: Props) {
  const { permissions } = useSession();
  const canAssign = permissions.includes("customers:assign");

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("تهران");
  const [source, setSource] = useState("WEBSITE");
  const [stage, setStage] = useState("INITIAL_NEGOTIATION");
  const [value, setValue] = useState("0");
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
    setStage(initial?.stage ?? "INITIAL_NEGOTIATION");
    setValue(String(initial?.value ?? 0));
    setOwnerId(initial?.ownerId ?? "");
    setNotes(initial?.notes ?? "");
    setError("");
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("نام مشتری را وارد کنید");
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
        stage,
        value: Number(value) || 0,
        ownerId: ownerId || null,
        notes: notes.trim() || null,
      };
      const res = initial
        ? await apiPatch<{ customer: Customer }>(`/api/customers/${initial.id}`, payload)
        : await apiPost<{ customer: Customer }>("/api/customers", payload);
      onSaved(res.customer);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره مشتری ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? "ویرایش مشتری" : "افزودن مشتری جدید"}
      subtitle={initial ? initial.name : "اطلاعات مشتری را کامل کنید"}
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="customer-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {initial ? "ذخیره تغییرات" : "ثبت مشتری"}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} className="space-y-4">
        {error ? <ErrorBox message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام و نام خانوادگی" required>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="مثلاً مریم صادقی" />
          </Field>
          <Field label="نام شرکت">
            <input value={company} onChange={(e) => setCompany(e.target.value)} className="input" placeholder="مثلاً پتروشیمی آریا" />
          </Field>
          <Field label="شماره تماس" required>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" dir="ltr" placeholder="02188776655" />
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
          <Field label="منبع آشنایی">
            <select value={source} onChange={(e) => setSource(e.target.value)} className="input">
              {LEAD_SOURCES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="مرحله فروش">
            <select value={stage} onChange={(e) => setStage(e.target.value)} className="input">
              {PIPELINE_STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="ارزش قرارداد (تومان)" hint={formatToman(Number(value) || 0)}>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
              placeholder="0"
            />
          </Field>
        </div>

        {canAssign ? (
          <Field label="کارشناس مسئول">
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
            placeholder="نیازها، شرایط و نکات مهم مشتری..."
          />
        </Field>
      </form>
    </Modal>
  );
}
