import { notFound } from "next/navigation";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { getClient } from "@/lib/queries";
import type { Card } from "@/lib/types";
import { ClientDetail } from "@/components/ClientDetail";

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string; cardfail?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const supabase = await getSupabase();

  const [, c, cardsRes, freeRes] = await Promise.all([
    requireAdmin(),
    getClient(supabase, id),
    supabase.from("cards").select("*").eq("client_id", id).order("code"),
    supabase.from("cards").select("id, code, batch").is("client_id", null).order("code").limit(300),
  ]);
  if (!c) notFound();

  return (
    <ClientDetail
      c={c}
      cards={(cardsRes.data ?? []) as Card[]}
      freeCards={(freeRes.data ?? []) as { id: string; code: string; batch: string | null }[]}
      flags={flags}
    />
  );
}
