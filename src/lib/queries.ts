import type { requireAdmin } from "@/lib/auth";
import { addDays, pkToday, sanitizeSearch } from "@/lib/format";
import type { Client, ClientStatus } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

export type ListFilter = "all" | ClientStatus | "due_soon";

export function parseFilter(v: string | undefined): ListFilter {
  return v === "active" || v === "pending" || v === "deactivated" || v === "due_soon" ? v : "all";
}

export async function listClients(supabase: Supabase, opts: { q?: string; status: ListFilter; orderByDue?: boolean }) {
  let query = supabase.from("clients").select("*, cards(id, slug, code)");

  if (opts.status === "due_soon") {
    query = query.eq("status", "active").lte("next_due_date", addDays(pkToday(), 7));
  } else if (opts.status !== "all") {
    query = query.eq("status", opts.status);
  }

  const s = sanitizeSearch(opts.q);
  if (s) {
    query = query.or(`business_name.ilike.%${s}%,owner_name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%`);
  }

  query = opts.orderByDue
    ? query.order("next_due_date", { ascending: true, nullsFirst: true }).order("business_name")
    : query.order("created_at", { ascending: false });

  const { data, error } = await query.limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Client[];
}

export async function statusCounts(supabase: Supabase) {
  const { data, error } = await supabase.from("clients").select("status, next_due_date");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Pick<Client, "status" | "next_due_date">[];
  const soon = addDays(pkToday(), 7);
  return {
    all: rows.length,
    active: rows.filter((r) => r.status === "active").length,
    pending: rows.filter((r) => r.status === "pending").length,
    deactivated: rows.filter((r) => r.status === "deactivated").length,
    due_soon: rows.filter((r) => r.status === "active" && r.next_due_date && r.next_due_date <= soon).length,
  };
}
