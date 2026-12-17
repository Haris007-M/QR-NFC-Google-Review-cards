"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { PAYMENT_METHODS } from "@/lib/config";
import type { ActionResult } from "@/lib/types";

export type FormState = { error?: string } | null;

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

type SupabaseClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function parseClientFields(formData: FormData) {
  const fields = {
    business_name: text(formData, "business_name"),
    owner_name: text(formData, "owner_name"),
    phone: text(formData, "phone"),
    email: text(formData, "email") || null,
    google_review_url: text(formData, "google_review_url"),
    notes: text(formData, "notes") || null,
  };

  if (!fields.business_name) return { error: "Business name is required." };
  if (!fields.owner_name) return { error: "Owner name is required." };
  if (!fields.phone) return { error: "Phone number is required." };
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "Email address looks invalid." };

  try {
    const u = new URL(fields.google_review_url);
    if (u.protocol !== "https:") throw new Error();
  } catch {
    return { error: "Google Review URL must be a full link starting with https://" };
  }

  return { fields };
}

async function uploadLogo(supabase: SupabaseClient, formData: FormData): Promise<{ url?: string; error?: string }> {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return {};
  const ext = LOGO_TYPES[file.type];
  if (!ext) return { error: "Logo must be a PNG, JPG or WebP image." };
  if (file.size > MAX_LOGO_BYTES) return { error: "Logo must be 2 MB or smaller." };

  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("logos").upload(path, file, { contentType: file.type });
  if (error) return { error: `Logo upload failed: ${error.message}` };
  return { url: supabase.storage.from("logos").getPublicUrl(path).data.publicUrl };
}

function friendly(message: string): string {
  return message.replace(/^.*?ERROR:\s*/i, "");
}

export async function createClientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const parsed = parseClientFields(formData);
  if ("error" in parsed) return { error: parsed.error };

  const logo = await uploadLogo(supabase, formData);
  if (logo.error) return { error: logo.error };

  const { data, error } = await supabase
    .from("clients")
    .insert({ ...parsed.fields, logo_url: logo.url ?? null })
    .select("id")
    .single();
  if (error) return { error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  redirect(`/admin/clients/${data.id}?created=1`);
}

export async function updateClientAction(clientId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const parsed = parseClientFields(formData);
  if ("error" in parsed) return { error: parsed.error };

  const logo = await uploadLogo(supabase, formData);
  if (logo.error) return { error: logo.error };

  const update: Record<string, unknown> = { ...parsed.fields };
  if (logo.url) update.logo_url = logo.url;
  else if (formData.get("remove_logo") === "on") update.logo_url = null;

  const { error } = await supabase.from("clients").update(update).eq("id", clientId);
  if (error) return { error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  redirect(`/admin/clients/${clientId}?saved=1`);
}

export async function confirmPaymentAction(input: {
  clientId: string;
  method: string;
  reference: string;
  includeSetupFee: boolean;
}): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  if (!(PAYMENT_METHODS as readonly string[]).includes(input.method)) {
    return { ok: false, error: "Choose how the payment was received." };
  }

  const { error } = await supabase.rpc("confirm_payment", {
    p_client_id: input.clientId,
    p_method: input.method,
    p_reference: input.reference.slice(0, 120),
    p_include_setup_fee: input.includeSetupFee,
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deactivateClientAction(input: { clientId: string; reason: string }): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("deactivate_client", {
    p_client_id: input.clientId,
    p_reason: input.reason.slice(0, 200),
  });
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteClientAction(clientId: string): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const { error, count } = await supabase.from("clients").delete({ count: "exact" }).eq("id", clientId);
  if (error) return { ok: false, error: friendly(error.message) };
  if (!count) return { ok: false, error: "Client not found." };

  revalidatePath("/admin", "layout");
  return { ok: true };
}
