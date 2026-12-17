import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listClients, parseFilter, statusCounts } from "@/lib/queries";
import { MONTHLY_FEE } from "@/lib/config";
import { formatDate, formatPKR } from "@/lib/format";
import type { Payment } from "@/lib/types";
import { SearchFilter } from "@/components/SearchFilter";
import { DueHint, StatusBadge } from "@/components/StatusBadge";
import { ActivateButton } from "@/components/ActivateButton";
import { DeactivateButton } from "@/components/DeactivateButton";

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const status = parseFilter(sp.status);
  const q = sp.q ?? "";

  const [clients, counts, historyRes] = await Promise.all([
    listClients(supabase, { q, status, orderByDue: true }),
    statusCounts(supabase),
    supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(50),
  ]);
  const history = (historyRes.data ?? []) as Payment[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
        <p className="text-sm text-slate-500">
          Record the {formatPKR(MONTHLY_FEE)} monthly payments you receive (EasyPaisa, JazzCash, cash…). Each action needs three confirmations.
        </p>
      </div>

      <SearchFilter
        basePath="/admin/payments"
        q={q}
        status={status}
        options={[
          { value: "all", label: "All", count: counts.all },
          { value: "pending", label: "Pending", count: counts.pending },
          { value: "due_soon", label: "Due in 7 days", count: counts.due_soon },
          { value: "active", label: "Active", count: counts.active },
          { value: "deactivated", label: "Deactivated", count: counts.deactivated },
        ]}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Client name</th>
                <th className="th">Phone</th>
                <th className="th">Registered</th>
                <th className="th">Last payment</th>
                <th className="th">Next due</th>
                <th className="th">Status</th>
                <th className="th text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="td">
                    <Link href={`/admin/clients/${c.id}`} className="font-medium text-slate-900 hover:text-indigo-600">{c.business_name}</Link>
                    <p className="text-xs text-slate-500">{c.owner_name}</p>
                  </td>
                  <td className="td">{c.phone}</td>
                  <td className="td">{formatDate(c.registration_date)}</td>
                  <td className="td">{formatDate(c.last_payment_date)}</td>
                  <td className="td">
                    <div className="flex flex-col">
                      {formatDate(c.next_due_date)}
                      <DueHint date={c.next_due_date} status={c.status} />
                    </div>
                  </td>
                  <td className="td"><StatusBadge status={c.status} /></td>
                  <td className="td">
                    <div className="flex items-center justify-end gap-2">
                      <ActivateButton client={c} size="sm" />
                      <DeactivateButton client={c} size="sm" />
                    </div>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">No clients match.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <section className="card overflow-hidden">
        <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">Payment history (latest 50)</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Paid on</th>
                <th className="th">Client</th>
                <th className="th">Type</th>
                <th className="th">Amount</th>
                <th className="th">Covers</th>
                <th className="th">Method</th>
                <th className="th">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.map((p) => (
                <tr key={p.id}>
                  <td className="td">{formatDate(p.paid_on)}</td>
                  <td className="td font-medium text-slate-900">
                    {p.client_id ? <Link href={`/admin/clients/${p.client_id}`} className="hover:text-indigo-600">{p.client_name}</Link> : p.client_name}
                  </td>
                  <td className="td">{p.type === "setup" ? "Setup fee" : "Monthly"}</td>
                  <td className="td">{formatPKR(p.amount)}</td>
                  <td className="td">{p.period_start ? `${formatDate(p.period_start)} – ${formatDate(p.period_end)}` : "—"}</td>
                  <td className="td">{p.method ?? "—"}</td>
                  <td className="td">{p.reference ?? "—"}</td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">No payments recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
