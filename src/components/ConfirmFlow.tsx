"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import type { ActionResult } from "@/lib/types";
import { Sheet } from "./Sheet";

export type ConfirmStep = {
  title: string;
  body: React.ReactNode;
  confirmLabel: string;
  tone?: "primary" | "success" | "danger";
  /** Set false to keep the confirm button disabled (e.g. until a checkbox is ticked). */
  canContinue?: boolean;
};

const TONE = { primary: "btn-primary", success: "btn-success", danger: "btn-danger" } as const;
// Each step's confirm button only becomes clickable after this delay, so a fast
// double/triple click can never race through all the steps.
const ARM_DELAY_MS = 800;

export function ConfirmFlow({
  open,
  steps,
  onClose,
  onConfirm,
  onDone,
}: {
  open: boolean;
  steps: ConfirmStep[];
  onClose: () => void;
  onConfirm: () => Promise<ActionResult>;
  onDone?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [armed, setArmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setIndex(0);
      setError(null);
      setPending(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setArmed(false);
    const t = setTimeout(() => setArmed(true), ARM_DELAY_MS);
    return () => clearTimeout(t);
  }, [open, index]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pending, onClose]);

  if (!open) return null;

  const step = steps[index];
  const isLast = index === steps.length - 1;
  const disabled = !armed || pending || step.canContinue === false;

  async function next() {
    if (disabled) return;
    if (!isLast) {
      setIndex((i) => i + 1);
      return;
    }
    setPending(true);
    setError(null);
    const result = await onConfirm();
    setPending(false);
    if (result.ok) {
      onClose();
      onDone?.();
    } else {
      setError(result.error);
    }
  }

  return (
    <Sheet onBackdropClick={pending ? undefined : onClose}>
      <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
        <div>
          {steps.length > 1 && (
            <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
              Confirmation {index + 1} of {steps.length}
            </p>
          )}
          <h2 className="mt-1 text-base font-semibold text-slate-900">{step.title}</h2>
        </div>
        <button
          onClick={onClose}
          disabled={pending}
          className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {steps.length > 1 && (
          <div className="flex gap-1 px-5 pt-4">
            {steps.map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-indigo-500" : "bg-slate-200"}`} />
            ))}
          </div>
        )}

        <div className="space-y-4 px-5 py-4 text-sm text-slate-700">{step.body}</div>

        {error && (
          <div className="mx-5 mb-4 flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
        <button onClick={onClose} disabled={pending} className="btn-secondary" autoFocus>
          Cancel
        </button>
        <button onClick={next} disabled={disabled} className={TONE[step.tone ?? "primary"]}>
          {pending ? "Saving…" : step.confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}
