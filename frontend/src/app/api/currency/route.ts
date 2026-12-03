import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_USD_TO_INR_RATE, type CurrencyCode } from "@/lib/currency";

const EXCHANGE_API_URL = "https://open.er-api.com/v6/latest/USD";

function extractCountryCode(req: NextRequest): string | null {
  const headerCandidates = [
    req.headers.get("x-vercel-ip-country"),
    req.headers.get("cf-ipcountry"),
    req.headers.get("x-country-code"),
    req.headers.get("cloudfront-viewer-country"),
  ];

  for (const raw of headerCandidates) {
    const code = raw?.trim().toUpperCase();
    if (code && code !== "XX" && code !== "T1" && /^[A-Z]{2}$/.test(code)) {
      return code;
    }
  }
  return null;
}

async function getUsdToInrRate(): Promise<number> {
  try {
    const res = await fetch(EXCHANGE_API_URL, {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return DEFAULT_USD_TO_INR_RATE;
    const data = (await res.json()) as { rates?: { INR?: number } };
    const rate = Number(data?.rates?.INR);
    if (Number.isFinite(rate) && rate > 10 && rate < 500) {
      return Number(rate.toFixed(2));
    }
  } catch {
    // Fall back to default configured rate when offline or rate API is unreachable
  }
  return DEFAULT_USD_TO_INR_RATE;
}

export async function GET(req: NextRequest) {
  const country = extractCountryCode(req);
  const detectedCurrency: CurrencyCode | null = country
    ? country === "IN"
      ? "INR"
      : "USD"
    : null;

  const exchangeRate = await getUsdToInrRate();

  return NextResponse.json(
    {
      country,
      currency: detectedCurrency,
      baseCurrency: "INR",
      exchangeRate,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
