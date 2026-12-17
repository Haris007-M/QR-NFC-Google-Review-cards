import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Pencil } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { cardUrl } from "@/lib/config";
import { formatDate, formatDateTime, formatPKR } from "@/lib/format";
import type { Client, Payment, StatusEvent } from "@/lib/types";
import { ActivateButton } from "@/components/ActivateButton";
import { CopyButton } from "@/components/CopyButton";
import { DeactivateButton } from "@/components/DeactivateButton";
import { DeleteClientButton } from "@/components/DeleteClientButton";
import { DueHint, StatusBadge } from "@/components/StatusBadge";

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const { supabase } = await requireAdmin();

  const [clientRes, paymentsRes, eventsRes] = await Promise.all([
    supabase.from("clients").select("*").eq("id", id).maybeSingle(),
    supabase.from("payments").select("*").eq("client_id", id).order("created_at", { ascending: false }),
    supabase.from("client_status_events").select("*").eq("client_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  if (!clientRes.data) notFound();
  const c = clientRes.data as Client;
  const payments = (paymentsRes.data ?? []) as Payment[];
  const events = (eventsRes.data ?? []) as StatusEvent[];
  const url = cardUrl(c.slug);
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      <Link href="/admin/clients" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> All clients
      </Link>

      {flags.created && <Flash>Client created. Record their payment to activate the card.</Flash>}
      {flags.saved && <Flash>Changes saved.</Flash>}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {c.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo_url} alt="" className="h-14 w-14 rounded-xl border border-slate-200 bg-white object-contain" />
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-200 text-lg font-semibold text-slate-600">
              {c.business_name.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{c.business_name}</h1>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-sm text-slate-500">
              {c.owner_name} · {c.phone}
              {c.email && <> · {c.email}</>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActivateButton client={c} />
          <DeactivateButton client={c} />
          <Link href={`/admin/clients/${c.id}/edit`} className="btn-secondary">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          <DeleteClientButton clientId={c.id} businessName={c.business_name} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-6 lg:col-span-1">
          <h2 className="font-semibold">QR code & NFC link</h2>
          <p className="mt-1 text-xs text-slate-500">Print this QR code and write the same link to the NFC chip.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/qr/${c.id}?format=svg`} alt="QR code" className="mx-auto my-5 aspect-square w-48 rounded-lg border border-slate-200 bg-white p-2" />
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Card URL (QR + NFC)</p>
            <p className="mt-1 font-mono text-sm break-all text-slate-900">{url}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyButton value={url} label="Copy link" />
              <a href={url} target="_blank" rel="noreferrer" className="btn-secondary px-2.5 py-1.5 text-xs">
                <ExternalLink className="h-3.5 w-3.5" /> Test
              </a>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a href={`/api/qr/${c.id}?format=png&download=1`} className="btn-primary">
              <Download className="h-4 w-4" /> PNG
            </a>
            <a href={`/api/qr/${c.id}?format=svg&download=1`} className="btn-secondary">
              <Download className="h-4 w-4" /> SVG
            </a>
          </div>
        </section>

        <section className="card p-6 lg:col-span-2">
          <h2 className="font-semibold">Subscription</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-3">
            <Info label="Status" value={<StatusBadge status={c.status} />} />
            <Info label="Registration date" value={formatDate(c.registration_date)} />
            <Info label="Setup fee" value={c.setup_fee_paid ? "Paid" : "Not paid"} />
            <Info label="Last payment" value={formatDate(c.last_payment_date)} />
            <Info
              label="Next payment due"
              value={
                <span className="flex flex-col">
                  {formatDate(c.next_due_date)}
                  <DueHint date={c.next_due_date} status={c.status} />
                </span>
              }
            />
            <Info label="Total paid" value={formatPKR(totalPaid)} />
            <Info label="Card visits (QR + NFC)" value={c.visit_count.toLocaleString()} />
            <Info label="Last visit" value={formatDateTime(c.last_visit_at)} />
            <Info
              label="Google Review link"
              value={
                <a href={c.google_review_url} target="_blank" rel="noreferrer" className="block truncate text-indigo-600 hover:underline">
                  Open ↗
                </a>
              }
            />
          </dl>
          {c.notes && (
            <div className="mt-5 rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">{c.notes}</div>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-2">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">Payment history</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Paid on</th>
                  <th className="th">Type</th>
                  <th className="th">Amount</th>
                  <th className="th">Covers</th>
                  <th className="th">Method</th>
                  <th className="th">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="td">{formatDate(p.paid_on)}</td>
                    <td className="td">{p.type === "setup" ? "Setup fee" : "Monthly"}</td>
                    <td className="td font-medium">{formatPKR(p.amount)}</td>
                    <td className="td">{p.period_start ? `${formatDate(p.period_start)} – ${formatDate(p.period_end)}` : "—"}</td>
                    <td className="td">{p.method ?? "—"}</td>
                    <td className="td">{p.reference ?? "—"}</td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500">No payments recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-4 font-semibold">Status history</h2>
          <ul className="divide-y divide-slate-100">
            {events.map((e) => (
              <li key={e.id} className="px-5 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <StatusBadge status={e.to_status} />
                  <span className="text-xs text-slate-400">{formatDateTime(e.created_at)}</span>
                </div>
                <p className="mt-1 text-slate-600">{e.reason}</p>
              </li>
            ))}
            {events.length === 0 && <li className="px-5 py-8 text-center text-sm text-slate-500">No status changes yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function Flash({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{children}</div>;
}
