"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/admin/actions";
import type { Client } from "@/lib/types";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  client?: Client;
  submitLabel: string;
  cancelHref: string;
  freeCards?: { id: string; code: string; batch: string | null }[];
};

export function ClientForm({ action, client, submitLabel, cancelHref, freeCards }: Props) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name *" name="business_name" defaultValue={client?.business_name} required />
        <Field label="Owner name *" name="owner_name" defaultValue={client?.owner_name} required />
        <Field label="Phone number *" name="phone" type="tel" defaultValue={client?.phone} placeholder="03xx xxxxxxx" required />
        <Field label="Email" name="email" type="email" defaultValue={client?.email ?? ""} />
      </div>

      <Field
        label="Google Review URL *"
        name="google_review_url"
        type="url"
        defaultValue={client?.google_review_url}
        placeholder="https://g.page/r/XXXXXXXX/review"
        hint="You can change this any time — the printed card keeps working because it points to your own link."
        required
      />

      {freeCards && (
        <div>
          <label htmlFor="card_id" className="mb-1 block text-sm font-medium text-slate-700">Card</label>
          <select id="card_id" name="card_id" className="input" defaultValue="">
            <option value="">Create a new card automatically</option>
            {freeCards.map((c) => (
              <option key={c.id} value={c.id}>
                Use blank card {c.code}
                {c.batch ? ` — ${c.batch}` : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">Choose a blank card you already printed, or let a new card be made if nothing is printed yet.</p>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Business logo</label>
        <div className="flex items-center gap-4">
          {client?.logo_url && (
            <img src={client.logo_url} alt="" className="h-14 w-14 rounded-xl border border-slate-200 object-contain" />
          )}
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/webp"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200"
          />
        </div>
        <p className="mt-1 text-xs text-slate-500">PNG, JPG or WebP, max 2 MB.</p>
        {client?.logo_url && (
          <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" name="remove_logo" className="h-4 w-4 rounded" /> Remove current logo
          </label>
        )}
      </div>

      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
        <textarea id="notes" name="notes" rows={3} defaultValue={client?.notes ?? ""} className="input" placeholder="Private notes (address, card delivered on…)" />
      </div>

      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link href={cancelHref} className="btn-secondary">Cancel</Link>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  hint,
  ...props
}: { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input id={name} name={name} className="input" {...props} />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
