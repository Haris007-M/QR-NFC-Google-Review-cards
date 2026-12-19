import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { clientLabel, formatDate, initials } from "@/lib/format";
import type { Client } from "@/lib/types";

// Wide screens: a table-like grid. Phones / tablets: one tappable card per client.
const GRID = "xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_9rem_7rem_4rem_minmax(0,1.2fr)] xl:items-center xl:gap-x-4";

export function ClientList({ clients, emptyText }: { clients: Client[]; emptyText: string }) {
  return (
    <div className="card overflow-hidden">
      <div className={`${GRID} hidden border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase`}>
        <span>Client</span>
        <span>Owner / contact</span>
        <span>Phone</span>
        <span>Added</span>
        <span>Scans</span>
        <span>Card(s)</span>
      </div>

      {clients.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {clients.map((c) => {
            const name = clientLabel(c);
            const cards = c.cards ?? [];
            const scans = cards.reduce((s, k) => s + k.visit_count, 0);
            const sub = [c.owner_name && c.owner_name !== name ? c.owner_name : null, c.phone && c.phone !== name ? c.phone : null]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={c.id}>
                <Link href={`/admin/clients/${c.id}`} className={`${GRID} block px-4 py-3.5 transition hover:bg-slate-50 active:bg-slate-100 xl:py-3`}>
                  {/* Phone / tablet card */}
                  <div className="flex items-center gap-3 xl:hidden">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-600">
                      {initials(name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">{name}</p>
                      <p className="truncate text-sm text-slate-500">{sub || "No contact details"}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {cards.length ? (
                          cards.slice(0, 3).map((k) => (
                            <span key={k.id} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                              {k.code}
                            </span>
                          ))
                        ) : (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700">No card yet</span>
                        )}
                        {cards.length > 3 && <span className="text-xs text-slate-400">+{cards.length - 3}</span>}
                        <span className="text-xs text-slate-400">{scans.toLocaleString()} scans</span>
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" aria-hidden />
                  </div>

                  {/* Desktop columns */}
                  <span className="hidden truncate font-medium text-slate-900 xl:block">{name}</span>
                  <span className="hidden truncate text-sm text-slate-700 xl:block">{c.owner_name || "—"}</span>
                  <span className="hidden truncate text-sm text-slate-700 xl:block">{c.phone || "—"}</span>
                  <span className="hidden text-sm text-slate-700 xl:block">{formatDate(c.registration_date)}</span>
                  <span className="hidden text-sm text-slate-700 tabular-nums xl:block">{scans.toLocaleString()}</span>
                  <span className="hidden truncate font-mono text-xs text-slate-500 xl:block">
                    {cards.length ? cards.map((k) => k.code).join(", ") : <span className="font-sans text-amber-700">No card yet</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
