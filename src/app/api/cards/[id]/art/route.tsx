import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/config";
import { cardArtResponse } from "@/lib/card-art";

export const dynamic = "force-dynamic";

/** `id` is the CARD id. Returns the ready-to-print card (template + this card's QR and number) as a PNG. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // RLS only returns rows to admins, so a non-admin simply gets 404.
  const { data: card } = await supabase.from("cards").select("slug, code").eq("id", id).maybeSingle();
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const headers: Record<string, string> = { "Cache-Control": "private, no-store" };
  if (request.nextUrl.searchParams.get("download") === "1") {
    headers["Content-Disposition"] = `attachment; filename="${card.code.toLowerCase()}-card.png"`;
  }

  return cardArtResponse(cardUrl(card.slug), card.code, request.nextUrl.origin, headers);
}
