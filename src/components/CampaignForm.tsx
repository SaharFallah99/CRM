"use client";

import { useEffect, useState } from "react";
import { Loader2, Mail, MessageSquare, Users } from "lucide-react";
import { apiGet, apiPost } from "@/lib/api";
import type { Campaign, Customer } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import { ErrorBox, Field, Modal, cn } from "./ui";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (campaign: Campaign) => void;
};

const AUDIENCES = [
  { key: "CUSTOMERS", label: "همه مشتریان", desc: "مشتریان دارای شماره تماس یا ایمیل" },
  { key: "LEADS", label: "لیدهای فعال", desc: "لیدهایی که هنوز تبدیل یا از دست نرفته‌اند" },
  { key: "SELECTED", label: "انتخاب دستی", desc: "انتخاب چند مشتری خاص از فهرست" },
];

export function CampaignForm({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<"SMS" | "EMAIL">("SMS");
  const [audience, setAudience] = useState("CUSTOMERS");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [counts, setCounts] = useState({ customers: 0, leads: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName("");
    setChannel("SMS");
    setAudience("CUSTOMERS");
    setSubject("");
    setBody("");
    setSelected([]);
    setError("");

    Promise.all([
      apiGet<{ total: number }>("/api/customers?pageSize=5").catch(() => ({ total: 0 })),
      apiGet<{ total: number }>("/api/leads?pageSize=5").catch(() => ({ total: 0 })),
    ]).then(([c, l]) => setCounts({ customers: c.total, leads: l.total }));
  }, [open]);

  useEffect(() => {
    if (audience !== "SELECTED" || customers.length) return;
    apiGet<{ items: Customer[] }>("/api/customers?pageSize=100")
      .then((r) => setCustomers(r.items))
      .catch(() => {});
  }, [audience, customers.length]);

  const estimated =
    audience === "SELECTED"
      ? selected.length
      : audience === "LEADS"
        ? counts.leads
        : counts.customers;

  const smsSegments = Math.max(1, Math.ceil(body.length / 70));
  const overLimit = channel === "SMS" && body.length > 500;

  function toggleCustomer(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("نام کمپین را وارد کنید");
    if (!body.trim()) return setError("متن پیام را وارد کنید");
    if (channel === "EMAIL" && !subject.trim()) return setError("موضوع ایمیل را وارد کنید");
    if (overLimit) return setError("متن پیامک حداکثر ۵۰۰ کاراکتر باشد");
    if (audience === "SELECTED" && !selected.length) return setError("حداقل یک مشتری انتخاب کنید");

    setLoading(true);
    try {
      const res = await apiPost<{ campaign: Campaign }>("/api/campaigns", {
        name: name.trim(),
        channel,
        audience,
        subject: channel === "EMAIL" ? subject.trim() : null,
        body: body.trim(),
        recipientIds: audience === "SELECTED" ? selected : undefined,
      });
      onCreated(res.campaign);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ساخت کمپین ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="کمپین ارتباطی جدید"
      subtitle="ارسال گروهی پیامک یا ایمیل به مشتریان و لیدها"
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="campaign-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            ساخت کمپین
          </button>
        </>
      }
    >
      <form id="campaign-form" onSubmit={submit} className="space-y-4">
        {error ? <ErrorBox message={error} /> : null}

        <Field label="نام کمپین" required>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="مثلاً اطلاع‌رسانی جشنواره پایان سال" />
        </Field>

        <div>
          <label className="label">کانال ارسال</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setChannel("SMS")}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-3 text-right transition",
                channel === "SMS" ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100" : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", channel === "SMS" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>
                <MessageSquare className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-800">پیامک</p>
                <p className="text-[10px] text-slate-400">ارسال به شماره موبایل</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setChannel("EMAIL")}
              className={cn(
                "flex items-center gap-2.5 rounded-xl border p-3 text-right transition",
                channel === "EMAIL" ? "border-brand-400 bg-brand-50 ring-2 ring-brand-100" : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", channel === "EMAIL" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>
                <Mail className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-slate-800">ایمیل</p>
                <p className="text-[10px] text-slate-400">ارسال به آدرس ایمیل</p>
              </div>
            </button>
          </div>
        </div>

        <div>
          <label className="label">مخاطبین</label>
          <div className="grid gap-2 sm:grid-cols-3">
            {AUDIENCES.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => setAudience(a.key)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-right transition",
                  audience === a.key ? "border-brand-400 bg-brand-50 ring-1 ring-brand-200" : "border-slate-200 hover:bg-slate-50",
                )}
              >
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                  <Users className="h-3 w-3" /> {a.label}
                </p>
                <p className="mt-1 text-[9px] leading-4 text-slate-400">{a.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {audience === "SELECTED" ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0">انتخاب مشتریان</label>
              <span className="text-[10px] text-slate-400">{formatNumber(selected.length)} نفر انتخاب شده</span>
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
              {customers.map((c) => {
                const hasContact = channel === "EMAIL" ? Boolean(c.email) : Boolean(c.phone);
                return (
                  <label
                    key={c.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] transition hover:bg-slate-50",
                      !hasContact && "opacity-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(c.id)}
                      onChange={() => toggleCustomer(c.id)}
                      disabled={!hasContact}
                      className="h-3.5 w-3.5 accent-brand-600"
                    />
                    <span className="flex-1 text-slate-700">{c.name}</span>
                    <span className="text-[9px] text-slate-400" dir="ltr">
                      {channel === "EMAIL" ? c.email || "بدون ایمیل" : c.phone}
                    </span>
                  </label>
                );
              })}
              {!customers.length ? <p className="px-2 py-3 text-[11px] text-slate-400">مشتری‌ای یافت نشد.</p> : null}
            </div>
          </div>
        ) : null}

        <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
          تخمین گیرندگان: <b>{formatNumber(estimated)}</b>{" "}
          {audience === "LEADS" ? "لید فعال" : "مشتری"} — گیرندگان بدون اطلاعات تماس معتبر به‌صورت خودکار حذف می‌شوند.
        </div>

        {channel === "EMAIL" ? (
          <Field label="موضوع ایمیل" required>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input" placeholder="مثلاً معرفی محصولات جدید" />
          </Field>
        ) : null}

        <Field
          label={channel === "SMS" ? "متن پیامک" : "متن ایمیل"}
          hint={
            channel === "SMS"
              ? `${formatNumber(body.length)} از ۵۰۰ کاراکتر · ${formatNumber(smsSegments)} پیامک`
              : `${formatNumber(body.length)} از ۳۰۰۰ کاراکتر`
          }
          error={overLimit ? "متن پیامک بیش از ۵۰۰ کاراکتر است" : undefined}
        >
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, 3000))}
            rows={5}
            className="input resize-none leading-7"
            placeholder={
              channel === "SMS"
                ? "مشتری گرامی، جشنواره پایان سال آغاز شد..."
                : "سلام،\nسبد محصولات جدید ما آماده ارائه است..."
            }
          />
        </Field>
      </form>
    </Modal>
  );
}
