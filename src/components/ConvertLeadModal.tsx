"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { apiPost } from "@/lib/api";
import type { Customer, Lead, UserLite } from "@/lib/types";
import { PIPELINE_STAGES } from "@/lib/constants";
import { ErrorBox, Field, Modal } from "./ui";

type Props = {
  lead: Lead | null;
  agents: UserLite[];
  onClose: () => void;
  onConverted: (customer: Customer) => void;
};

export function ConvertLeadModal({ lead, agents, onClose, onConverted }: Props) {
  const router = useRouter();
  const [stage, setStage] = useState("INITIAL_NEGOTIATION");
  const [value, setValue] = useState("0");
  const [ownerId, setOwnerId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!lead) return;
    setStage("INITIAL_NEGOTIATION");
    setValue("0");
    setOwnerId(lead.ownerId ?? "");
    setError("");
  }, [lead]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiPost<{ customer: Customer }>(`/api/leads/${lead.id}/convert`, {
        stage,
        value: Number(value) || 0,
        ownerId: ownerId || null,
      });
      onConverted(res.customer);
      onClose();
      router.push(`/customers/${res.customer.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تبدیل لید ناموفق بود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={Boolean(lead)}
      onClose={onClose}
      title="تبدیل لید به مشتری"
      subtitle={lead ? `${lead.name}${lead.company ? " — " + lead.company : ""}` : ""}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost" disabled={loading}>
            انصراف
          </button>
          <button type="submit" form="convert-form" className="btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            تبدیل به مشتری
          </button>
        </>
      }
    >
      <form id="convert-form" onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-brand-50 px-4 py-3 text-[11px] leading-6 text-brand-800">
          با تایید این مرحله، یک پرونده مشتری با اطلاعات این لید ساخته می‌شود و لید به وضعیت
          «تبدیل‌شده» تغییر می‌کند.
        </div>
        {error ? <ErrorBox message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="مرحله اولیه در پایپ‌لاین">
            <select value={stage} onChange={(e) => setStage(e.target.value)} className="input">
              {PIPELINE_STAGES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="ارزش تخمینی (تومان)" hint={Number(value) ? `${Number(value).toLocaleString("fa-IR")} تومان` : "بدون مبلغ"}>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
              className="input"
              dir="ltr"
              inputMode="numeric"
            />
          </Field>
        </div>

        <Field label="کارشناس مسئول">
          <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="input">
            <option value="">بدون کارشناس</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Modal>
  );
}
