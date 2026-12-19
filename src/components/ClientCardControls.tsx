"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Unlink } from "lucide-react";
import { addCardToClientAction, assignCardAction, unassignCardAction } from "@/app/admin/actions";
import type { ActionResult } from "@/lib/types";

function useRun() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(fn: () => Promise<ActionResult>) {
    setPending(true);
    setError(null);
    const r = await fn();
    setPending(false);
    if (r.ok) router.refresh();
    else setError(r.error);
  }
  return { pending, error, run };
}

export function UnassignCardButton({ cardId, code }: { cardId: string; code: string }) {
  const { pending, error, run } = useRun();
  return (
    <>
      <button
        disabled={pending}
        onClick={() => {
          if (confirm(`Detach card ${code} from this client?\n\nThe card becomes blank and can be assigned to someone else. Until then, scanning it shows "not activated".`)) {
            run(() => unassignCardAction(cardId));
          }
        }}
        className="btn-secondary px-3 py-2 text-sm text-red-700 lg:px-2.5 lg:py-1.5 lg:text-xs"
      >
        <Unlink className="h-3.5 w-3.5" /> Unassign
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </>
  );
}

export function AddCardControls({
  clientId,
  freeCards,
}: {
  clientId: string;
  freeCards: { id: string; code: string; batch: string | null }[];
}) {
  const { pending, error, run } = useRun();
  const [pick, setPick] = useState("");

  return (
    <div className="space-y-3 rounded-xl bg-slate-50 p-4">
      {freeCards.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select value={pick} onChange={(e) => setPick(e.target.value)} className="input min-w-0 sm:max-w-xs">
            <option value="">Pick a blank printed card…</option>
            {freeCards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
                {c.batch ? ` — ${c.batch}` : ""}
              </option>
            ))}
          </select>
          <button disabled={!pick || pending} onClick={() => run(() => assignCardAction({ cardId: pick, clientId }))} className="btn-primary">
            Assign card
          </button>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button disabled={pending} onClick={() => run(() => addCardToClientAction(clientId))} className="btn-secondary">
          <Plus className="h-4 w-4" /> New card for this client
        </button>
        <span className="text-xs text-slate-500">Use this when the card is not printed yet.</span>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
