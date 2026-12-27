import type { Metadata } from "next";
import { createAnonClient } from "@/lib/supabase/server";
import { suggestReviews } from "@/lib/review-suggestions";
import ReviewPicker from "@/components/ReviewPicker";

// Always look up the live link — never cache it.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review card", robots: { index: false, follow: false } };

type CardRow = {
  business_name: string | null;
  destination: string | null;
  is_unassigned: boolean;
  // Missing until 0005_business_type.sql has been run; general comments are shown then.
  business_type?: string | null;
  products?: string | null;
};

export default async function CardRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let card: CardRow | undefined;
  if (/^[a-z0-9-]{4,40}$/i.test(slug)) {
    const supabase = createAnonClient();
    const { data } = await supabase.rpc("resolve_card", { p_slug: slug });
    card = (data as CardRow[] | null)?.[0];
  }

  if (card?.destination) {
    return (
      <ReviewPicker
        businessName={card.business_name}
        destination={card.destination}
        businessType={card.business_type}
        products={card.products}
        initial={suggestReviews(card.business_name, card.business_type, card.products)}
      />
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {card?.is_unassigned ? (
          <>
            <h1 className="text-lg font-semibold text-slate-900">Card not activated yet</h1>
            <p className="mt-3 text-sm text-slate-600">This review card has not been set up for a business yet.</p>
          </>
        ) : card ? (
          <>
            {card.business_name && <h1 className="text-lg font-semibold text-slate-900">{card.business_name}</h1>}
            <p className="mt-3 text-sm text-slate-600">This review link is not set up yet. Please try again later.</p>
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
