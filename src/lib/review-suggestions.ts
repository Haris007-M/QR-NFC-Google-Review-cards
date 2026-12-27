import { businessType } from "@/lib/business-types";

/**
 * Starting-point review comments for the card page. Each one is put together from an opening, a middle
 * and a closing sentence, so hundreds of different combinations exist and customers do not all end up
 * posting the same text. They are deliberately general (nothing that claims a specific fact), and the
 * customer is told to change anything that does not match their own visit.
 *
 * The middle sentence fits the client's business type (see business-types.ts) and, when filled in, their
 * own products. The general MIDDLES below are used for clients without a business type.
 */
const OPENERS = [
  "Had a great experience at {name}.",
  "Really happy with my visit to {name}.",
  "{name} exceeded my expectations.",
  "Wonderful experience at {name}.",
  "Very satisfied with {name}.",
];

const OPENERS_NO_NAME = [
  "Had a great experience here.",
  "Really happy with my visit.",
  "This place exceeded my expectations.",
  "Wonderful experience from start to finish.",
  "Very satisfied with everything.",
];

const MIDDLES = [
  "The team was friendly and professional.",
  "Great service from start to finish.",
  "Everything was handled quickly and with care.",
  "Excellent quality and attention to detail.",
  "Staff were welcoming and really helpful.",
  "Clean, comfortable and well organised.",
  "Fair prices and great value.",
];

/** Worded so that both "family rooms" and "personal training" read correctly. */
const PRODUCT_MIDDLES = [
  "A great place to go for {product}.",
  "If you are looking for {product}, this is the place.",
  "I would come here again for {product}.",
  "They know what they are doing when it comes to {product}.",
];

const CLOSERS = [
  "Highly recommend!",
  "Will definitely be back.",
  "Would happily recommend to friends and family.",
  "Thank you!",
  "Keep up the great work!",
];

function shuffled<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "lipstick, foundation" → ["lipstick", "foundation"] */
function productList(products: string | null | undefined): string[] {
  return [...new Set((products ?? "").split(/[,،;\n]/).map((p) => p.trim()).filter(Boolean))];
}

/** `count` different comments. Openings and middles never repeat within one set. */
export function suggestReviews(
  businessName: string | null | undefined,
  type?: string | null,
  products?: string | null,
  count = 4
): string[] {
  const name = businessName?.trim();
  const openers = shuffled(name ? OPENERS.map((o) => o.replace("{name}", name)) : OPENERS_NO_NAME);
  // Up to half of the comments mention one of the client's own products; the rest fit the business type.
  const templates = shuffled(PRODUCT_MIDDLES);
  const own = shuffled(productList(products))
    .slice(0, Math.floor(count / 2))
    .map((p, i) => templates[i % templates.length].replace("{product}", () => p));
  const general = shuffled(businessType(type)?.middles ?? MIDDLES);
  const middles = shuffled([...own, ...general.slice(0, Math.max(count - own.length, 0))]);
  const closers = shuffled(CLOSERS);
  const n = Math.min(count, openers.length, middles.length);
  return Array.from({ length: n }, (_, i) => `${openers[i]} ${middles[i]} ${closers[i % closers.length]}`);
}
