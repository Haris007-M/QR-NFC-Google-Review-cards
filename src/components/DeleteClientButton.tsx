"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmFlow, type ConfirmStep } from "./ConfirmFlow";
import { deleteClientAction } from "@/app/admin/actions";

export function DeleteClientButton({ clientId, businessName }: { clientId: string; businessName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const steps: ConfirmStep[] = [
    {
      title: `Delete ${businessName}?`,
      confirmLabel: "Yes, continue",
      tone: "danger",
      body: <p>This permanently removes the client. Their card link will show “Card not found”. Usually you want <b>Deactivate</b> instead.</p>,
    },
    {
      title: "Payment history is kept",
      confirmLabel: "Continue",
      tone: "danger",
      body: <p>Past payments stay in the payment history under the name “{businessName}”, but the client, QR code and visit count are gone for good. A printed card cannot be re-linked.</p>,
    },
    {
      title: "Type the business name to confirm",
      confirmLabel: "Delete permanently",
      tone: "danger",
      canContinue: typed.trim() === businessName.trim(),
      body: (
        <>
          <p className="text-slate-600">
            Type <b>{businessName}</b> below.
          </p>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} className="input" autoComplete="off" />
        </>
      ),
    },
  ];

  return (
    <>
      <button
        onClick={() => {
          setTyped("");
          setOpen(true);
        }}
        className="btn-secondary text-red-700"
      >
        <Trash2 className="h-4 w-4" />
        Delete
      </button>
      <ConfirmFlow
        open={open}
        steps={steps}
        onClose={() => setOpen(false)}
        onConfirm={() => deleteClientAction(clientId)}
        onDone={() => router.push("/admin/clients")}
      />
    </>
  );
}
