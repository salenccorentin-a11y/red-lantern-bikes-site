// The price table and the short questions about renting in Ho Chi Minh City
// (home, bikes and contact pages). English and French only for now: Korean and
// Vietnamese need a native reader first, and those pages simply leave them out.
//
// Every fact here is also in the FAQ (src/content/faq.ts): change both.
// "{name}" marks a value filled in from the database (see fill()).

import type { Locale } from "@/i18n/config";

export type RentingText = {
  prices: {
    title: string;
    allTitle: string;
    note: string;
    jump: string;
  };
  title: string;
  questions: { id: string; question: string; answer: string }[];
  moreAnswers: string;
  /** Contact page, under the address. Distances by road, Google Maps, 25 December 2026. */
  gettingHere: string;
  delivery: string;
};

const en: RentingText = {
  prices: {
    title: "Motorbike rental prices in Ho Chi Minh City",
    allTitle: "All prices in one table",
    note: "Prices are per day, for a rental of that length. Rent for 30 days and all 30 cost the 30-day price.",
    jump: "See all prices in one table",
  },
  title: "Renting a motorbike in Ho Chi Minh City",
  questions: [
    {
      id: "cost",
      question: "How much does it cost to rent a motorbike in Ho Chi Minh City?",
      answer:
        "With us, from {low} ({lowUsd}) a day for the {lowBike} to {high} ({highUsd}) a day for the {highBike}. The price per day goes down from 7, 21, 30 and 45 days.",
    },
    {
      id: "scooters",
      question: "Do you have scooters?",
      answer:
        "Yes. The Honda Vision, Yamaha NVX125 and Yamaha NVX155 are automatic scooters. The Honda Wave Alpha has gears but no clutch.",
    },
    {
      id: "deposit",
      question: "What deposit do you ask for?",
      answer:
        "Once we confirm your booking, a booking deposit of {deposit} per bike, or the whole price if it's less. It's part of the price and it's non-refundable. At pick-up, you leave your passport, or US$300 in cash for a scooter and US$500 for a motorcycle. You get that back when and where you return the bike.",
    },
    {
      id: "pay",
      question: "How do I pay?",
      answer:
        "There's nothing to pay on the website. We arrange the booking deposit with you directly, and you can pay the rest in cash at pick-up. We don't take cards yet.",
    },
    {
      id: "delivery",
      question: "Can you bring the bike to my hotel?",
      answer:
        "Yes, for free, in District 1 or close to it. Mention it in the note when you book, or message us.",
    },
    {
      id: "one-way",
      question: "Can I leave the bike in another city?",
      answer:
        "Yes, in Da Nang if you rent for 7 days or more, or in Hanoi for 12 days or more. The one-way fee is {feeLow} to {feeHigh} depending on the bike, paid once. For Da Lat, Hue or Nha Trang, message us and we can arrange something.",
    },
    {
      id: "where",
      question: "Where is the shop?",
      answer:
        "At {address}, about 2 km from Bui Vien Street and 3 km from Ben Thanh Market. {hours}.",
    },
  ],
  moreAnswers: "Read all our questions and answers",
  gettingHere: "About 2 km from Bui Vien Street and 3 km from Ben Thanh Market.",
  delivery:
    "Staying in District 1 or close to it? We can bring the bike to your hotel for free. Mention it in the note when you book.",
};

const fr: RentingText = {
  prices: {
    title: "Prix de location d'une moto à Hô Chi Minh-Ville",
    allTitle: "Tous les prix dans un tableau",
    note: "Les prix sont par jour, pour une location de cette durée. Si vous louez 30 jours, les 30 sont au prix « 30 jours ».",
    jump: "Voir tous les prix dans un tableau",
  },
  title: "Louer une moto à Hô Chi Minh-Ville",
  questions: [
    {
      id: "cost",
      question: "Combien coûte la location d'une moto à Hô Chi Minh-Ville ?",
      answer:
        "Chez nous, de {low} ({lowUsd}) par jour pour la {lowBike} à {high} ({highUsd}) par jour pour la {highBike}. Le prix par jour baisse à partir de 7, 21, 30 et 45 jours.",
    },
    {
      id: "scooters",
      question: "Avez-vous des scooters ?",
      answer:
        "Oui. Les Honda Vision, Yamaha NVX125 et Yamaha NVX155 sont des scooters automatiques. La Honda Wave Alpha a des vitesses, mais pas d'embrayage.",
    },
    {
      id: "deposit",
      question: "Que faut-il laisser comme acompte et comme caution ?",
      answer:
        "Une fois la réservation confirmée, un acompte de {deposit} par moto, ou le prix total s'il est inférieur. Il fait partie du prix et n'est pas remboursable. Au départ, vous laissez votre passeport, ou une caution en espèces de 300 $ US pour un scooter et 500 $ US pour une moto. Elle vous est rendue au retour de la moto, là où vous la rendez.",
    },
    {
      id: "pay",
      question: "Comment payer ?",
      answer:
        "Il n'y a rien à payer sur le site. Nous organisons l'acompte directement avec vous, et le reste peut se payer en espèces au départ. Nous n'acceptons pas encore les cartes.",
    },
    {
      id: "delivery",
      question: "Pouvez-vous livrer la moto à mon hôtel ?",
      answer:
        "Oui, gratuitement, dans le 1er arrondissement ou tout près. Précisez-le dans la note de réservation ou écrivez-nous.",
    },
    {
      id: "one-way",
      question: "Puis-je laisser la moto dans une autre ville ?",
      answer:
        "Oui, à Da Nang à partir de 7 jours de location, ou à Hanoï à partir de 12 jours. Les frais d'aller simple vont de {feeLow} à {feeHigh} selon la moto, une seule fois. Pour Da Lat, Hué ou Nha Trang, écrivez-nous et nous pouvons nous arranger.",
    },
    {
      id: "where",
      question: "Où est la boutique ?",
      answer:
        "Au {address}, à environ 2 km de la rue Bui Vien et 3 km du marché Ben Thanh. {hours}.",
    },
  ],
  moreAnswers: "Lire toutes nos questions et réponses",
  gettingHere: "À environ 2 km de la rue Bui Vien et 3 km du marché Ben Thanh.",
  delivery:
    "Vous logez dans le 1er arrondissement ou tout près ? Nous pouvons livrer la moto à votre hôtel gratuitement. Précisez-le dans la note de réservation.",
};

const TEXTS: Partial<Record<Locale, RentingText>> = { en, fr };

/** The texts in this language, or undefined where they don't exist yet. */
export function rentingFor(lang: Locale): RentingText | undefined {
  return TEXTS[lang];
}
