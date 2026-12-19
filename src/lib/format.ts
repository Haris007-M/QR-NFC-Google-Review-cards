const PK_TZ = "Asia/Karachi";

/** Format a YYYY-MM-DD date (or ISO timestamp) as "17 Dec 2026". */
export function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  const date = new Date(d.length <= 10 ? `${d}T00:00:00Z` : d);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: d.length <= 10 ? "UTC" : PK_TZ,
  });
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

/** Strip characters that would break a PostgREST `or=(...)` filter. */
export function sanitizeSearch(q: string | undefined): string {
  return (q ?? "").replace(/[,()*%\\:"']/g, " ").trim().slice(0, 80);
}

export function initials(label: string): string {
  return label.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 2).toUpperCase() || "?";
}

/** The best available name for a client, since every detail is optional. */
export function clientLabel(c: { business_name?: string | null; owner_name?: string | null; phone?: string | null }): string {
  return c.business_name?.trim() || c.owner_name?.trim() || c.phone?.trim() || "Unnamed client";
}
