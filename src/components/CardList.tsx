import Link from "next/link";
import { Download } from "lucide-react";
import { cardUrl } from "@/lib/config";
import { clientLabel, formatDate } from "@/lib/format";
import type { CardWithClient } from "@/lib/types";
import { AssignCardButton } from "@/components/AssignCardButton";
import { DeleteCardButton } from "@/components/DeleteCardButton";

// Wide screens: a table-like grid. Phones / tablets: one card per QR code with big buttons.
// The DOM order is the desktop column order; `order-*` rearranges it for phones.
const GRID = "xl:grid-cols-[6rem_7rem_minmax(0,1fr)_minmax(0,1.2fr)_4rem_5rem_13rem]";

export function CardList({ cards }: { cards: CardWithClient[] }) {
  return (
    <div className="card overflow-hidden">
      <div
        className={`hidden gap-x-4 border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase xl:grid ${GRID}`}
      >
        <span>Code</span>
        <span>Link</span>
        <span>Batch</span>
        <span>Assigned to</span>
        <span>Scans</span>
        <span>QR</span>
        <span className="text-right">Action</span>
      </div>

      {cards.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-slate-500">No cards yet. Generate some above.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {cards.map((c) => (
            <li key={c.id} className={`grid grid-cols-2 gap-x-3 gap-y-2.5 px-4 py-4 hover:bg-slate-50 xl:items-center xl:gap-x-4 xl:py-3 ${GRID}`}>
              <span className="order-1 font-mono text-base font-semibold text-slate-900 xl:order-none">{c.code}</span>

              <span className="order-3 col-span-2 truncate font-mono text-xs text-slate-500 xl:order-none xl:col-span-1" title={cardUrl(c.slug)}>
                /r/{c.slug}
              </span>

              <span className="order-4 truncate text-xs text-slate-500 xl:order-none xl:text-sm xl:text-slate-700">
                <span className="xl:hidden">Batch: </span>
                {c.batch ?? "—"}
              </span>

              <span className="order-2 justify-self-end truncate xl:order-none xl:justify-self-start">
                {c.client ? (
                  <Link href={`/admin/clients/${c.client.id}`} className="font-medium text-indigo-700 hover:underline xl:text-slate-900 xl:hover:text-indigo-600">
                    {clientLabel(c.client)}
                  </Link>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Blank</span>
                )}
              </span>

              <span className="order-5 justify-self-end text-sm text-slate-500 tabular-nums xl:order-none xl:justify-self-start xl:text-slate-700">
                {c.visit_count.toLocaleString()}
                <span className="xl:hidden"> scans</span>
              </span>

              {/* QR downloads: buttons on phones, quiet links on desktop */}
              <div className="order-6 col-span-2 grid grid-cols-2 gap-2 xl:order-none xl:col-span-1 xl:flex xl:gap-3">
                <a href={`/api/cards/${c.id}/art?download=1`} className="btn-primary col-span-2 xl:hidden">
                  <Download className="h-4 w-4" /> Print-ready card
                </a>
                <a href={`/api/cards/${c.id}/art?download=1`} className="hidden text-xs font-semibold text-indigo-600 hover:underline xl:inline">
                  Card
                </a>
                <a href={`/api/qr/${c.id}?format=png&download=1`} className="btn-secondary xl:hidden">
                  <Download className="h-4 w-4" /> PNG
                </a>
                <a href={`/api/qr/${c.id}?format=svg&download=1`} className="btn-secondary xl:hidden">
                  <Download className="h-4 w-4" /> SVG
                </a>
                <a href={`/api/qr/${c.id}?format=png&download=1`} className="hidden text-xs font-medium text-indigo-600 hover:underline xl:inline">
                  PNG
                </a>
                <a href={`/api/qr/${c.id}?format=svg&download=1`} className="hidden text-xs font-medium text-indigo-600 hover:underline xl:inline">
                  SVG
                </a>
              </div>

              <div className="order-7 col-span-2 flex items-center gap-2 empty:hidden xl:order-none xl:col-span-1 xl:justify-end">
                {!c.client_id ? (
                  <>
                    <AssignCardButton cardId={c.id} code={c.code} className="flex-1 xl:flex-none" />
                    <DeleteCardButton cardId={c.id} code={c.code} className="flex-1 xl:flex-none" />
                  </>
                ) : (
                  c.assigned_at && <span className="text-xs text-slate-400">since {formatDate(c.assigned_at)}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
