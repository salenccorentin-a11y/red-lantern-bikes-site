// French content: bike descriptions, FAQ and the one-way route.
// Translated from src/content (English is the reference: change it there first).

import type { TranslatedContent } from "./types";

export const frContent: TranslatedContent = {
  bikes: {
    "wave-alpha-110": {
      summary: "Légère, économe et facile : la moto que tout le Vietnam conduit.",
      description:
        "La Wave Alpha est la bête de somme du quotidien au Vietnam. Quatre vitesses sans levier d'embrayage la rendent facile à prendre en main, elle consomme très peu, et n'importe quel mécanicien du pays sait la réparer. Idéale pour circuler dans Saïgon, ou pour traverser tout le pays en solo.",
      bestFor: ["Premiers pas à moto", "Long voyage en solo", "Petits budgets"],
      seoTitle: "Location Honda Wave Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Honda Wave 110 cc à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois, jusqu'à Hanoï. Facile, économe et fiable. Parfaite pour découvrir le Vietnam.",
    },
    "suzuki-gd110": {
      summary: "Une moto à vitesses simple et classique, avec embrayage.",
      description:
        "La GD110 est une petite moto légère avec un vrai embrayage et une selle droite et confortable. Économique et maniable, c'est une bonne première moto à vitesses pour un long voyage.",
      bestFor: ["Apprendre l'embrayage", "Petits budgets", "Bagages légers"],
      seoTitle: "Location Suzuki GD110 Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Suzuki GD110 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Facile, économe et fiable. Casque inclus.",
    },
    "suzuki-en125": {
      summary: "Une petite moto à vitesses confortable, avec un peu plus de reprise.",
      description:
        "L'EN125 ajoute un peu de puissance et une position plus spacieuse à une moto à vitesses simple et fiable. Un choix raisonnable pour partir seul avec un sac à dos.",
      bestFor: ["Voyage en solo", "Ville et route"],
      seoTitle: "Location Suzuki EN125 Hô Chi Minh-Ville | Red Lantern Bikes",
      seoDescription:
        "Louez une Suzuki EN125 à Saïgon, à la journée, à la semaine ou au mois. Confortable, fiable et facile. Idéale pour la ville et les excursions autour de Hô Chi Minh-Ville.",
    },
    "honda-cb125": {
      summary: "Le roadster léger et facile à vivre de Honda.",
      description:
        "Une moto à vitesses légère et accueillante, avec la fiabilité Honda. Assez confortable pour de longues journées, assez agile pour la circulation.",
      bestFor: ["Voyage en solo", "Débuter à l'embrayage"],
      seoTitle: "Location Honda CB125 Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Honda CB125 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Légère, fiable et facile. Aller simple vers Hanoï ou Da Nang possible. Casque inclus.",
    },
    "yamaha-nvx125": {
      summary: "Un scooter automatique : on tourne la poignée et on part.",
      description:
        "Aucune vitesse à passer. Le NVX est confortable, a un coffre sous la selle, et c'est la façon la plus simple de circuler dans Saïgon sans penser aux vitesses.",
      bestFor: ["La ville", "Sans vitesses", "Excursions à la journée"],
      seoTitle: "Location Yamaha NVX Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez un Yamaha NVX125 ou NVX155 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Facile, économe et fiable. Parfait pour découvrir le Vietnam. Casque inclus.",
    },
    "honda-vision-110cc": {
      summary: "Un scooter automatique Honda, léger : pas de vitesses, facile à garer.",
      description:
        "Pas de vitesses, pas d'embrayage : on tourne la poignée et on part. La Vision est légère, facile à garer dans la circulation de Saïgon et économe en essence, avec un coffre sous la selle pour un k-way ou un petit sac. Un bon choix pour circuler en ville et pour les excursions à la journée.",
      bestFor: ["Premiers pas à moto", "Ville", "Sans vitesses"],
      seoTitle: "Location Honda Vision Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez un scooter Honda Vision 110 cc à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Automatique, léger et facile à conduire. Casque inclus.",
    },
    "honda-winner-x-150": {
      summary: "Sportive, vive et légère, avec une boîte à six vitesses.",
      description:
        "La Winner X est légère comme un scooter mais se conduit comme une petite sportive. Assez de puissance pour les nationales et les cols, tout en restant facile à garer et économique.",
      bestFor: ["Routes côtières", "Motards avec un peu d'expérience"],
      seoTitle: "Location Honda Winner X 150 Hô Chi Minh-Ville | Red Lantern Bikes",
      seoDescription:
        "Louez une Honda Winner X 150 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. 150 cc, légère et grisante. Idéale pour les motards expérimentés.",
    },
    "suzuki-gsx-r150": {
      summary: "Une 150 cc sportive pour ceux qui aiment les virages.",
      description:
        "Une 150 cc sportive au moteur vif et à la tenue de route précise. À son meilleur sur bonnes routes et dans les cols, pour les motards déjà à l'aise avec l'embrayage.",
      bestFor: ["Cols de montagne", "Motards expérimentés"],
      seoTitle: "Location Suzuki GSX-R150 Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Suzuki GSX-R150 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. 150 cc, légère et grisante. Idéale pour les motards expérimentés.",
    },
    "honda-xr150": {
      summary: "La moto passe-partout préférée pour remonter le Vietnam.",
      description:
        "Grandes suspensions, moteur monocylindre robuste et mécanique simple : la XR150 ne craint ni les nids-de-poule, ni les graviers, ni la pluie. C'est notre moto la plus louée pour le long voyage vers Hanoï ou Da Nang.",
      bestFor: ["Saïgon – Hanoï", "Routes difficiles", "Longs voyages"],
      seoTitle: "Location Honda XR150 Hô Chi Minh-Ville | Red Lantern Bikes",
      seoDescription:
        "Louez une Honda XR150 à Saïgon, à la journée, à la semaine ou au mois. Pour la ville comme pour le tout-terrain. Trail 150 cc. Aller simple vers Hanoï possible.",
    },
    "honda-cb150x": {
      summary: "Un petit trail avec pare-brise et selle confortable.",
      description:
        "La CB150X apporte le confort d'un trail à une 150 cc : un pare-brise contre le vent, une position droite et de la place pour les bagages. Un choix confortable pour le long trajet nord–sud.",
      bestFor: ["Confort sur la distance", "Voyager avec des bagages"],
      seoTitle: "Location Honda CB150X Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez un trail Honda CB150X à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Polyvalent, position droite, parfait pour la ville et le voyage au Vietnam.",
    },
    "honda-crf150": {
      summary: "Une vraie moto tout-terrain pour les pistes et la campagne.",
      description:
        "Des suspensions à grand débattement et des pneus à crampons faits pour le tout-terrain. Choisissez-la si votre itinéraire comporte des pistes, des passages de gué ou des sentiers de montagne.",
      bestFor: ["Tout-terrain", "Sentiers de montagne", "Motards expérimentés"],
      seoTitle: "Location Honda CRF150 Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Honda CRF150 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Faite pour les pistes et les sentiers. Aller simple vers Hanoï ou Da Nang possible.",
    },
    "yamaha-wr155r": {
      summary: "Un trail vif pour ceux qui veulent plus de performance.",
      description:
        "Un trail moderne au moteur puissant qui aime monter dans les tours. Rapide sur la route et capable hors piste, pour les motards expérimentés qui en veulent un peu plus.",
      bestFor: ["Route et tout-terrain", "Motards expérimentés"],
      seoTitle: "Location Yamaha WR155R Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez un trail Yamaha WR155R à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Rapide sur route, capable hors piste. Aller simple vers Hanoï ou Da Nang possible.",
    },
    "kawasaki-versys-x300": {
      summary: "Notre plus grosse moto : une bicylindre pour les longues distances.",
      description:
        "La Versys X300 a la puissance pour avaler les nationales toute la journée, en duo ou chargée de bagages, et elle a un top-case. Notre choix pour faire Saïgon – Hanoï dans le confort.",
      bestFor: ["Saïgon – Hanoï", "En duo", "Voyage sur nationale"],
      seoTitle: "Location Kawasaki Versys X300 Saïgon | Red Lantern Bikes",
      seoDescription:
        "Louez une Kawasaki Versys X300 à Hô Chi Minh-Ville, à la journée, à la semaine ou au mois. Parfaite pour un aller simple vers Hanoï ou Da Nang. Trail 300 cc. Casque et porte-bagages inclus.",
    },
  },
  licence: {
    IDP_OR_A1:
      "Demande un permis moto vietnamien, ou un permis de conduire international (Convention de Vienne de 1968) valable pour les motos.",
    A2: "Plus de 175 cc : demande un permis moto vietnamien, ou un permis de conduire international (Convention de Vienne de 1968) valable pour les motos.",
  },
  kinds: {
    "Semi-automatic": "Semi-automatique",
    Manual: "À vitesses",
    "Automatic scooter": "Scooter automatique",
    "Manual sport": "Sportive à vitesses",
    "Manual dual-sport": "Trail à vitesses",
    "Manual adventure": "Trail routier",
    "Manual dirt": "Tout-terrain",
  },
  faq: [
    {
      id: "licence",
      question: "Quel permis faut-il ?",
      answer: [
        "Le permis de conduire de votre pays ne suffit pas à lui seul au Vietnam.",
        "Pour toutes nos motos, de la Wave 110 cc à la Kawasaki Versys X300, il faut un permis moto vietnamien, ou un permis de conduire international délivré selon la Convention de Vienne de 1968 et valable pour les motos.",
      ],
    },
    {
      id: "booking",
      question: "Comment fonctionnent la réservation et l'acompte de réservation ?",
      answer: [
        "Choisissez vos dates et votre moto sur la page de réservation et vous voyez le prix total. Envoyez ensuite votre demande de réservation : c'est gratuit. Nous bloquons la moto le temps de l'étudier et répondons par e-mail, en général en quelques heures et au plus tard sous 24 heures.",
        "Une fois la réservation confirmée, nous vous contactons pour organiser un acompte de réservation de 1 500 000 ₫ (ou le prix total, s'il est inférieur). L'acompte de réservation fait partie du prix, il ne s'ajoute pas, et il n'est pas remboursable. Le solde se paie au départ.",
      ],
    },
    {
      id: "payment",
      question: "Comment payer ?",
      answer: [
        "Il n'y a rien à payer sur le site. Une fois votre réservation confirmée, nous vous contactons pour organiser l'acompte de réservation directement. Le solde peut se payer en espèces au départ. Nous n'acceptons pas encore les cartes.",
      ],
    },
    {
      id: "prices",
      question: "Comment sont calculées les longues locations ?",
      answer: [
        "Chaque moto a un prix par jour qui baisse avec la durée : à la journée, à la semaine dès 7 jours, 3 semaines dès 21 jours, au mois dès 30 jours et 45 jours dès 45 jours. Le prix de votre durée s'applique à chaque jour de la location. Une location ne coûte jamais plus qu'une plus longue : si 30 jours coûtent moins cher que 26, vous payez le prix des 30 jours.",
        "Le jour du départ et le jour du retour comptent tous les deux comme jours de location.",
      ],
    },
    {
      id: "included",
      question: "Qu'est-ce qui est inclus ?",
      answer: [
        "Chaque moto est fournie avec un casque d'occasion, un support de téléphone, un porte-bagages et des tendeurs, une carte en ligne des meilleures routes à moto du Vietnam, et une assistance partout au Vietnam.",
      ],
    },
    {
      id: "insurance",
      question: "L'assurance est-elle incluse ?",
      answer: [
        "L'assurance tous risques est une option, au prix par jour selon la taille de la moto : 80 000 ₫ pour les 110 à 125 cc, 130 000 ₫ pour les 150 cc, 180 000 ₫ pour les CB150X, CRF150 et WR155R, et 260 000 ₫ pour la Kawasaki Versys X300. Ajoutez-la à la réservation.",
        "Elle couvre les accidents sur la route, les crevaisons et les problèmes mécaniques qui viennent de la moto elle-même, sauf s'ils sont dus au conducteur. Elle ne couvre pas le vol, ce qui concerne la police, les inondations, les dommages causés à des tiers ni les problèmes de santé.",
        "Elle ne s'applique que si vous respectez deux règles. Chaque vidange pendant le voyage est faite correctement, et à chaque fois vous nous envoyez une photo du mécanicien qui la fait et une photo du compteur kilométrique complet. Et vous nous contactez avant toute réparation : si vous appelez alors qu'un mécanicien travaille déjà sur la moto, ou après la réparation, nous ne la payons pas.",
        "Sans assurance, nous prenons en charge uniquement les pannes moteur. Les accidents, les autres réparations et le vol sont à la charge du conducteur.",
      ],
    },
    {
      id: "security-deposit",
      question: "Y a-t-il une caution ?",
      answer: [
        "Oui, au départ : laissez-nous votre passeport, ou une caution en espèces de 300 $ US pour un scooter ou 500 $ US pour une moto. Elle vous est rendue au retour de la moto.",
        "Il faut avoir 18 ans ou plus pour louer une moto.",
      ],
    },
    {
      id: "breakdown",
      question: "Et si la moto tombe en panne ?",
      answer: [
        "Écrivez-nous sur WhatsApp avant que quiconque touche à la moto, où que vous soyez au Vietnam. Nous vous guidons, trouvons un mécanicien près de vous ou organisons de l'aide. Une réparation commencée avant de nous avoir contactés n'est pas couverte par l'assurance.",
      ],
    },
    {
      id: "one-way",
      question: "Comment fonctionnent les allers simples ?",
      answer: [
        "Récupérez la moto à Saïgon et laissez-la à notre point de dépôt partenaire, près du centre-ville, à Hanoï (locations de 12 jours ou plus) ou à Da Nang (7 jours ou plus). Des frais d'aller simple, selon la moto, s'ajoutent au prix. Nous nous occupons de ramener la moto à Saïgon.",
        "Vous voulez finir à Da Lat, Hué ou Nha Trang ? Ces villes ne se réservent pas en ligne, mais écrivez-nous et nous pouvons organiser quelque chose.",
      ],
    },
    {
      id: "start-north",
      question: "Puis-je partir de Hanoï ou Da Nang ?",
      answer: [
        "Nous organisons à la main les voyages de Hanoï ou Da Nang vers Saïgon, ils ne se réservent donc pas en ligne. Envoyez-nous un message avec vos dates et la moto souhaitée, et nous vous dirons ce qui est possible.",
      ],
    },
    {
      id: "return",
      question: "Quand rendre la moto, et si je suis en retard ?",
      answer: [
        "Les points de dépôt de Da Nang et Hanoï reprennent les motos entre 9 h et 16 h. À Saïgon, nous sommes plus souples : dites-nous l'heure qui vous convient.",
        "Les retards sont facturés à l'heure, au tarif indiqué dans votre contrat de location.",
      ],
    },
    {
      id: "early-return",
      question: "Et si je rends la moto plus tôt ?",
      answer: [
        "Aucun problème, mais le prix reste celui de la réservation : les jours non utilisés ne sont pas remboursés.",
      ],
    },
    {
      id: "cancel",
      question: "Puis-je annuler ?",
      answer: [
        "Oui. Tant que nous n'avons pas confirmé votre réservation et que vous n'avez pas payé l'acompte de réservation, vous ne devez rien. Une fois payé, l'acompte de réservation n'est pas remboursable, mais vous ne devez rien de plus. Si vos plans changent, écrivez-nous et nous essaierons plutôt de décaler vos dates.",
      ],
    },
    {
      id: "delivery",
      question: "Pouvez-vous livrer la moto à mon hôtel ?",
      answer: [
        "Oui, gratuitement, dans le 1er arrondissement ou à proximité. Indiquez-le dans la note lors de la réservation, ou écrivez-nous.",
      ],
    },
  ],
  route: {
    Saigon: {
      city: "Saïgon",
      note: "Départ du 1er arrondissement",
      detail:
        "Nous préparons la moto pour le long voyage, passons l'itinéraire en revue avec vous et vous souhaitons bonne route.",
    },
    "Da Nang": {
      city: "Da Nang",
      note: "10 à 14 jours",
      detail:
        "Les hauts plateaux, les plages de Nha Trang et la route côtière. Laissez la moto à notre point de dépôt et rentrez en avion ou continuez en train.",
    },
    Hanoi: {
      city: "Hanoï",
      note: "21 à 30 jours",
      detail:
        "Tout le pays : le col de Hai Van, Huế, Phong Nha et le karst du nord. La plupart des voyageurs prennent trois à quatre semaines.",
    },
  },
  included: [
    "Casque d'occasion",
    "Support de téléphone",
    "Porte-bagages et tendeurs",
    "Carte en ligne des meilleures routes à moto du Vietnam",
    "Assistance partout au Vietnam, par WhatsApp",
    "Livraison gratuite à votre hôtel dans le 1er arrondissement ou à proximité",
  ],
  hours: "Ouvert tous les jours, de 8 h à 20 h",
  addOns: {
    insurance: {
      name: "Assurance tous risques",
      description:
        "Couvre les accidents sur la route, les crevaisons et les problèmes mécaniques venant de la moto. Non couverts : le vol, ce qui concerne la police, les inondations, les dommages à des tiers, les problèmes de santé. Photos de chaque vidange et appel avant toute réparation obligatoires.",
    },
    "premium-helmet": {
      name: "Casque premium",
      description:
        "Loué pour votre voyage, rendu avec la moto. Un pour le conducteur, un pour le passager.",
    },
    gloves: {
      name: "Gants de moto",
      description: "Achetés, ils sont à vous : pas besoin de les rendre. Prix par paire.",
    },
  },
};
