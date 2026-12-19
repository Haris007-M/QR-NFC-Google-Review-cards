import Link from "next/link";
import { Download, Layers, Link2, Printer, QrCode } from "lucide-react";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { sanitizeSearch } from "@/lib/format";
import { cardOverview } from "@/lib/queries";
import type { CardWithClient } from "@/lib/types";
import { CardList } from "@/components/CardList";
import { GenerateCardsForm } from "@/components/GenerateCardsForm";
import { PageHeader } from "@/components/PageHeader";
import { SearchFilter } from "@/components/SearchFilter";
import { StatCard } from "@/components/StatCard";

type SP = { q?: string; status?: string; batch?: string; generated?: string };

export default async function CardsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const supabase = await getSupabase();
  const sp = await searchParams;
  const status = sp.status === "unassigned" || sp.status === "assigned" ? sp.status : "all";
  const q = sp.q ?? "";
  const batch = sp.batch ?? "";

  let query = supabase
    .from("cards")
    .select("id, code, slug, batch, client_id, assigned_at, visit_count, client:clients(id, business_name, owner_name, phone)")
    .order("code", { ascending: true })
    .limit(500);
  if (batch) query = query.eq("batch", batch);
  if (status === "unassigned") query = query.is("client_id", null);
  if (status === "assigned") query = query.not("client_id", "is", null);
  const s = sanitizeSearch(q);
  if (s) query = query.ilike("code", `%${s}%`);

  const [, { data }, overview] = await Promise.all([requireAdmin(), query, cardOverview(supabase)]);
  const cards = (data ?? []) as unknown as CardWithClient[];
  const { total, unassigned, batches } = overview;

  const extra: Record<string, string> = batch ? { batch } : {};
  const exportQs = new URLSearchParams({ ...(batch ? { batch } : {}), ...(status !== "all" ? { filter: status } : {}) }).toString();

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader title="Cards" subtitle="Generate QR / NFC links in bulk, print them, and assign each card to a client later." />

      {sp.generated && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {sp.generated} cards generated. Use <b>Print sheet</b> to print their QR codes, or <b>CSV</b> for your printer.
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <StatCard label="Total" value={total} icon={QrCode} tone="indigo" />
        <StatCard label="Blank" value={unassigned} icon={Layers} tone="amber" />
        <StatCard label="Assigned" value={total - unassigned} icon={Link2} tone="emerald" />
      </div>

      <GenerateCardsForm />

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <form action="/admin/cards" className="flex items-center gap-2">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            {q && <input type="hidden" name="q" value={q} />}
            <label htmlFor="batch" className="sr-only sm:not-sr-only sm:text-sm sm:text-slate-500">Batch</label>
            <select id="batch" name="batch" defaultValue={batch} className="input min-w-0 flex-1 sm:w-64 sm:flex-none">
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <button className="btn-secondary">Show</button>
          </form>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Link href={`/admin/cards/print?${exportQs}`} className="btn-secondary" target="_blank">
              <Printer className="h-4 w-4" /> Print sheet
            </Link>
            <a href={`/api/cards/csv?${exportQs}`} className="btn-secondary">
              <Download className="h-4 w-4" /> CSV
            </a>
          </div>
        </div>

        <SearchFilter
          basePath="/admin/cards"
          q={q}
          status={status}
          extra={extra}
          placeholder="Search card code, e.g. RC-0042"
          options={[
            { value: "all", label: "All" },
            { value: "unassigned", label: "Blank" },
            { value: "assigned", label: "Assigned" },
          ]}
        />
      </div>

      <div className="space-y-2">
        <CardList cards={cards} />
        {cards.length === 500 && <p className="text-xs text-slate-500">Showing the first 500. Pick a batch to narrow the list.</p>}
      </div>
    </div>
  );
}
