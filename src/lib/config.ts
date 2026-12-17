// Prices in PKR. Keep in sync with confirm_payment() in supabase/migrations/0001_init.sql.
export const MONTHLY_FEE = 500;
export const SETUP_FEE = 1000;

export const PAYMENT_METHODS = ["EasyPaisa", "JazzCash", "Bank transfer", "Cash", "Other"] as const;

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function cardUrl(slug: string): string {
  return `${siteUrl()}/r/${slug}`;
}
