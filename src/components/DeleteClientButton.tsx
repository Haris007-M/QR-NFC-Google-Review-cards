"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmFlow, type ConfirmStep } from "./ConfirmFlow";
import { deleteClientAction } from "@/app/admin/actions";

export function DeleteClientButton({ clientId, label, cardCount }: { clientId: string; label: string; cardCount: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [alsoCards, setAlsoCards] = useState(false);

  const steps: ConfirmStep[] = [
    {
      title: `Delete ${label}?`,
      confirmLabel: "Delete permanently",
      tone: "danger",
      body: (
        <>
          <p>This permanently removes the client record.</p>
          {cardCount > 0 && (
            <>
              <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
                <input type="checkbox" checked={alsoCards} onChange={(e) => setAlsoCards(e.target.checked)} className="mt-0.5 h-4 w-4 rounded" />
                <span>
                  Also delete their {cardCount === 1 ? "card" : `${cardCount} cards`}
                  <span className="block text-xs text-slate-500">
                    {alsoCards
                      ? "The card numbers are removed for good. If they were already printed, scanning them shows “Card not found”."
                      : "Left unticked, the cards are kept as blank cards you can give to someone else."}
                  </span>
                </span>
              </label>
            </>
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <button
        onClick={() => {
          setAlsoCards(false);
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
        onConfirm={() => deleteClientAction(clientId, alsoCards)}
        onDone={() => router.push("/admin/clients")}
      />
    </>
  );
}
