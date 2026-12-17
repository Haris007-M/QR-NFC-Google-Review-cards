"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Wallet } from "lucide-react";
import { ConfirmFlow, type ConfirmStep } from "./ConfirmFlow";
import { confirmPaymentAction } from "@/app/admin/actions";
import { MONTHLY_FEE, PAYMENT_METHODS, SETUP_FEE } from "@/lib/config";
import { formatDate, formatPKR, previewNextDueDate } from "@/lib/format";
import type { Client } from "@/lib/types";

type Props = {
  client: Pick<Client, "id" | "business_name" | "owner_name" | "phone" | "status" | "setup_fee_paid" | "next_due_date">;
  size?: "sm" | "md";
};

export function ActivateButton({ client, size = "md" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [includeSetup, setIncludeSetup] = useState(!client.setup_fee_paid);
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState(false);

  const isRenewal = client.status === "active";
  const total = MONTHLY_FEE + (includeSetup && !client.setup_fee_paid ? SETUP_FEE : 0);
  const newDue = previewNextDueDate(client.status, client.next_due_date);

  function start() {
    setMethod("");
    setReference("");
    setIncludeSetup(!client.setup_fee_paid);
    setAck(false);
    setOpen(true);
  }

  const steps: ConfirmStep[] = [
    {
      title: isRenewal ? `Record a payment for ${client.business_name}?` : `Activate ${client.business_name}?`,
      confirmLabel: "Yes, continue",
      body: (
        <>
          <p>{isRenewal ? "This adds one more month to the subscription." : "This will mark the client as paid and turn their card on."}</p>
          <ul className="list-disc space-y-1 pl-5 text-slate-600">
            <li>A {formatPKR(MONTHLY_FEE)} payment is saved to the payment history.</li>
            <li>Status becomes <b>Active</b> and the card redirects to their Google Review page.</li>
            <li>Next payment due on <b>{formatDate(newDue)}</b>.</li>
          </ul>
        </>
      ),
    },
    {
      title: "Check the client and amount",
      confirmLabel: "Continue",
      canContinue: method !== "",
      body: (
        <>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <Row label="Business" value={client.business_name} />
            <Row label="Owner" value={client.owner_name} />
            <Row label="Phone" value={client.phone} />
            <Row label="Monthly subscription" value={formatPKR(MONTHLY_FEE)} />
            {!client.setup_fee_paid && (
              <div className="flex items-center justify-between px-4 py-2.5">
                <label className="flex items-center gap-2 text-slate-600">
                  <input type="checkbox" checked={includeSetup} onChange={(e) => setIncludeSetup(e.target.checked)} className="h-4 w-4 rounded" />
                  Setup / registration fee
                </label>
                <span className={includeSetup ? "font-medium" : "text-slate-400 line-through"}>{formatPKR(SETUP_FEE)}</span>
              </div>
            )}
            <div className="flex justify-between bg-slate-50 px-4 py-2.5 font-semibold">
              <span>Total received</span>
              <span>{formatPKR(total)}</span>
            </div>
          </dl>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Received via *</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="input">
                <option value="">Choose…</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Transaction ID / note</label>
              <input value={reference} onChange={(e) => setReference(e.target.value)} className="input" placeholder="Optional" />
            </div>
          </div>
        </>
      ),
    },
    {
      title: "Have you actually received this payment?",
      confirmLabel: `Yes, I received ${formatPKR(total)}`,
      tone: "success",
      canContinue: ack,
      body: (
        <>
          <div className="rounded-xl bg-emerald-50 p-4 text-center">
            <p className="text-2xl font-bold text-emerald-700">{formatPKR(total)}</p>
            <p className="mt-1 text-emerald-800">
              from {client.business_name} via {method || "—"}
            </p>
          </div>
          <p>Only confirm if the money is already in your {method || "account"}. This cannot be undone from the dashboard.</p>
          <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 rounded" />
            <span>I confirm I have personally received {formatPKR(total)} from {client.business_name}.</span>
          </label>
        </>
      ),
    },
  ];

  return (
    <>
      <button onClick={start} className={`btn-success ${size === "sm" ? "px-2.5 py-1.5 text-xs" : ""}`}>
        {isRenewal ? <Wallet className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        {isRenewal ? "Record payment" : "Activate"}
      </button>
      {done && <span className="ml-2 text-xs font-medium text-emerald-700">Payment recorded</span>}
      <ConfirmFlow
        open={open}
        steps={steps}
        onClose={() => setOpen(false)}
        onConfirm={() => confirmPaymentAction({ clientId: client.id, method, reference, includeSetupFee: includeSetup })}
        onDone={() => {
          setDone(true);
          setTimeout(() => setDone(false), 4000);
          router.refresh();
        }}
      />
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value}</dd>
    </div>
  );
}
