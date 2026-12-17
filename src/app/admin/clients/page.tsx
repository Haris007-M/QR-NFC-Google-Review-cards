import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listClients, parseFilter, statusCounts } from "@/lib/queries";
import { cardUrl } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { SearchFilter } from "@/components/SearchFilter";
import { StatusBadge } from "@/components/StatusBadge";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = parseFilter(sp.status);
  const q = sp.q ?? "";
  const [clients, counts] = await Promise.all([listClients(supabase, { q, status }), statusCounts(supabase)]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
          <p className="text-sm text-slate-500">All businesses with a review card</p>
        </div>
        <Link href="/admin/clients/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add client
        </Link>
      </div>

      <SearchFilter
        basePath="/admin/clients"
        q={q}
        status={status}
        options={[
          { value: "all", label: "All", count: counts.all },
          { value: "active", label: "Active", count: counts.active },
          { value: "pending", label: "Pending", count: counts.pending },
          { value: "deactivated", label: "Deactivated", count: counts.deactivated },
        ]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Business</th>
                <th className="th">Owner</th>
                <th className="th">Phone</th>
                <th className="th">Status</th>
                <th className="th">Next due</th>
                <th className="th text-right">Visits</th>
                <th className="th">Card link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 font-medium text-slate-900 hover:text-indigo-600">
                      {c.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={c.logo_url} alt="" className="h-8 w-8 rounded-lg border border-slate-200 object-contain" />
                      ) : (
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-500">
                          {c.business_name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      {c.business_name}
                    </Link>
                  </td>
                  <td className="td">{c.owner_name}</td>
                  <td className="td">{c.phone}</td>
                  <td className="td"><StatusBadge status={c.status} /></td>
                  <td className="td">{formatDate(c.next_due_date)}</td>
                  <td className="td text-right tabular-nums">{c.visit_count.toLocaleString()}</td>
                  <td className="td font-mono text-xs text-slate-500">{cardUrl(c.slug).replace(/^https?:\/\//, "")}</td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">
                    {q || status !== "all" ? "No clients match your search." : "No clients yet."}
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
