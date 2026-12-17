import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { cardUrl } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { sanitizeSearch } from "@/lib/format";
import type { CardWithClient } from "@/lib/types";
import { AssignCardButton } from "@/components/AssignCardButton";
import { GenerateCardsForm } from "@/components/GenerateCardsForm";
import { SearchFilter } from "@/components/SearchFilter";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Layers, Link2, QrCode } from "lucide-react";

type SP = { q?: string; status?: string; batch?: string; generated?: string };

export default async function CardsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = sp.status === "unassigned" || sp.status === "assigned" ? sp.status : "all";
  const q = sp.q ?? "";
  const batch = sp.batch ?? "";

  let query = supabase
    .from("cards")
    .select("*, client:clients(id, business_name, status)")
    .order("code", { ascending: true })
    .limit(500);
  if (batch) query = query.eq("batch", batch);
  if (status === "unassigned") query = query.is("client_id", null);
  if (status === "assigned") query = query.not("client_id", "is", null);
  const s = sanitizeSearch(q);
  if (s) query = query.ilike("code", `%${s}%`);

  const [{ data }, { data: meta }] = await Promise.all([query, supabase.from("cards").select("batch, client_id")]);
  const cards = (data ?? []) as unknown as CardWithClient[];

  const all = (meta ?? []) as { batch: string | null; client_id: string | null }[];
  const unassigned = all.filter((c) => !c.client_id).length;
  const batches = [...new Set(all.map((c) => c.batch).filter((b): b is string => !!b))].sort().reverse();

  const extra: Record<string, string> = batch ? { batch } : {};
  const exportQs = new URLSearchParams({ ...(batch ? { batch } : {}), ...(status !== "all" ? { filter: status } : {}) }).toString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Cards</h1>
        <p className="text-sm text-slate-500">Generate QR / NFC links in bulk, print them, and assign each card to a client later.</p>
      </div>

      {sp.generated && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {sp.generated} cards generated. Use <b>Print sheet</b> to print their QR codes, or <b>CSV</b> for your printer.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total cards" value={all.length} icon={QrCode} tone="indigo" />
        <StatCard label="Blank (unassigned)" value={unassigned} icon={Layers} tone="amber" />
        <StatCard label="Assigned to clients" value={all.length - unassigned} icon={Link2} tone="emerald" />
      </div>

      <GenerateCardsForm />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form action="/admin/cards" className="flex items-center gap-2">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            {q && <input type="hidden" name="q" value={q} />}
            <label htmlFor="batch" className="text-sm text-slate-500">Batch</label>
            <select id="batch" name="batch" defaultValue={batch} className="input w-64">
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <button className="btn-secondary">Show</button>
          </form>
          <div className="flex flex-wrap gap-2">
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

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Code</th>
                <th className="th">Link</th>
                <th className="th">Batch</th>
                <th className="th">Assigned to</th>
                <th className="th text-right">Visits</th>
                <th className="th text-right">QR</th>
                <th className="th text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cards.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="td font-mono font-medium text-slate-900">{c.code}</td>
                  <td className="td font-mono text-xs text-slate-500">{cardUrl(c.slug).replace(/^https?:\/\//, "")}</td>
                  <td className="td text-xs">{c.batch ?? "—"}</td>
                  <td className="td">
                    {c.client ? (
                      <span className="flex items-center gap-2">
                        <Link href={`/admin/clients/${c.client.id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                          {c.client.business_name}
                        </Link>
                        <StatusBadge status={c.client.status} />
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Blank</span>
                    )}
                  </td>
                  <td className="td text-right tabular-nums">{c.visit_count.toLocaleString()}</td>
                  <td className="td">
                    <div className="flex justify-end gap-3 text-xs font-medium text-indigo-600">
                      <a href={`/api/qr/${c.id}?format=png&download=1`} className="hover:underline">PNG</a>
                      <a href={`/api/qr/${c.id}?format=svg&download=1`} className="hover:underline">SVG</a>
                    </div>
                  </td>
                  <td className="td text-right">
                    {!c.client_id && <AssignCardButton cardId={c.id} code={c.code} />}
                    {c.assigned_at && c.client_id && <span className="text-xs text-slate-400">since {formatDate(c.assigned_at)}</span>}
                  </td>
                </tr>
              ))}
              {cards.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    No cards yet. Generate some above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {cards.length === 500 && <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">Showing the first 500. Pick a batch to narrow the list.</p>}
      </div>
    </div>
  );
}
