"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, X } from "lucide-react";
import { assignCardAction, searchClientsAction } from "@/app/admin/actions";
import { Sheet } from "./Sheet";

type Hit = { id: string; label: string; detail: string };

/** Pick a client for a blank card. Clients are searched on demand so the page stays light. */
export function AssignCardButton({ cardId, code, className = "" }: { cardId: string; code: string; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [chosen, setChosen] = useState<Hit | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await searchClientsAction(q);
      if (!cancelled) setHits(r);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, open]);

  function close() {
    setOpen(false);
    setQ("");
    setChosen(null);
    setError(null);
  }

  async function assign() {
    if (!chosen) return;
    setPending(true);
    setError(null);
    const r = await assignCardAction({ cardId, clientId: chosen.id });
    setPending(false);
    if (r.ok) {
      close();
      router.refresh();
    } else setError(r.error);
  }

  // Auto-focusing the search box on a phone pops the keyboard over the list, so only do it on larger screens.
  const focusSearch = () => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches;

  return (
    <>
      <button onClick={() => setOpen(true)} className={`btn-secondary px-3 py-2 text-sm xl:min-h-0 xl:px-2.5 xl:py-1.5 xl:text-xs ${className}`}>
        <Link2 className="h-4 w-4 xl:h-3.5 xl:w-3.5" /> Assign
      </button>
      {open && (
        <Sheet onBackdropClick={close}>
          <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3">
            <h2 className="font-semibold">Assign card {code}</h2>
            <button onClick={close} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-4">
            <input
              type="search"
              autoFocus={focusSearch()}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search business, owner or phone…"
              className="input"
            />
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
              {hits.map((h) => (
                <li key={h.id}>
                  <button
                    onClick={() => setChosen(h)}
                    className={`flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-50 ${chosen?.id === h.id ? "bg-indigo-50" : ""}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900">{h.label}</span>
                      {h.detail && <span className="block truncate text-xs text-slate-500">{h.detail}</span>}
                    </span>
                    {chosen?.id === h.id && <span className="shrink-0 text-xs font-semibold text-indigo-600">Selected</span>}
                  </button>
                </li>
              ))}
              {hits.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No clients found. Add the client first.</li>}
            </ul>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </div>
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
            <button onClick={close} className="btn-secondary">Cancel</button>
            <button onClick={assign} disabled={!chosen || pending} className="btn-primary min-w-0">
              <span className="truncate">{pending ? "Assigning…" : chosen ? `Assign to ${chosen.label}` : "Choose a client"}</span>
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
