import Link from "next/link";
import { Plus } from "lucide-react";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { listClients } from "@/lib/queries";
import { clientLabel, formatDate } from "@/lib/format";
import { SearchFilter } from "@/components/SearchFilter";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supabase = await getSupabase();
  const { q = "" } = await searchParams;
  const [, clients] = await Promise.all([requireAdmin(), listClients(supabase, { q })]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-slate-500">Everyone who bought a review card from you</p>
        </div>
        <Link href="/admin/clients/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add client
        </Link>
      </div>

      <SearchFilter basePath="/admin/clients" q={q} />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Client</th>
                <th className="th">Owner / contact</th>
                <th className="th">Phone</th>
                <th className="th">Added</th>
                <th className="th text-right">Scans</th>
                <th className="th">Card(s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link href={`/admin/clients/${c.id}`} className="font-medium text-slate-900 hover:text-indigo-600">
                      {clientLabel(c)}
                    </Link>
                  </td>
                  <td className="td">{c.owner_name || "—"}</td>
                  <td className="td">{c.phone || "—"}</td>
                  <td className="td">{formatDate(c.registration_date)}</td>
                  <td className="td text-right tabular-nums">{(c.cards ?? []).reduce((s, k) => s + k.visit_count, 0).toLocaleString()}</td>
                  <td className="td font-mono text-xs text-slate-500">
                    {c.cards?.length ? c.cards.map((k) => k.code).join(", ") : <span className="font-sans text-amber-700">No card yet</span>}
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">
                    {q ? "No clients match your search." : "No clients yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
