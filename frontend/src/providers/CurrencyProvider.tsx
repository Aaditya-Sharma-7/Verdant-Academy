"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  BASE_CURRENCY,
  CURRENCY_STORAGE_KEY,
  DEFAULT_USD_TO_INR_RATE,
  convertFromINR,
  detectFallbackCountryFromTimezone,
  formatCurrencyAmount,
  formatINR,
  setActiveCurrencyState,
  type CurrencyCode,
} from "@/lib/currency";

interface CurrencyContextValue {
  currency: CurrencyCode;
  baseCurrency: CurrencyCode;
  exchangeRate: number;
  country: string | null;
  isLoading: boolean;
  setCurrency: (next: CurrencyCode) => void;
  formatPrice: (amountInINR: number) => string;
  formatAmount: (amountInINR: number, freeLabel?: string) => string;
  formatBasePrice: (amountInINR: number, freeLabel?: string) => string;
  convertPrice: (amountInINR: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(
  undefined
);

function readStoredCurrency(): CurrencyCode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (raw === "INR" || raw === "USD") return raw;
  } catch {
    // Ignore storage access failures
  }
  return null;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(BASE_CURRENCY);
  const [exchangeRate, setExchangeRate] = useState<number>(
    DEFAULT_USD_TO_INR_RATE
  );
  const [country, setCountry] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function resolveCurrency() {
      const stored = readStoredCurrency();

      try {
        const res = await fetch("/api/currency", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as {
            country?: string | null;
            currency?: CurrencyCode | null;
            exchangeRate?: number;
          };

          const nextRate =
            typeof data.exchangeRate === "number" && data.exchangeRate > 0
              ? data.exchangeRate
              : DEFAULT_USD_TO_INR_RATE;

          setExchangeRate(nextRate);
          setCountry(data.country ?? null);

          const resolved: CurrencyCode =
            stored ??
            (data.currency === "INR" || data.currency === "USD"
              ? data.currency
              : detectFallbackCountryFromTimezone() === "IN"
                ? "INR"
                : "USD");

          setCurrencyState(resolved);
          setActiveCurrencyState(resolved, nextRate);
          return;
        }
      } catch {
        // Fall back to stored preference or timezone detection below
      }

      if (active) {
        const fallback: CurrencyCode =
          stored ??
          (detectFallbackCountryFromTimezone() === "IN" ? "INR" : "USD");
        setCurrencyState(fallback);
        setActiveCurrencyState(fallback, DEFAULT_USD_TO_INR_RATE);
      }
    }

    resolveCurrency().finally(() => {
      if (active) setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const setCurrency = useCallback(
    (next: CurrencyCode) => {
      setCurrencyState(next);
      setActiveCurrencyState(next, exchangeRate);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(CURRENCY_STORAGE_KEY, next);
        } catch {
          // Ignore storage errors
        }
      }
    },
    [exchangeRate]
  );

  const formatPrice = useCallback(
    (amountInINR: number) =>
      formatCurrencyAmount(amountInINR, currency, {
        freeLabel: "Free",
        exchangeRate,
      }),
    [currency, exchangeRate]
  );

  const formatAmount = useCallback(
    (amountInINR: number, freeLabel?: string) =>
      formatCurrencyAmount(amountInINR, currency, {
        freeLabel,
        exchangeRate,
      }),
    [currency, exchangeRate]
  );

  const formatBasePrice = useCallback(
    (amountInINR: number, freeLabel?: string) =>
      formatINR(amountInINR, { freeLabel }),
    []
  );

  const convertPrice = useCallback(
    (amountInINR: number) =>
      convertFromINR(amountInINR, currency, exchangeRate),
    [currency, exchangeRate]
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      baseCurrency: BASE_CURRENCY,
      exchangeRate,
      country,
      isLoading,
      setCurrency,
      formatPrice,
      formatAmount,
      formatBasePrice,
      convertPrice,
    }),
    [
      currency,
      exchangeRate,
      country,
      isLoading,
      setCurrency,
      formatPrice,
      formatAmount,
      formatBasePrice,
      convertPrice,
    ]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return ctx;
}
