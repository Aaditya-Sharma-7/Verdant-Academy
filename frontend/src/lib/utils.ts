import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  formatCurrencyAmount,
  getActiveCurrencyState,
} from "@/lib/currency";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  const { currency, exchangeRate } = getActiveCurrencyState();
  return formatCurrencyAmount(price, currency, {
    freeLabel: "Free",
    exchangeRate,
  });
}

export function calculateDiscount(originalPrice: number, currentPrice: number): number {
  if (originalPrice <= 0 || currentPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
}

export function formatCompactNumber(num: number): string {
  if (num >= 1000) {
    const k = num / 1000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return num.toString();
}

export function formatDurationHours(hours: number): string {
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  return `${hours % 1 === 0 ? hours : hours.toFixed(1)} hrs`;
}

export function formatShortDate(
  dateValue?: string | Date | null,
  fallback = "—"
): string {
  if (!dateValue) return fallback;
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function toDateInputValue(dateValue?: string | Date | null): string {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (isNaN(d.getTime())) return new Date().toISOString().split("T")[0];
  return d.toISOString().split("T")[0];
}

export function addOneYearDateString(dateValue?: string | Date | null): string {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setFullYear(fallback.getFullYear() + 1);
    return fallback.toISOString().split("T")[0];
  }
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split("T")[0];
}

export function isDateExpired(dateValue?: string | Date | null): boolean {
  if (!dateValue) return false;
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return false;
  return d.getTime() <= Date.now();
}

