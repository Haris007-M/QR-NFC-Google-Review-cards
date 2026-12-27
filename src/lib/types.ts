/** A person or business that bought cards. Every detail is optional. */
export interface Client {
  id: string;
  business_name: string | null;
  owner_name: string | null;
  phone: string | null;
  email: string | null;
  google_review_url: string | null;
  /** Key from business-types.ts. Decides which review comments the card shows. */
  business_type?: string | null;
  /** Comma-separated, e.g. "lipstick, foundation". */
  products?: string | null;
  notes: string | null;
  registration_date: string;
  created_at: string;
  cards?: Pick<Card, "id" | "slug" | "code" | "visit_count">[];
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export interface Card {
  id: string;
  code: string;
  slug: string;
  batch: string | null;
  client_id: string | null;
  assigned_at: string | null;
  visit_count: number;
  last_visit_at: string | null;
  created_at: string;
}

export type CardWithClient = Card & {
  client: { id: string; business_name: string | null; owner_name: string | null; phone: string | null } | null;
};
