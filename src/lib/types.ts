export type ClientStatus = "pending" | "active" | "deactivated";

export interface Client {
  id: string;
  business_name: string;
  owner_name: string;
  phone: string;
  email: string | null;
  logo_url: string | null;
  google_review_url: string;
  notes: string | null;
  status: ClientStatus;
  setup_fee_paid: boolean;
  registration_date: string;
  last_payment_date: string | null;
  next_due_date: string | null;
  visit_count: number;
  last_visit_at: string | null;
  created_at: string;
  updated_at: string;
  cards?: Pick<Card, "id" | "slug" | "code">[];
}

export interface Payment {
  id: string;
  client_id: string | null;
  client_name: string;
  type: "setup" | "monthly";
  amount: number;
  method: string | null;
  reference: string | null;
  period_start: string | null;
  period_end: string | null;
  paid_on: string;
  created_at: string;
}

export interface StatusEvent {
  id: number;
  client_id: string;
  from_status: ClientStatus | null;
  to_status: ClientStatus;
  reason: string;
  created_at: string;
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
  client: { id: string; business_name: string; status: ClientStatus } | null;
};
