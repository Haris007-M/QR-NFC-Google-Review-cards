import QRCode from "qrcode";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { cardUrl } from "@/lib/config";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function PrintCardsPage({ searchParams }: { searchParams: Promise<{ batch?: string; filter?: string }> }) {
  const supabase = await getSupabase();
  const sp = await searchParams;

  let query = supabase.from("cards").select("id, code, slug, batch").order("code").limit(500);
  if (sp.batch) query = query.eq("batch", sp.batch);
  if (sp.filter === "unassigned") query = query.is("client_id", null);
  if (sp.filter === "assigned") query = query.not("client_id", "is", null);
  const [, { data }] = await Promise.all([requireAdmin(), query]);
  const cards = data ?? [];

  const items = await Promise.all(
    cards.map(async (c) => ({
      ...c,
      url: cardUrl(c.slug),
      svg: await QRCode.toString(cardUrl(c.slug), { type: "svg", margin: 1, errorCorrectionLevel: "M" }),
    }))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Print sheet</h1>
          <p className="text-sm text-slate-500">
            {items.length} QR codes{sp.batch ? ` · ${sp.batch}` : ""}. Click print, then choose “Save as PDF” or your printer.
            For card-sized artwork, download the SVG files from the Cards page instead.
          </p>
        </div>
        <PrintButton />
      </div>

      <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5 print:grid-cols-4 print:gap-3">
        {items.map((c) => (
          <div key={c.id} className="break-inside-avoid rounded-lg border border-slate-300 bg-white p-2 text-center">
            <div className="mx-auto w-full [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="mt-1 font-mono text-sm font-bold">{c.code}</p>
            <p className="truncate font-mono text-[9px] text-slate-500">{c.url.replace(/^https?:\/\//, "")}</p>
          </div>
        ))}
        {items.length === 0 && <p className="col-span-full py-12 text-center text-slate-500">No cards to print.</p>}
      </div>
    </div>
  );
}
