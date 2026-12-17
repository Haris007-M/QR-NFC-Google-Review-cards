"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban } from "lucide-react";
import { ConfirmFlow, type ConfirmStep } from "./ConfirmFlow";
import { deactivateClientAction } from "@/app/admin/actions";
import type { Client } from "@/lib/types";

type Props = {
  client: Pick<Client, "id" | "business_name" | "phone" | "status">;
  size?: "sm" | "md";
};

export function DeactivateButton({ client, size = "md" }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [ack, setAck] = useState(false);

  if (client.status === "deactivated") return null;

  const steps: ConfirmStep[] = [
    {
      title: `Deactivate ${client.business_name}?`,
      confirmLabel: "Yes, continue",
      tone: "danger",
      body: (
        <p>
          Their NFC card and QR code will stop opening the Google Review page and will show an “inactive” message instead.
          You can activate them again later by recording a payment.
        </p>
      ),
    },
    {
      title: "Check the client",
      confirmLabel: "Continue",
      tone: "danger",
      body: (
        <>
          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            <div className="flex justify-between px-4 py-2.5">
              <dt className="text-slate-500">Business</dt>
              <dd className="font-medium">{client.business_name}</dd>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-medium">{client.phone}</dd>
            </div>
          </dl>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Reason (optional)</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} className="input" placeholder="e.g. Did not pay for December" />
          </div>
        </>
      ),
    },
    {
      title: "Final confirmation",
      confirmLabel: "Deactivate client",
      tone: "danger",
      canContinue: ack,
      body: (
        <label className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 rounded" />
          <span>I understand {client.business_name}&apos;s card will stop working immediately.</span>
        </label>
      ),
    },
  ];

  return (
    <>
      <button
        onClick={() => {
          setReason("");
          setAck(false);
          setOpen(true);
        }}
        className={`btn-secondary text-red-700 ${size === "sm" ? "px-2.5 py-1.5 text-xs" : ""}`}
      >
        <Ban className="h-4 w-4" />
        Deactivate
      </button>
      <ConfirmFlow
        open={open}
        steps={steps}
        onClose={() => setOpen(false)}
        onConfirm={() => deactivateClientAction({ clientId: client.id, reason })}
        onDone={() => router.refresh()}
      />
    </>
  );
}
