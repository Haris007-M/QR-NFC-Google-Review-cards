"use client";

import { useEffect } from "react";

/**
 * Dialog shell. On phones it is a bottom sheet (thumb reach, full width, scrolls if tall);
 * from `sm` up it is a centred dialog. The page behind it stops scrolling while it is open.
 * Put a header, a `.sheet-body`-style scrolling middle and a footer inside.
 */
export function Sheet({ children, onBackdropClick }: { children: React.ReactNode; onBackdropClick?: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onBackdropClick?.();
      }}
    >
      <div className="pb-safe flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" aria-hidden />
        {children}
      </div>
    </div>
  );
}
