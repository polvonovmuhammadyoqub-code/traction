import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a decimal string or integer amount without floating-point arithmetic.
 */
export function formatMoney(
  amount: string | number,
  currency: string = "UZS",
  hidden = false,
): string {
  if (hidden) {
    return `•••••• ${currency}`;
  }
  const str = typeof amount === "number" ? amount.toString() : amount.trim();
  if (!str) return `0 ${currency}`;

  const isNegative = str.startsWith("-");
  const clean = isNegative ? str.slice(1) : str;
  const [intPartRaw, decPartRaw] = clean.split(".");
  const intPart = intPartRaw.replace(/\B(?=(\d{3})+(?!\d))/g, " ");

  if (currency === "UZS" && (!decPartRaw || /^0+$/.test(decPartRaw))) {
    return `${isNegative ? "-" : ""}${intPart} UZS`;
  }

  const decPart = decPartRaw ? `.${decPartRaw.slice(0, 2).padEnd(2, "0")}` : "";
  return `${isNegative ? "-" : ""}${intPart}${decPart} ${currency}`;
}

export function formatShortDate(dateStr: string, locale = "uz-UZ"): string {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
    }).format(d);
  } catch {
    return dateStr;
  }
}

export function getGreetingKey(
  hour = new Date().getHours(),
): "morning" | "afternoon" | "evening" {
  if (hour < 12) return "morning";
  if (hour < 18) return "afternoon";
  return "evening";
}
