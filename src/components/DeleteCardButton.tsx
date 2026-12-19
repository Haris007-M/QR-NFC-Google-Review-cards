"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteCardAction } from "@/app/admin/actions";

/** Deletes a blank card. The number is never reused. */
export function DeleteCardButton({ cardId, code, className = "" }: { cardId: string; code: string; className?: string }) {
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
      <button
        onClick={remove}
        disabled={pending}
        className={`btn-secondary px-3 py-2 text-sm text-red-700 xl:min-h-0 xl:px-2.5 xl:py-1.5 xl:text-xs ${className}`}
        aria-label={`Delete card ${code}`}
      >
        <Trash2 className="h-4 w-4 xl:h-3.5 xl:w-3.5" /> Delete
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </>
  );
}
