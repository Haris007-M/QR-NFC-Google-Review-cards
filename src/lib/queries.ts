import type { requireAdmin } from "@/lib/auth";
import { sanitizeSearch } from "@/lib/format";
import type { Client } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

const CLIENT_COLUMNS = "id, business_name, owner_name, phone, email, google_review_url, notes, registration_date, created_at";

export async function listClients(supabase: Supabase, opts: { q?: string; limit?: number }) {
  let query = supabase.from("clients").select(`${CLIENT_COLUMNS}, cards(id, slug, code, visit_count)`);

  const s = sanitizeSearch(opts.q);
  if (s) {
    query = query.or(`business_name.ilike.%${s}%,owner_name.ilike.%${s}%,phone.ilike.%${s}%,email.ilike.%${s}%`);
  }

  const { data, error } = await query.order("created_at", { ascending: false }).limit(opts.limit ?? 500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Client[];
}

export async function getClient(supabase: Supabase, id: string) {
  const { data } = await supabase.from("clients").select(CLIENT_COLUMNS).eq("id", id).maybeSingle();
  return (data as Client | null) ?? null;
}

export async function countClients(supabase: Supabase) {
  const { count, error } = await supabase.from("clients").select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export type CardOverview = { total: number; unassigned: number; scans: number; batches: string[] };

/** Totals for the Cards page and dashboard — one small query, however many cards exist. */
export async function cardOverview(supabase: Supabase): Promise<CardOverview> {
  const { data, error } = await supabase.rpc("card_overview");
  if (error) {
    throw new Error(
      `${error.message}. Run supabase/migrations/0003_simple_clients.sql once in Supabase → SQL Editor (after 0001 and 0002), then refresh.`
    );
  }
  const o = (data ?? {}) as Partial<CardOverview>;
  return { total: o.total ?? 0, unassigned: o.unassigned ?? 0, scans: Number(o.scans ?? 0), batches: o.batches ?? [] };
}
