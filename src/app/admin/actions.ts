"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { businessType } from "@/lib/business-types";
import { clientLabel, sanitizeSearch } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

export type FormState = { error?: string } | null;

function text(formData: FormData, key: string): string | null {
  return String(formData.get(key) ?? "").trim() || null;
}

/** Every detail is optional; only what is filled in gets checked. */
function parseClientFields(formData: FormData) {
  const fields = {
    business_name: text(formData, "business_name"),
    owner_name: text(formData, "owner_name"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
    google_review_url: text(formData, "google_review_url"),
    notes: text(formData, "notes"),
    business_type: text(formData, "business_type"),
    products: text(formData, "products"),
  };

  if (fields.business_type && !businessType(fields.business_type)) return { error: "Choose a business type from the list." };
  if (fields.products && fields.products.length > 300) return { error: "Products / services is too long (300 characters at most)." };

  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "Email address looks invalid." };

  if (fields.google_review_url) {
    try {
      if (new URL(fields.google_review_url).protocol !== "https:") throw new Error();
    } catch {
      return { error: "Google Review link must be a full link starting with https://" };
    }
  }

  return { fields };
}

function friendly(message: string): string {
  if (/'(business_type|products)' column/.test(message)) {
    return "Not saved. Run supabase/migrations/0005_business_type.sql once in Supabase → SQL Editor, then try again.";
  }
  return message.replace(/^.*?ERROR:\s*/i, "");
}

export async function createClientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const parsed = parseClientFields(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { data, error } = await supabase.from("clients").insert(parsed.fields).select("id").single();
  if (error) return { error: friendly(error.message) };

  // Link a card: the one chosen in the form, or a brand-new one.
  const cardId = text(formData, "card_id");
  const { error: cardError } = cardId
    ? await supabase.rpc("assign_card", { p_card_id: cardId, p_client_id: data.id })
    : await supabase.rpc("create_card_for_client", { p_client_id: data.id });

  revalidatePath("/admin", "layout");
  redirect(`/admin/clients/${data.id}?created=1${cardError ? "&cardfail=1" : ""}`);
}

export async function updateClientAction(clientId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const parsed = parseClientFields(formData);
  if ("error" in parsed) return { error: parsed.error };

  const { error } = await supabase.from("clients").update(parsed.fields).eq("id", clientId);
  if (error) return { error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  redirect(`/admin/clients/${clientId}?saved=1`);
}

/** Deletes the client. Their cards are kept as blank cards, unless `deleteCards` is set. */
export async function deleteClientAction(clientId: string, deleteCards: boolean): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("delete_client", { p_client_id: clientId, p_delete_cards: deleteCards });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Deletes one blank card. Cards that belong to a client must be unassigned first. */
export async function deleteCardAction(cardId: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("delete_card", { p_card_id: cardId });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function generateCardsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const count = Number(formData.get("count"));
  if (!Number.isInteger(count) || count < 1 || count > 500) return { error: "Enter a number of cards between 1 and 500." };
  const batch = (text(formData, "batch") ?? "").slice(0, 60);

  const { error } = await supabase.rpc("generate_cards", { p_count: count, p_batch: batch });
  if (error) return { error: friendly(error.message) };

  // Find the batch name the database used so we can show just those cards.
  const { data } = await supabase.from("cards").select("batch").order("created_at", { ascending: false }).limit(1);
  const name = data?.[0]?.batch ?? batch;

  revalidatePath("/admin", "layout");
  redirect(`/admin/cards?batch=${encodeURIComponent(name ?? "")}&generated=${count}`);
}

export async function assignCardAction(input: { cardId: string; clientId: string }): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("assign_card", { p_card_id: input.cardId, p_client_id: input.clientId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function unassignCardAction(cardId: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("unassign_card", { p_card_id: cardId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function addCardToClientAction(clientId: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("create_card_for_client", { p_client_id: clientId });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function searchClientsAction(q: string): Promise<{ id: string; label: string; detail: string }[]> {
  const { supabase } = await requireAdmin();
  const s = sanitizeSearch(q);
  let query = supabase.from("clients").select("id, business_name, owner_name, phone").order("created_at", { ascending: false }).limit(10);
  if (s) query = query.or(`business_name.ilike.%${s}%,owner_name.ilike.%${s}%,phone.ilike.%${s}%`);
  const { data } = await query;
  return (data ?? []).map((c) => ({
    id: c.id,
    label: clientLabel(c),
    detail: [c.owner_name && c.owner_name !== clientLabel(c) ? c.owner_name : null, c.phone && c.phone !== clientLabel(c) ? c.phone : null]
      .filter(Boolean)
      .join(" · "),
  }));
}
