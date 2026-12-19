"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteCardAction } from "@/app/admin/actions";

/** Deletes a blank card. The number is never reused. */
export function DeleteCardButton({ cardId, code }: { cardId: string; code: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (
      !confirm(
        `Delete card ${code}?\n\nThe number ${code} is removed for good and never reused. If this card was already printed, scanning it will show "Card not found".`
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    const r = await deleteCardAction(cardId);
    setPending(false);
    if (r.ok) router.refresh();
    else setError(r.error);
  }

  return (
    <>
      <button onClick={remove} disabled={pending} className="btn-secondary px-2.5 py-1.5 text-xs text-red-700" aria-label={`Delete card ${code}`}>
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </>
  );
}
