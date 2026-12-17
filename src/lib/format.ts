const PK_TZ = "Asia/Karachi";

/** Today's date in Pakistan as YYYY-MM-DD. */
export function pkToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: PK_TZ }).format(new Date());
}

/** Format a YYYY-MM-DD date as "17 Dec 2026". */
export function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  const date = new Date(`${d.slice(0, 10)}T00:00:00Z`);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(ts: string | null | undefined): string {
  if (!ts) return "—";
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: PK_TZ,
  });
}

export function formatPKR(n: number): string {
  return `PKR ${n.toLocaleString("en-US")}`;
}

/** Whole days from today (PKT) to the given date. Negative = in the past. */
export function daysUntil(d: string | null | undefined): number | null {
  if (!d) return null;
  const a = Date.parse(`${pkToday()}T00:00:00Z`);
  const b = Date.parse(`${d.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** Add one calendar month, clamping to month end (matches Postgres `date + interval '1 month'`). */
export function addOneMonth(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  const targetMonth = m; // 0-based index of next month
  const lastDay = new Date(Date.UTC(y, targetMonth + 1, 0)).getUTCDate();
  const result = new Date(Date.UTC(y, targetMonth, Math.min(day, lastDay)));
  return result.toISOString().slice(0, 10);
}

/** The due date a payment recorded today would produce (mirrors confirm_payment()). */
export function previewNextDueDate(status: string, nextDue: string | null): string {
  const today = pkToday();
  const start = status === "active" && nextDue && nextDue >= today ? nextDue : today;
  return addOneMonth(start);
}

/** Strip characters that would break a PostgREST `or=(...)` filter. */
export function sanitizeSearch(q: string | undefined): string {
  return (q ?? "").replace(/[,()*%\\:"']/g, " ").trim().slice(0, 80);
}

export function addDays(d: string, n: number): string {
  const t = Date.parse(`${d}T00:00:00Z`) + n * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}
