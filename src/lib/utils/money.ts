import Decimal from "decimal.js";

export type SupportedCurrency = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AUD";

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  AUD: "A$",
};

const CURRENCY_LOCALES: Record<string, string> = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "de-DE",
  GBP: "en-GB",
  JPY: "ja-JP",
  AUD: "en-AU",
};

export function toDecimal(value: Decimal.Value | null | undefined): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  return new Decimal(value);
}

export function addMoney(...values: (Decimal.Value | null | undefined)[]): Decimal {
  return values.reduce<Decimal>((acc, val) => acc.plus(toDecimal(val)), new Decimal(0));
}

export function subtractMoney(a: Decimal.Value, b: Decimal.Value): Decimal {
  return toDecimal(a).minus(toDecimal(b));
}

export function divideMoney(total: Decimal.Value, divisor: number): Decimal {
  if (divisor <= 0) return new Decimal(0);
  return toDecimal(total).div(divisor).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function formatCurrency(
  amount: Decimal.Value | null | undefined,
  currency = "INR"
): string {
  const num = toDecimal(amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
  const locale = CURRENCY_LOCALES[currency] ?? "en-IN";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: num % 1 === 0 ? 0 : 2,
    }).format(num);
  } catch {
    const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
    return `${symbol}${num.toLocaleString("en-IN")}`;
  }
}

export function getCurrencySymbol(currency = "INR"): string {
  return CURRENCY_SYMBOLS[currency] ?? currency;
}
