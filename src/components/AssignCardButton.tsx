"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, X } from "lucide-react";
import { assignCardAction, searchClientsAction } from "@/app/admin/actions";

type Hit = { id: string; business_name: string; owner_name: string; status: string };

/** Pick a client for a blank card. Clients are searched on demand so the page stays light. */
export function AssignCardButton({ cardId, code }: { cardId: string; code: string }) {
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

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-secondary px-2.5 py-1.5 text-xs">
        <Link2 className="h-3.5 w-3.5" /> Assign
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold">Assign card {code} to a client</h2>
              <button onClick={close} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 px-5 py-4">
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search business, owner or phone…" className="input" />
              <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {hits.map((h) => (
                  <li key={h.id}>
                    <button
                      onClick={() => setChosen(h)}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-slate-50 ${chosen?.id === h.id ? "bg-indigo-50" : ""}`}
                    >
                      <span>
                        <span className="block font-medium text-slate-900">{h.business_name}</span>
                        <span className="text-xs text-slate-500">{h.owner_name}</span>
                      </span>
                      <span className="text-xs text-slate-400 capitalize">{h.status}</span>
                    </button>
                  </li>
                ))}
                {hits.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No clients found. Add the client first.</li>}
              </ul>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
              <button onClick={close} className="btn-secondary">Cancel</button>
              <button onClick={assign} disabled={!chosen || pending} className="btn-primary">
                {pending ? "Assigning…" : chosen ? `Assign to ${chosen.business_name}` : "Choose a client"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
