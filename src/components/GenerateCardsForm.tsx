"use client";

import { useActionState, useState } from "react";
import { Layers } from "lucide-react";
import { generateCardsAction } from "@/app/admin/actions";

const PRESETS = [10, 25, 50, 100, 200];

export function GenerateCardsForm() {
  const [state, action, pending] = useActionState(generateCardsAction, null);
  const [count, setCount] = useState("50");

  return (
    <form action={action} className="card space-y-4 p-4 sm:p-5">
      <div>
        <h2 className="font-semibold">Generate blank cards</h2>
        <p className="text-sm text-slate-500">
          Creates QR links that belong to no client yet. Print them in bulk, then assign each card to a client later.
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:flex sm:flex-wrap">
        {PRESETS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setCount(String(n))}
            className={`min-h-11 touch-manipulation rounded-lg border px-3.5 py-1.5 text-sm font-medium transition lg:min-h-0 ${
              count === String(n) ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="count" className="mb-1 block text-xs font-medium text-slate-600">Number of cards (1–500)</label>
          <input
            id="count"
            name="count"
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            required
            value={count}
            onChange={(e) => setCount(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="batch" className="mb-1 block text-xs font-medium text-slate-600">Batch name (optional)</label>
          <input id="batch" name="batch" maxLength={60} placeholder="e.g. January print run" className="input" />
        </div>
        <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
          <Layers className="h-4 w-4" />
          {pending ? "Generating…" : `Generate ${count || ""} cards`}
        </button>
      </div>

      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
