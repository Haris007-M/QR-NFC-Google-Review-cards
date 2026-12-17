import Link from "next/link";
import { ArrowRight, Ban, CircleDollarSign, Clock, Plus, UserCheck, Users, Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listClients, statusCounts } from "@/lib/queries";
import { MONTHLY_FEE } from "@/lib/config";
import { formatDate, formatPKR, pkToday } from "@/lib/format";
import type { Payment } from "@/lib/types";
import { StatCard } from "@/components/StatCard";
import { DueHint, StatusBadge } from "@/components/StatusBadge";
import { ActivateButton } from "@/components/ActivateButton";

export default async function Dashboard() {
  const { supabase } = await requireAdmin();
  const monthStart = `${pkToday().slice(0, 7)}-01`;

  const [counts, dueSoon, pending, recentRes, monthRes] = await Promise.all([
    statusCounts(supabase),
    listClients(supabase, { status: "due_soon", orderByDue: true }),
    listClients(supabase, { status: "pending" }),
    supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(8),
    supabase.from("payments").select("amount").gte("paid_on", monthStart),
  ]);
  const recent = (recentRes.data ?? []) as Payment[];
  const collectedThisMonth = ((monthRes.data ?? []) as { amount: number }[]).reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500">Overview of clients and subscriptions</p>
        </div>
        <Link href="/admin/clients/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add client
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total clients" value={counts.all} icon={Users} tone="indigo" />
        <StatCard label="Active clients" value={counts.active} icon={UserCheck} tone="emerald" />
        <StatCard label="Pending payments" value={counts.pending} icon={Clock} tone="amber" />
        <StatCard label="Deactivated" value={counts.deactivated} icon={Ban} tone="red" />
        <StatCard
          label="Monthly recurring revenue"
          value={formatPKR(counts.active * MONTHLY_FEE)}
          icon={CircleDollarSign}
          tone="emerald"
          hint={`${counts.active} active × ${formatPKR(MONTHLY_FEE)}`}
        />
        <StatCard label="Collected this month" value={formatPKR(collectedThisMonth)} icon={Wallet} tone="slate" hint="Incl. setup fees" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Due in the next 7 days" href="/admin/payments?status=due_soon" empty={dueSoon.length === 0} emptyText="No payments due this week.">
          <ul className="divide-y divide-slate-100">
            {dueSoon.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/clients/${c.id}`} className="block truncate font-medium hover:text-indigo-600">{c.business_name}</Link>
                  <p className="text-xs text-slate-500">
                    {c.phone} · due {formatDate(c.next_due_date)} <DueHint date={c.next_due_date} status={c.status} />
                  </p>
                </div>
                <ActivateButton client={c} size="sm" />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Waiting for first payment" href="/admin/payments?status=pending" empty={pending.length === 0} emptyText="No pending clients.">
          <ul className="divide-y divide-slate-100">
            {pending.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/clients/${c.id}`} className="block truncate font-medium hover:text-indigo-600">{c.business_name}</Link>
                  <p className="text-xs text-slate-500">{c.phone} · registered {formatDate(c.registration_date)}</p>
                </div>
                <ActivateButton client={c} size="sm" />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Recent payments" href="/admin/payments" empty={recent.length === 0} emptyText="No payments recorded yet.">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead>
              <tr>
                <th className="th">Client</th>
                <th className="th">Type</th>
                <th className="th">Amount</th>
                <th className="th">Method</th>
                <th className="th">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((p) => (
                <tr key={p.id}>
                  <td className="td font-medium text-slate-900">
                    {p.client_id ? <Link href={`/admin/clients/${p.client_id}`} className="hover:text-indigo-600">{p.client_name}</Link> : p.client_name}
                  </td>
                  <td className="td capitalize">{p.type === "setup" ? "Setup fee" : "Monthly"}</td>
                  <td className="td">{formatPKR(p.amount)}</td>
                  <td className="td">{p.method ?? "—"}</td>
                  <td className="td">{formatDate(p.paid_on)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {counts.all === 0 && (
        <div className="card p-8 text-center">
          <p className="text-slate-600">No clients yet.</p>
          <Link href="/admin/clients/new" className="btn-primary mt-4">
            <Plus className="h-4 w-4" /> Add your first client
          </Link>
        </div>
      )}
      <StatusLegend />
    </div>
  );
}

function Panel({
  title,
  href,
  empty,
  emptyText,
  children,
}: {
  title: string;
  href: string;
  empty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        <Link href={href} className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {empty ? <p className="px-5 py-8 text-center text-sm text-slate-500">{emptyText}</p> : children}
    </section>
  );
}

function StatusLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
      <span className="flex items-center gap-2"><StatusBadge status="pending" /> payment not confirmed yet</span>
      <span className="flex items-center gap-2"><StatusBadge status="active" /> paid — card redirects to Google</span>
      <span className="flex items-center gap-2"><StatusBadge status="deactivated" /> unpaid / expired — card shows inactive page</span>
    </div>
  );
}
