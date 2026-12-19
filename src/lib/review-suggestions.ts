/**
 * Starting-point review comments for the card page. Each one is put together from an opening, a middle
 * and a closing sentence, so hundreds of different combinations exist and customers do not all end up
 * posting the same text. They are deliberately general (nothing that claims a specific fact), and the
 * customer is told to change anything that does not match their own visit.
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

/** `count` different comments. Openings and middles never repeat within one set. */
export function suggestReviews(businessName: string | null | undefined, count = 4): string[] {
  const name = businessName?.trim();
  const openers = shuffled(name ? OPENERS.map((o) => o.replace("{name}", name)) : OPENERS_NO_NAME);
  const middles = shuffled(MIDDLES);
  const closers = shuffled(CLOSERS);
  const n = Math.min(count, openers.length, middles.length);
  return Array.from({ length: n }, (_, i) => `${openers[i]} ${middles[i]} ${closers[i % closers.length]}`);
}
