import Link from "next/link";
import { ArrowLeft, Download, ExternalLink, Mail, Pencil, Phone } from "lucide-react";
import { cardUrl } from "@/lib/config";
import { clientLabel, formatDate, initials } from "@/lib/format";
import type { Card, Client } from "@/lib/types";
import { AddCardControls, UnassignCardButton } from "@/components/ClientCardControls";
import { CopyButton } from "@/components/CopyButton";
import { DeleteClientButton } from "@/components/DeleteClientButton";

type Flags = { created?: string; saved?: string; cardfail?: string };

export function ClientDetail({
  c,
  cards,
  freeCards,
  flags,
}: {
  c: Client;
  cards: Card[];
  freeCards: { id: string; code: string; batch: string | null }[];
  flags: Flags;
}) {
  const scans = cards.reduce((s, k) => s + k.visit_count, 0);
  const lastScan = cards.map((k) => k.last_visit_at).filter(Boolean).sort().pop() ?? null;
  const name = clientLabel(c);
  const sub = [c.owner_name && c.owner_name !== name ? c.owner_name : null, c.phone && c.phone !== name ? c.phone : null, c.email]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-5 sm:space-y-6">
      <Link href="/admin/clients" className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm text-slate-500 hover:text-slate-900 sm:min-h-0">
        <ArrowLeft className="h-4 w-4" /> All clients
      </Link>

      {flags.created && <Flash>Client saved.</Flash>}
      {flags.saved && <Flash>Changes saved.</Flash>}
      {flags.cardfail && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">The client was created, but no card could be attached. Assign one below.</div>
      )}
      {cards.length > 0 && !c.google_review_url && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This client has no Google Review link yet, so their card shows “link not set up” when scanned.{" "}
          <Link href={`/admin/clients/${c.id}/edit`} className="font-medium underline">Add the link</Link>
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-base font-semibold text-slate-600 sm:h-14 sm:w-14 sm:text-lg">
            {initials(name)}
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{name}</h1>
            <p className="truncate text-sm text-slate-500">{sub || "No contact details saved"}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <Link href={`/admin/clients/${c.id}/edit`} className="btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          <DeleteClientButton clientId={c.id} label={name} cardCount={cards.length} />
        </div>
      </div>

      {/* One-tap contact on a phone */}
      {(c.phone || c.email) && (
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          {c.phone && (
            <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary">
              <Phone className="h-4 w-4" /> Call
            </a>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} className="btn-secondary">
              <Mail className="h-4 w-4" /> Email
            </a>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
        {/* Details first on phones; QR column first on desktop */}
        <section className="card order-1 p-4 sm:p-6 lg:order-2 lg:col-span-2">
          <h2 className="font-semibold">Details</h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 sm:gap-x-6">
            <Info label="Business" value={c.business_name || "—"} />
            <Info label="Owner / contact" value={c.owner_name || "—"} />
            <Info label="Phone" value={c.phone || "—"} />
            <Info label="Email" value={c.email || "—"} />
            <Info label="Added on" value={formatDate(c.registration_date)} />
            <Info label="Cards" value={cards.length ? cards.map((k) => k.code).join(", ") : "None"} />
            <Info label="Scans / taps" value={scans.toLocaleString()} />
            <Info label="Last scan" value={formatDate(lastScan)} />
            <Info
              label="Google Review link"
              value={
                c.google_review_url ? (
                  <a href={c.google_review_url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-indigo-600 hover:underline">
                    Open ↗
                  </a>
                ) : (
                  "Not set"
                )
              }
            />
          </dl>
          {c.notes && <div className="mt-5 rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">{c.notes}</div>}
        </section>

        <section className="card order-2 space-y-5 p-4 sm:p-6 lg:order-1 lg:col-span-1">
          <div>
            <h2 className="font-semibold">QR code & NFC link{cards.length > 1 ? `s (${cards.length})` : ""}</h2>
            <p className="mt-1 text-xs text-slate-500">The card number is printed under every QR code, so you can always tell which card it is.</p>
          </div>
          {cards.map((k) => {
            const url = cardUrl(k.slug);
            return (
              <div key={k.id} className="space-y-3 border-t border-slate-100 pt-4 first:border-0 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold">{k.code}</span>
                  <UnassignCardButton cardId={k.id} code={k.code} />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/qr/${k.id}?format=svg`}
                  alt={`QR code ${k.code}`}
                  className="mx-auto aspect-[10/11] w-48 rounded-lg border border-slate-200 bg-white sm:w-44"
                />
                <div className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-medium text-slate-500">Card URL (QR + NFC)</p>
                  <p className="mt-1 font-mono text-sm break-all text-slate-900">{url}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <CopyButton value={url} label="Copy link" />
                    <a href={url} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-2 text-sm lg:px-2.5 lg:py-1.5 lg:text-xs">
                      <ExternalLink className="h-4 w-4 lg:h-3.5 lg:w-3.5" /> Test
                    </a>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a href={`/api/cards/${k.id}/art?download=1`} className="btn-primary col-span-2">
                    <Download className="h-4 w-4" /> Print-ready card
                  </a>
                  <a href={`/api/qr/${k.id}?format=png&download=1`} className="btn-secondary">
                    <Download className="h-4 w-4" /> PNG
                  </a>
                  <a href={`/api/qr/${k.id}?format=svg&download=1`} className="btn-secondary">
                    <Download className="h-4 w-4" /> SVG
                  </a>
                </div>
              </div>
            );
          })}
          {cards.length === 0 && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">This client has no card yet.</p>}
          <AddCardControls clientId={c.id} freeCards={freeCards} />
        </section>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-words text-slate-900">{value}</dd>
    </div>
  );
}

function Flash({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{children}</div>;
}
