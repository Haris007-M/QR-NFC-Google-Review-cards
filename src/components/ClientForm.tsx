"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/admin/actions";
import { BUSINESS_TYPES } from "@/lib/business-types";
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
      <p className="text-sm text-slate-500">Everything here is optional — fill in only what you know.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Business name" name="business_name" autoComplete="off" enterKeyHint="next" defaultValue={client?.business_name ?? ""} />
        <Field label="Owner / contact name" name="owner_name" autoComplete="off" enterKeyHint="next" defaultValue={client?.owner_name ?? ""} />
        <Field
          label="Phone number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          enterKeyHint="next"
          defaultValue={client?.phone ?? ""}
          placeholder="03xx xxxxxxx"
        />
        <Field label="Email" name="email" type="email" inputMode="email" autoComplete="off" enterKeyHint="next" defaultValue={client?.email ?? ""} />
      </div>

      <Field
        label="Google Review link"
        name="google_review_url"
        type="url"
        inputMode="url"
        autoComplete="off"
        defaultValue={client?.google_review_url ?? ""}
        placeholder="https://g.page/r/XXXXXXXX/review"
        hint="The card sends people here. You can add or change it any time — printed cards keep working."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="business_type" className="mb-1 block text-sm font-medium text-slate-700">Business type</label>
          <select id="business_type" name="business_type" className="input" defaultValue={client?.business_type ?? ""}>
            <option value="">Other / general</option>
            {Object.entries(BUSINESS_TYPES).map(([key, t]) => (
              <option key={key} value={key}>{t.label}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">The review comments on the card will match this business.</p>
        </div>
        <Field
          label="Products / services"
          name="products"
          autoComplete="off"
          maxLength={300}
          defaultValue={client?.products ?? ""}
          placeholder="lipstick, foundation, face wash"
          hint="Separate with commas. Some comments will mention these."
        />
      </div>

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
        <label htmlFor="notes" className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
        <textarea id="notes" name="notes" rows={3} defaultValue={client?.notes ?? ""} className="input" placeholder="Anything to remember (address, card delivered on…)" />
      </div>

      {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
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
