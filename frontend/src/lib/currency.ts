export type CurrencyCode = "INR" | "USD";

export const BASE_CURRENCY: CurrencyCode = "INR";
export const CURRENCY_STORAGE_KEY = "verdant_currency_preference_v1";
export const DEFAULT_USD_TO_INR_RATE =
  Number(process.env.NEXT_PUBLIC_USD_TO_INR_RATE) || 85;

interface CurrencyRuntimeState {
  currency: CurrencyCode;
  exchangeRate: number;
}

const runtimeState: CurrencyRuntimeState = {
  currency: BASE_CURRENCY,
  exchangeRate: DEFAULT_USD_TO_INR_RATE,
};

export function setActiveCurrencyState(
  currency: CurrencyCode,
  exchangeRate?: number
): void {
  runtimeState.currency = currency;
  if (
    typeof exchangeRate === "number" &&
    Number.isFinite(exchangeRate) &&
    exchangeRate > 0
  ) {
    runtimeState.exchangeRate = exchangeRate;
  }
}

export function getActiveCurrencyState(): CurrencyRuntimeState {
  return { ...runtimeState };
}

export function detectFallbackCountryFromTimezone(): "IN" | "OTHER" {
  if (typeof Intl === "undefined") return "IN";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") {
      return "IN";
    }
    return tz ? "OTHER" : "IN";
  } catch {
    return "IN";
  }
}

export function convertFromINR(
  amountInINR: number,
  targetCurrency: CurrencyCode,
  exchangeRate: number = runtimeState.exchangeRate
): number {
  const safeAmount = Number(amountInINR) || 0;
  if (safeAmount <= 0) return 0;
  if (targetCurrency === "INR") return safeAmount;
  const safeRate =
    Number.isFinite(exchangeRate) && exchangeRate > 0
      ? exchangeRate
      : DEFAULT_USD_TO_INR_RATE;
  return Number((safeAmount / safeRate).toFixed(2));
}

export function formatCurrencyAmount(
  amount: number,
  currency: CurrencyCode,
  options?: {
    freeLabel?: string;
    isAlreadyConverted?: boolean;
    exchangeRate?: number;
  }
): string {
  const safeAmount = Number(amount) || 0;
  if (safeAmount === 0 && options?.freeLabel !== undefined) {
    return options.freeLabel;
  }

  const displayAmount = options?.isAlreadyConverted
    ? safeAmount
    : convertFromINR(safeAmount, currency, options?.exchangeRate);

  const locale = currency === "INR" ? "en-IN" : "en-US";
  const hasDecimals = Math.abs(displayAmount % 1) > 0.001;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(displayAmount);
}

/**
 * Format an INR base amount in INR (for instructor/admin accounting & payouts).
 */
export function formatINR(
  amountInINR: number,
  options?: { freeLabel?: string }
): string {
  return formatCurrencyAmount(amountInINR, "INR", {
    freeLabel: options?.freeLabel,
    isAlreadyConverted: true,
  });
}
