import { faDigits } from "./jalali";

export { faDigits };

const group = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n)).replace(/,/g, "٬");

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "۰";
  return faDigits(group(n));
}

export function formatToman(n: number | null | undefined): string {
  return `${formatNumber(n ?? 0)} تومان`;
}

export function formatCompactToman(n: number | null | undefined): string {
  const v = n ?? 0;
  if (v >= 1_000_000_000) return `${faDigits((v / 1_000_000_000).toFixed(1).replace(/\.0$/, ""))} میلیارد`;
  if (v >= 1_000_000) return `${faDigits((v / 1_000_000).toFixed(1).replace(/\.0$/, ""))} میلیون`;
  if (v >= 1_000) return `${faDigits(Math.round(v / 1000))} هزار`;
  return formatNumber(v);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] ?? "") + (parts[1][0] ?? "");
}

export function percent(part: number, total: number): number {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function relativeTime(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const diff = Date.now() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "همین حالا";
  if (min < 60) return `${faDigits(min)} دقیقه پیش`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${faDigits(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "دیروز";
  if (days < 7) return `${faDigits(days)} روز پیش`;
  if (days < 30) return `${faDigits(Math.floor(days / 7))} هفته پیش`;
  if (days < 365) return `${faDigits(Math.floor(days / 30))} ماه پیش`;
  return `${faDigits(Math.floor(days / 365))} سال پیش`;
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Turns a Date into the value format required by <input type="datetime-local">. */
export function toDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "وقت بخیر";
  return "شب بخیر";
}
