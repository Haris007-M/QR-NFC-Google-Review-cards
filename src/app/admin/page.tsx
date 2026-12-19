import Link from "next/link";
import { ArrowRight, ChevronRight, Layers, Plus, QrCode, ScanLine, Users } from "lucide-react";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { cardOverview, countClients, listClients } from "@/lib/queries";
import { clientLabel, formatDate, initials } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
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
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title="Dashboard"
        subtitle="Who bought your cards, and how many are in use"
        action={
          <Link href="/admin/clients/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add client
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Clients" value={clientCount} icon={Users} tone="indigo" />
        <StatCard label="Cards made" value={cards.total} icon={QrCode} tone="slate" />
        <StatCard label="Blank cards left" value={cards.unassigned} icon={Layers} tone="amber" hint="Not given to a client yet" />
        <StatCard label="Scans / taps" value={cards.scans.toLocaleString()} icon={ScanLine} tone="emerald" hint="All cards, all time" />
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 className="font-semibold">Latest clients</h2>
          <Link href="/admin/clients" className="flex min-h-11 items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 sm:min-h-0">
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
            {recent.map((c) => {
              const name = clientLabel(c);
              return (
                <li key={c.id}>
                  <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 active:bg-slate-100 sm:px-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-600">
                      {initials(name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{name}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {[c.phone && c.phone !== name ? c.phone : null, `added ${formatDate(c.registration_date)}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="max-w-[35%] shrink-0 truncate font-mono text-xs text-slate-500">
                      {c.cards?.map((k) => k.code).join(", ") || "No card"}
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300 sm:hidden" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
