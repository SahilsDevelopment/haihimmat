export const CURRENCY = {
  code: "INR",
  locale: "en-IN",
  maximumFractionDigits: 0,
} as const;

export const MIN_ADD_AMOUNT = 49;
export const MAX_ADD_AMOUNT = 10000;
export const PREVIEW_OTP = "246810";
export const REPORT_MAIL = "placeholder@example.com";

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat(CURRENCY.locale, {
    style: "currency",
    currency: CURRENCY.code,
    maximumFractionDigits: CURRENCY.maximumFractionDigits,
  }).format(amount);
}
