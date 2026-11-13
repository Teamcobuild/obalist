import type { CurrencyCode } from "./types";

type CurrencyMeta = { label: string; locale: string; symbol: string };

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  NGN: { label: "Nigerian Naira", locale: "en-NG", symbol: "₦" },
  GHS: { label: "Ghanaian Cedi", locale: "en-GH", symbol: "GH₵" },
  KES: { label: "Kenyan Shilling", locale: "en-KE", symbol: "KSh" },
  USD: { label: "US Dollar", locale: "en-US", symbol: "$" },
};

/**
 * Formats an amount with the currency symbol, no decimals.
 * Built by hand rather than with Intl currency style because Intl renders
 * NGN as "NGN 1,000" in many locales, and the design uses "₦1,000".
 */
export function formatMoney(amount: number, currency: CurrencyCode = "NGN") {
  const { symbol } = CURRENCIES[currency];
  const sign = amount < 0 ? "-" : "";
  const value = Math.round(Math.abs(amount)).toLocaleString("en-US");
  return `${sign}${symbol}${value}`;
}

/** Compact form for chart axes: ₦1.2k, ₦12k */
export function formatMoneyCompact(
  amount: number,
  currency: CurrencyCode = "NGN",
) {
  const { symbol } = CURRENCIES[currency];
  if (Math.abs(amount) < 1000) return `${symbol}${Math.round(amount)}`;
  const k = amount / 1000;
  return `${symbol}${Number.isInteger(k) ? k : k.toFixed(1)}k`;
}

export function formatPercent(value: number, { signed = false } = {}) {
  const rounded = Math.round(value * 10) / 10;
  const sign = signed && rounded > 0 ? "+" : "";
  return `${sign}${rounded}%`;
}

export function pluralize(count: number, singular: string, plural?: string) {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetween(from: Date, to: Date) {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / DAY_MS);
}

export function formatRelativeDays(date: Date, now: Date) {
  const days = daysBetween(date, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "1 week ago";
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

export function formatLongDate(date: Date) {
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}
