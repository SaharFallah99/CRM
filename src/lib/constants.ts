export type Role = "ADMIN" | "SALES_MANAGER" | "SALES_AGENT";

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "مدیر سیستم",
  SALES_MANAGER: "مدیر فروش",
  SALES_AGENT: "کارشناس فروش",
};

export const ROLE_BADGE: Record<string, string> = {
  ADMIN: "bg-rose-50 text-rose-700 ring-rose-200",
  SALES_MANAGER: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  SALES_AGENT: "bg-slate-100 text-slate-700 ring-slate-200",
};

export type StageKey =
  | "INITIAL_NEGOTIATION"
  | "FOLLOW_UP"
  | "INVOICE_SENT"
  | "INVOICE_APPROVED"
  | "SENT_TO_PRODUCTION"
  | "WON"
  | "LOST";

export const PIPELINE_STAGES: {
  key: StageKey;
  label: string;
  short: string;
  badge: string;
  dot: string;
  bar: string;
  soft: string;
}[] = [
  {
    key: "INITIAL_NEGOTIATION",
    label: "مذاکرات اولیه",
    short: "مذاکره",
    badge: "bg-sky-50 text-sky-700 ring-sky-200",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
    soft: "bg-sky-50",
  },
  {
    key: "FOLLOW_UP",
    label: "پیگیری",
    short: "پیگیری",
    badge: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    soft: "bg-amber-50",
  },
  {
    key: "INVOICE_SENT",
    label: "ارسال فاکتور",
    short: "فاکتور",
    badge: "bg-violet-50 text-violet-700 ring-violet-200",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
    soft: "bg-violet-50",
  },
  {
    key: "INVOICE_APPROVED",
    label: "تایید فاکتور",
    short: "تایید",
    badge: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
    bar: "bg-blue-500",
    soft: "bg-blue-50",
  },
  {
    key: "SENT_TO_PRODUCTION",
    label: "ارسال برای برنامه‌ریزی و تولید",
    short: "تولید",
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    dot: "bg-indigo-500",
    bar: "bg-indigo-500",
    soft: "bg-indigo-50",
  },
  {
    key: "WON",
    label: "قرارداد نهایی / فروش موفق",
    short: "فروش موفق",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
    soft: "bg-emerald-50",
  },
  {
    key: "LOST",
    label: "از دست رفته",
    short: "از دست رفته",
    badge: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
    soft: "bg-rose-50",
  },
];

export const STAGE_MAP = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.key, s])) as Record<
  string,
  (typeof PIPELINE_STAGES)[number]
>;

export const OPEN_STAGES: StageKey[] = [
  "INITIAL_NEGOTIATION",
  "FOLLOW_UP",
  "INVOICE_SENT",
  "INVOICE_APPROVED",
  "SENT_TO_PRODUCTION",
];

export type LeadStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "CONVERTED" | "LOST";

export const LEAD_STATUSES: { key: LeadStatus; label: string; badge: string; dot: string }[] = [
  { key: "NEW", label: "جدید", badge: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500" },
  { key: "CONTACTED", label: "تماس گرفته شد", badge: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  { key: "QUALIFIED", label: "واجد شرایط", badge: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
  { key: "CONVERTED", label: "تبدیل به مشتری", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  { key: "LOST", label: "از دست رفته", badge: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
];

export const LEAD_STATUS_MAP = Object.fromEntries(LEAD_STATUSES.map((s) => [s.key, s]));

export const LEAD_SOURCES: { key: string; label: string; badge: string }[] = [
  { key: "WEBSITE", label: "وب‌سایت", badge: "bg-sky-50 text-sky-700 ring-sky-200" },
  { key: "INSTAGRAM", label: "اینستاگرام", badge: "bg-pink-50 text-pink-700 ring-pink-200" },
  { key: "TELEGRAM", label: "تلگرام", badge: "bg-cyan-50 text-cyan-700 ring-cyan-200" },
  { key: "REFERRAL", label: "معرفی مشتری", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { key: "EXHIBITION", label: "نمایشگاه", badge: "bg-violet-50 text-violet-700 ring-violet-200" },
  { key: "COLD_CALL", label: "تماس سرد", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  { key: "GOOGLE_ADS", label: "تبلیغات گوگل", badge: "bg-blue-50 text-blue-700 ring-blue-200" },
  { key: "OTHER", label: "سایر", badge: "bg-slate-100 text-slate-700 ring-slate-200" },
];

export const SOURCE_MAP = Object.fromEntries(LEAD_SOURCES.map((s) => [s.key, s]));

export const TASK_TYPES: { key: string; label: string; color: string; icon: string }[] = [
  { key: "CALL", label: "تماس تلفنی", color: "bg-sky-500", icon: "📞" },
  { key: "MEETING", label: "جلسه", color: "bg-violet-500", icon: "👥" },
  { key: "FOLLOW_UP", label: "پیگیری", color: "bg-amber-500", icon: "🔁" },
  { key: "VISIT", label: "بازدید", color: "bg-emerald-500", icon: "🚗" },
  { key: "OTHER", label: "سایر", color: "bg-slate-400", icon: "📌" },
];

export const TASK_TYPE_MAP = Object.fromEntries(TASK_TYPES.map((t) => [t.key, t]));

export const TASK_STATUSES: { key: string; label: string; badge: string }[] = [
  { key: "TODO", label: "انجام نشده", badge: "bg-slate-100 text-slate-600 ring-slate-200" },
  { key: "IN_PROGRESS", label: "در حال انجام", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  { key: "DONE", label: "انجام شد", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { key: "CANCELED", label: "لغو شده", badge: "bg-rose-50 text-rose-700 ring-rose-200" },
];

export const TASK_STATUS_MAP = Object.fromEntries(TASK_STATUSES.map((t) => [t.key, t]));

export const PRIORITIES: Record<string, { label: string; badge: string; dot: string }> = {
  LOW: { label: "کم", badge: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
  MEDIUM: { label: "متوسط", badge: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  HIGH: { label: "فوری", badge: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
};

export const CAMPAIGN_STATUS: Record<string, { label: string; badge: string }> = {
  DRAFT: { label: "پیش‌نویس", badge: "bg-slate-100 text-slate-600 ring-slate-200" },
  QUEUED: { label: "در صف ارسال", badge: "bg-amber-50 text-amber-700 ring-amber-200" },
  SENDING: { label: "در حال ارسال", badge: "bg-sky-50 text-sky-700 ring-sky-200" },
  DONE: { label: "ارسال شد", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  FAILED: { label: "خطا", badge: "bg-rose-50 text-rose-700 ring-rose-200" },
};

export const ACTIVITY_ICONS: Record<string, string> = {
  NOTE: "📝",
  CALL: "📞",
  EMAIL: "✉️",
  SMS: "💬",
  STAGE: "🚚",
  MEETING: "👥",
  SYSTEM: "⚙️",
};

export const CITIES = ["تهران", "اصفهان", "مشهد", "شیراز", "تبریز", "کرج", "قم", "اهواز", "رشت", "یزد", "کرمان", "سایر"];
