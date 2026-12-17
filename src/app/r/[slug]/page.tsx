import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createAnonClient } from "@/lib/supabase/server";

// Always look up the live status — never cache a redirect.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review card", robots: { index: false, follow: false } };

type CardRow = { business_name: string; logo_url: string | null; is_active: boolean; destination: string | null; is_unassigned: boolean };

export default async function CardRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let card: CardRow | undefined;
  if (/^[a-z0-9-]{4,40}$/i.test(slug)) {
    const supabase = createAnonClient();
    const { data } = await supabase.rpc("resolve_card", { p_slug: slug });
    card = (data as CardRow[] | null)?.[0];
  }

  if (card?.is_active && card.destination) {
    redirect(card.destination);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {card?.logo_url && (
          <img src={card.logo_url} alt="" className="mx-auto mb-4 h-16 w-16 rounded-xl object-contain" />
        )}
        {card?.is_unassigned ? (
          <>
            <h1 className="text-lg font-semibold text-slate-900">Card not activated yet</h1>
            <p className="mt-3 text-sm text-slate-600">This review card has not been set up for a business yet.</p>
          </>
        ) : card ? (
          <>
            <h1 className="text-lg font-semibold text-slate-900">{card.business_name}</h1>
            <p className="mt-3 text-sm text-slate-600">
              This review card is currently inactive. Please ask the business for another way to leave a review.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-semibold text-slate-900">Card not found</h1>
            <p className="mt-3 text-sm text-slate-600">This link is not linked to any business.</p>
          </>
        )}
      </div>
    </main>
  );
}
