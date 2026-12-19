import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cardUrl } from "@/lib/config";
import { clientLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

function csv(v: string | number | null | undefined): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const batch = request.nextUrl.searchParams.get("batch");
  const filter = request.nextUrl.searchParams.get("filter");

  let q = supabase.from("cards").select("code, slug, batch, client_id, client:clients(business_name, owner_name, phone)").order("code");
  if (batch) q = q.eq("batch", batch);
  if (filter === "unassigned") q = q.is("client_id", null);
  if (filter === "assigned") q = q.not("client_id", "is", null);

  const { data, error } = await q.limit(2000);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "No cards" }, { status: 404 });

  const lines = ["code,url,batch,assigned_to"];
  for (const r of data as unknown as {
    code: string;
    slug: string;
    batch: string | null;
    client: { business_name: string | null; owner_name: string | null; phone: string | null } | null;
  }[]) {
    lines.push([r.code, cardUrl(r.slug), r.batch, r.client ? clientLabel(r.client) : ""].map(csv).join(","));
  }

  return new NextResponse(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cards.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
