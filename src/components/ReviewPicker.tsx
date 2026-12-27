"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Shuffle } from "lucide-react";
import { suggestReviews } from "@/lib/review-suggestions";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: copy through a hidden text box instead.
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(box);
    return ok;
  }
}

/**
 * Shown to the customer after they scan or tap the card. They pick one of a few ready-made comments; it is
 * copied to their clipboard and Google's review page opens, where they paste it, change what they like,
 * choose the stars and post. (Google does not allow anyone to post a review for somebody else.)
 */
export default function ReviewPicker({
  businessName,
  businessType,
  products,
  destination,
  initial,
}: {
  businessName: string | null;
  businessType?: string | null;
  products?: string | null;
  destination: string;
  initial: string[];
}) {
  const [items, setItems] = useState(initial);
  const [picked, setPicked] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function pick(i: number) {
    if (picked !== null) return;
    setPicked(i);
    const ok = await copyText(items[i]);
    setCopied(ok);
    // Brief pause so the loading screen and its hint are seen, then open Google. If copying failed, let them copy by hand first.
    if (ok) timer.current = setTimeout(() => window.location.assign(destination), 900);
  }

  return (
    <main className="min-h-dvh bg-slate-50">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-8 pb-safe">
        <header className="text-center">
          {businessName && <p className="text-sm font-medium text-slate-500">{businessName}</p>}
          <h1 className="mt-1 text-2xl font-bold text-slate-900">How was your visit?</h1>
          <p className="mt-2 text-sm text-slate-600">
            Pick a comment that fits your experience. We copy it for you. Paste it on Google, change anything you like and choose your own star rating.
          </p>
        </header>

        <ul className="mt-6 space-y-3">
          {items.map((text, i) => {
            const active = picked === i;
            return (
              <li key={text}>
                <button
                  type="button"
                  onClick={() => pick(i)}
                  disabled={picked !== null}
                  className={`w-full rounded-2xl border p-4 text-left text-base leading-snug transition ${
                    active
                      ? "border-emerald-500 bg-emerald-50 text-emerald-900"
                      : "border-slate-200 bg-white text-slate-800 shadow-sm active:bg-slate-100 disabled:opacity-50"
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <span className="flex-1">{text}</span>
                    {active && <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {picked !== null && copied === false && (
          <div role="status" className="mt-4 rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
            Copying did not work. Press and hold the comment above to copy it, then{" "}
            <a href={destination} className="font-semibold underline">
              open Google
            </a>
            .
          </div>
        )}

        {/* Stays on screen until the browser has actually moved on to Google's page. */}
        {picked !== null && copied !== false && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white px-8 text-center"
          >
            <Loader2 className="h-10 w-10 animate-spin text-blue-600" aria-hidden />
            <p className="text-lg font-semibold text-slate-900">Opening Google…</p>
            <p className="max-w-xs text-sm text-slate-600">
              Your comment is copied. When the review box appears, press and hold in it, tap Paste, choose your stars and press Post.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3 pb-6">
          <button
            type="button"
            onClick={() => setItems(suggestReviews(businessName, businessType, products))}
            disabled={picked !== null}
            className="btn-secondary w-full disabled:opacity-50"
          >
            <Shuffle className="h-4 w-4" /> Show other ideas
          </button>
          <a href={destination} className="text-sm font-medium text-slate-600 underline underline-offset-2">
            Skip, I will write my own
          </a>
        </div>
      </div>
    </main>
  );
}
