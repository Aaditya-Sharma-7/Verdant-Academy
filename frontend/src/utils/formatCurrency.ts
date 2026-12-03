import {
  formatCurrencyAmount,
  getActiveCurrencyState,
} from "@/lib/currency";

export function formatCurrency(amount: number): string {
  const { currency, exchangeRate } = getActiveCurrencyState();
  return formatCurrencyAmount(amount, currency, {
    freeLabel: "Free",
    exchangeRate,
  });
}

