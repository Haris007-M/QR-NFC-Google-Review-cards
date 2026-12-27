/**
 * The kinds of business a client can have, and the review sentences that fit each one.
 * To add a business type, add one more entry here: it appears in the client form by itself.
 * Keep an existing key as it is, because it is saved with the client. Labels can be changed freely.
 */
export const BUSINESS_TYPES: Record<string, { label: string; middles: readonly string[] }> = {
  cosmetics: {
    label: "Cosmetics & skincare",
    middles: [
      "Lovely range of makeup and skincare.",
      "The staff helped me choose the right products.",
      "Good quality beauty products at fair prices.",
      "They were patient while I compared different shades.",
      "So many good beauty options in one place.",
      "Helpful advice on what would suit my skin.",
      "A great place for makeup lovers.",
      "The products are nicely displayed and easy to browse.",
    ],
  },
  jackets: {
    label: "Jackets, coats & hoodies",
    middles: [
      "Great collection of jackets, coats and hoodies.",
      "The stitching and material feel really good.",
      "Warm, comfortable and stylish winter wear.",
      "The staff helped me find the right size and fit.",
      "Good quality winter clothing at fair prices.",
      "Nice choice of colours and styles.",
      "A great place to shop for winter.",
      "The fit and finishing are really nice.",
    ],
  },
  clothing: {
    label: "Clothing & fashion",
    middles: [
      "Great collection with plenty of styles to choose from.",
      "The fabric quality is really good.",
      "The staff helped me find the right size.",
      "Stylish clothes at fair prices.",
      "Lovely designs and neat stitching.",
      "Nice choice of colours and sizes.",
      "Easy to find something I liked.",
      "The fit and finishing are really nice.",
    ],
  },
  undergarments: {
    label: "Undergarments & innerwear",
    middles: [
      "Comfortable, good quality innerwear.",
      "The fabric feels soft and well made.",
      "The staff were polite, respectful and helpful with sizes.",
      "Good choice of sizes and styles.",
      "Everyday essentials at fair prices.",
      "A comfortable and respectful place to shop.",
      "Easy to find the right size and fit.",
      "Good quality basics for everyday wear.",
    ],
  },
  hotel: {
    label: "Hotel & guest house",
    middles: [
      "The room was clean and comfortable.",
      "The staff were welcoming and always ready to help.",
      "Check-in was smooth and easy.",
      "A relaxing stay with everything I needed.",
      "Great hospitality throughout my stay.",
      "Comfortable bed and a peaceful night's sleep.",
      "Good value for a comfortable stay.",
      "The place is well kept and nicely looked after.",
    ],
  },
  gym: {
    label: "Gym & fitness",
    middles: [
      "Good equipment and a motivating atmosphere.",
      "The trainers are supportive and know their work.",
      "A clean gym with a good workout space.",
      "Friendly environment, whatever your fitness level.",
      "Everything I need for a proper workout.",
      "The trainers guide you well on form and technique.",
      "Great energy that keeps me coming back.",
      "The machines are well maintained.",
    ],
  },
  restaurant: {
    label: "Restaurant & cafe",
    middles: [
      "The food was fresh and full of flavour.",
      "Tasty food and friendly service.",
      "Good portions at fair prices.",
      "Lovely atmosphere to sit and enjoy a meal.",
      "The menu has plenty of good options.",
      "Our order was served with care.",
      "A great spot for family and friends.",
      "The staff were polite and attentive.",
    ],
  },
  salon: {
    label: "Salon & beauty parlour",
    middles: [
      "Really happy with how everything turned out.",
      "The staff listened to exactly what I wanted.",
      "Skilled team with great attention to detail.",
      "A clean, relaxing place to be pampered.",
      "They took their time and did a neat job.",
      "Professional service and helpful advice.",
      "I left feeling fresh and confident.",
      "Good quality service at fair prices.",
    ],
  },
  clinic: {
    label: "Clinic & healthcare",
    middles: [
      "The staff were caring and respectful.",
      "Everything was explained clearly.",
      "Clean and well organised clinic.",
      "They listened patiently to my concerns.",
      "I felt comfortable throughout my visit.",
      "Professional and polite team.",
      "The reception staff were helpful.",
      "My questions were answered with patience.",
    ],
  },
  electronics: {
    label: "Mobile & electronics",
    middles: [
      "Good choice of mobiles, gadgets and accessories.",
      "The staff explained the options clearly.",
      "Fair prices and honest advice.",
      "They helped me choose what suited my budget.",
      "Knowledgeable staff who know their products.",
      "Easy to compare different models.",
      "A reliable place to buy electronics.",
      "Good quality products and helpful service.",
    ],
  },
};

/** The saved type if it is one we know, otherwise null (general comments are shown). */
export function businessType(key: string | null | undefined) {
  return key && Object.hasOwn(BUSINESS_TYPES, key) ? BUSINESS_TYPES[key] : null;
}
