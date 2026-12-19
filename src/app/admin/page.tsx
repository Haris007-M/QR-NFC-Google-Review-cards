import Link from "next/link";
import { ArrowRight, Layers, Plus, QrCode, ScanLine, Users } from "lucide-react";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { cardOverview, countClients, listClients } from "@/lib/queries";
import { clientLabel, formatDate } from "@/lib/format";
import { StatCard } from "@/components/StatCard";

export default async function Dashboard() {
  const supabase = await getSupabase();
  // The admin check and all data queries run at the same time.
  const [, clientCount, cards, recent] = await Promise.all([
    requireAdmin(),
    countClients(supabase),
    cardOverview(supabase),
    listClients(supabase, { limit: 8 }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500">Who bought your cards, and how many are in use</p>
        </div>
        <Link href="/admin/clients/new" className="btn-primary">
          <Plus className="h-4 w-4" /> Add client
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients" value={clientCount} icon={Users} tone="indigo" />
        <StatCard label="Cards made" value={cards.total} icon={QrCode} tone="slate" />
        <StatCard label="Blank cards left" value={cards.unassigned} icon={Layers} tone="amber" hint="Not given to a client yet" />
        <StatCard label="Total scans / taps" value={cards.scans.toLocaleString()} icon={ScanLine} tone="emerald" />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold">Latest clients</h2>
          <Link href="/admin/clients" className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-500">No clients yet.</p>
            <Link href="/admin/clients/new" className="btn-primary mt-4">
              <Plus className="h-4 w-4" /> Add your first client
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/clients/${c.id}`} className="block truncate font-medium hover:text-indigo-600">
                    {clientLabel(c)}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {[c.phone, `added ${formatDate(c.registration_date)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500">{c.cards?.map((k) => k.code).join(", ") || "No card yet"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
