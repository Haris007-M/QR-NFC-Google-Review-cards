import QRCode from "qrcode";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

/** `id` is the CARD id. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  // RLS only returns rows to admins, so a non-admin simply gets 404.
  const { data: card } = await supabase.from("cards").select("slug, code").eq("id", id).maybeSingle();
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const url = cardUrl(card.slug);
  const format = request.nextUrl.searchParams.get("format") === "png" ? "png" : "svg";
  const download = request.nextUrl.searchParams.get("download") === "1";
  const name = `${card.code.toLowerCase()}-qr.${format}`;
  const headers: Record<string, string> = { "Cache-Control": "private, no-store" };
  if (download) headers["Content-Disposition"] = `attachment; filename="${name}"`;

  if (format === "png") {
    const png = await QRCode.toBuffer(url, { type: "png", width: 1200, margin: 2, errorCorrectionLevel: "M" });
    return new NextResponse(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
  }

  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return new NextResponse(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
