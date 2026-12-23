// French versions of route guides, shown under /fr/blog. Each one names the
// English guide it goes with (src/i18n/paths.ts holds the same pairs for links
// and hreflang; fr.test.ts checks they agree).
//
// Prices are written in the text: when a price changes in the staff settings,
// change it here and in guides.ts too.

import { GUIDE_TRANSLATIONS } from "@/i18n/paths";
import type { Trip } from "./guides";

export type FrenchGuide = {
  slug: string;
  path: string;
  /** Address of the English guide. */
  english: string;
  title: string;
  date: string;
  metaTitle: string;
  metaDescription: string;
  /** Same photo as the English version of the same guide. */
  cover: string;
  html: string;
  trip: Trip;
};

const ITINERARY = "/blog/news-2/vietnam-motorbike-itinerary";
const HANOI = "/blog/news-2/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3";

const guide = (g: Omit<FrenchGuide, "path" | "slug">): FrenchGuide => {
  const path = GUIDE_TRANSLATIONS[g.english].fr;
  return {
    ...g,
    title: frenchSpaces(g.title),
    html: frenchSpaces(g.html),
    path,
    slug: path.split("/").pop()!,
  };
};

/** Non-breaking spaces where French needs them, so a ":" or "km" never starts
 *  a line and "11 200 000 ₫" stays in one piece. */
function frenchSpaces(text: string): string {
  return text
    .replace(/ (?=[:;?!»])/g, "\u00a0")
    .replace(/« /g, "«\u00a0")
    .replace(/(\d) (?=\d{3}\b)/g, "$1\u00a0")
    .replace(/(\d) (?=(?:km|m|h|₫|\$|jours?|nuits?)(?![\wÀ-ỹ]))/g, "$1\u00a0")
    .replace(/\$ US/g, "$\u00a0US");
}

/** Newest first. */
export const FRENCH_GUIDES: FrenchGuide[] = [
  guide({
    english: HANOI,
    title: "De Saïgon à Hanoï à moto : l'itinéraire étape par étape",
    date: "2026-12-15",
    metaTitle: "Saïgon – Hanoï à moto : itinéraire et étapes | Red Lantern Bikes",
    metaDescription:
      "L'itinéraire de Saïgon à Hanoï à moto en 21 à 30 jours : 15 étapes avec les distances, où s'arrêter, quelle moto choisir, la météo, le budget et le prix de la location.",
    cover: "/blog/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3.webp",
    trip: { href: "/fr/book?dropoff=HANOI", label: "Louer une moto pour ce voyage" },
    html: `<p class="lead">On part de notre boutique dans le 1er arrondissement, on remonte le pays par les montagnes et la côte, et on laisse la moto à Hanoï. Voici l'itinéraire que nous conseillons, avec les distances et le nombre de nuits à prévoir.</p>
<div class="answer">
<p><strong>En bref</strong></p>
<ul>
<li>Distance : 2 500 à 3 500 km selon les détours</li>
<li>Durée : 21 à 30 jours</li>
<li>Rythme : 150 à 200 km par jour</li>
<li>Meilleure période pour tout traverser : de février à avril</li>
<li>Vous rendez la moto à Hanoï, nous la ramenons à Saïgon</li>
</ul>
</div>
<ul class="chips">
<li><a href="#sud">Saïgon à Nha Trang</a></li>
<li><a href="#centre">Măng Đen à Phong Nha</a></li>
<li><a href="#nord">Hòa Bình à Hanoï</a></li>
<li><a href="#moto">Quelle moto</a></li>
<li><a href="#prix">Prix</a></li>
</ul>
<h2 id="sud">Le Sud : de Saïgon à Nha Trang</h2>
<p>Comptez une dizaine de jours. Vous quittez la plaine, vous montez dans la fraîcheur de Da Lat, puis vous redescendez vers la mer.</p>
<ol class="stops">
<li><h3>Saïgon</h3><ul class="chips"><li>1 à 2 jours</li></ul><p>La veille du départ, chargez la moto et faites un tour en ville. Si quelque chose vous gêne, la boutique est encore à côté.</p></li>
<li><h3>Parc national de Cát Tiên</h3><ul class="chips"><li>environ 150 km</li><li>1 à 2 nuits</li></ul><p>Une première étape plate et facile jusqu'à la forêt tropicale. Le soir, partez avec un guide observer les animaux.</p></li>
<li><h3>Da Lat</h3><ul class="chips"><li>environ 200 km</li><li>2 à 3 nuits</li></ul><p>La route monte surtout dans les 50 derniers kilomètres. À 1 500 m d'altitude, on trouve des pins, des jardins de fleurs et du café. Prévoyez une couche chaude.</p></li>
<li><h3>Phan Rang</h3><ul class="chips"><li>environ 110 km</li><li>1 nuit</li></ul><p>On descend de 1 500 m au niveau de la mer, en lacets. En bas, c'est la région la plus sèche du pays, avec ses dunes et les tours cham de Po Klong Garai.</p></li>
<li><h3>Nha Trang</h3><ul class="chips"><li>environ 100 km</li><li>1 à 2 nuits</li></ul><p>Une grande ville balnéaire, pratique pour se baigner, faire une lessive et reposer le dos. Une journée de plage suffit à la plupart des motards.</p></li>
</ol>
<h2 id="centre">Le Centre : de Măng Đen à Phong Nha</h2>
<p>Hauts plateaux, vieilles villes, col de Hai Van et grottes : c'est la partie la plus variée. Gardez-lui une dizaine de jours.</p>
<ol class="stops">
<li><h3>Măng Đen</h3><ul class="chips"><li>environ 270 km</li><li>2 nuits</li></ul><p>Un plateau à 1 200 m, avec des forêts, des cascades et peu de touristes. L'étape est longue, partez tôt.</p></li>
<li><h3>Hội An</h3><ul class="chips"><li>environ 200 km</li><li>2 nuits</li></ul><p>La circulation est limitée dans la vieille ville : laissez la moto à l'hôtel et visitez à pied, de préférence tôt le matin.</p></li>
<li><h3>Huế</h3><ul class="chips"><li>environ 130 km</li><li>2 nuits</li></ul><p>On passe par le col de Hai Van, avec la mer d'un côté et la montagne de l'autre. À Huế, voyez la citadelle et les tombeaux royaux, et mangez un bún bò Huế au petit-déjeuner.</p></li>
<li><h3>Khe Sanh</h3><ul class="chips"><li>environ 165 km</li><li>1 nuit</li></ul><p>Une route de montagne peu fréquentée, puis le musée de l'ancienne base américaine, assiégée pendant 77 jours en 1968.</p></li>
<li><h3>Phong Nha</h3><ul class="chips"><li>environ 180 km</li><li>2 à 3 nuits</li></ul><p>Le village a l'habitude des motards. Visitez la grotte du Paradis ou celle de Phong Nha en bateau, et gardez du temps pour rouler dans le parc.</p></li>
</ol>
<h2 id="nord">Le Nord : de Hòa Bình à Hanoï</h2>
<p>Après une longue remontée par la route Hô Chi Minh, les étapes raccourcissent.</p>
<ol class="stops">
<li><h3>Hòa Bình</h3><ul class="chips"><li>environ 350 km</li><li>2 jours</li></ul><p>C'est trop long pour une seule journée sur une petite moto. Coupez l'étape avec une nuit en route.</p></li>
<li><h3>Mai Châu</h3><ul class="chips"><li>environ 60 km</li><li>1 à 2 nuits</li></ul><p>Une vallée de rizières entourée de falaises calcaires. On y dort chez l'habitant, dans une maison sur pilotis, et on la visite à vélo.</p></li>
<li><h3>Pù Luông</h3><ul class="chips"><li>environ 60 km</li><li>1 à 2 nuits</li></ul><p>Rizières en terrasses et petites routes étroites. Roulez doucement et arrêtez-vous souvent.</p></li>
<li><h3>Ninh Bình</h3><ul class="chips"><li>environ 100 km</li><li>1 à 2 nuits</li></ul><p>Des pitons calcaires au milieu des rizières. Faites un tour en barque à Tam Cốc ou à Tràng An, et montez les 500 marches de Hang Múa en fin de journée.</p></li>
<li><h3>Hanoï</h3><ul class="chips"><li>environ 100 km</li></ul><p>Une dernière étape courte. Notre point de dépôt, près du centre, reprend les motos entre 9 h et 16 h.</p></li>
</ol>
<p>Vous avez plus de 30 jours ? Continuez vers la boucle de Ha Giang, à environ 300 km au nord de Hanoï. C'est en dehors de notre itinéraire habituel, alors <a href="/fr/contact">écrivez-nous</a> avant de fixer vos dates.</p>
<h2 id="moto">Quelle moto choisir ?</h2>
<p>La <a href="/fr/bikes/honda-xr150">Honda XR150</a> est celle que nous louons le plus pour ce voyage. Elle est simple, solide et à l'aise quand la route se dégrade.</p>
<p>Seul avec un sac à dos, une <a href="/fr/bikes/wave-alpha-110">Honda Wave Alpha</a> fait tout le pays. Pour rouler à deux ou avec plus de confort, regardez la <a href="/fr/bikes/honda-cb150x">Honda CB150X</a> ou la <a href="/fr/bikes/kawasaki-versys-x300">Kawasaki Versys X300</a>.</p>
<h2 id="meteo">Quand partir ?</h2>
<p>Aucun mois n'est parfait partout. Le Sud et le Centre sont les plus secs de novembre à avril, mais la côte entre Hội An et Huế reçoit encore de la pluie d'octobre à décembre, et le Nord peut être froid et brumeux en hiver. Pour une traversée complète, visez la période de février à avril.</p>
<h2 id="prix">Combien ça coûte ?</h2>
<p>Le prix par jour baisse avec la durée. À partir de 30 jours, le prix au mois s'applique à chaque jour de la location. Les frais d'aller simple s'ajoutent une seule fois.</p>
<div class="prices">
<div class="card">
<h3>30 jours en Wave Alpha</h3>
<span class="price">6 850 000 ₫</span>
<span class="price-sub">environ 263 $ US</span>
<dl><dt>30 jours à 185 000 ₫</dt><dd>5 550 000 ₫</dd><dt>Aller simple</dt><dd>1 300 000 ₫</dd></dl>
</div>
<div class="card">
<h3>30 jours en XR150</h3>
<span class="price">11 200 000 ₫</span>
<span class="price-sub">environ 431 $ US</span>
<dl><dt>30 jours à 320 000 ₫</dt><dd>9 600 000 ₫</dd><dt>Aller simple</dt><dd>1 600 000 ₫</dd></dl>
</div>
</div>
<p>Sur place, prévoyez en plus environ 35 à 55 $ US par jour pour dormir, manger et faire le plein.</p>
<h2 id="conseils">Nos conseils pour la route</h2>
<ul>
<li>Partez tôt et arrêtez-vous en début d'après-midi, avant la fatigue et bien avant la nuit.</li>
<li>Dans les montagnes, il peut y avoir 80 à 100 km entre deux stations. Faites le plein dès que vous pouvez.</li>
<li>Réservez vos chambres la veille. Vous pourrez rester un jour de plus là où vous êtes bien.</li>
<li>Vérifiez que votre assurance voyage couvre la moto.</li>
<li>En cas de panne, écrivez-nous sur WhatsApp avant toute réparation.</li>
</ul>
<p>Chaque location comprend un casque, un support de téléphone, un porte-bagages avec des tendeurs et notre carte en ligne des meilleures routes du pays. Pour comparer avec un voyage plus court, lisez notre <a href="/fr/blog/itineraire-moto-vietnam">itinéraire moto de 1 à 4 semaines</a>.</p>`,
  }),
  guide({
    english: ITINERARY,
    title: "Itinéraire moto au Vietnam : 1, 2, 3 ou 4 semaines",
    date: "2026-12-15",
    metaTitle: "Itinéraire moto Vietnam : 1 à 4 semaines | Red Lantern Bikes",
    metaDescription:
      "Combien de temps faut-il pour visiter le Vietnam à moto ? Des itinéraires au départ de Saïgon pour 4 jours, 2 semaines ou un mois, les distances par jour et le prix.",
    cover: "/photos/covers/vietnam-itinerary.webp",
    trip: { href: "/fr/one-way", label: "Voir les allers simples" },
    html: `<p class="lead">Vous connaissez votre nombre de jours, mais pas la distance que vous pourrez faire ? Voici un itinéraire pour chaque durée, de quatre jours à un mois, toujours au départ de notre boutique à Saïgon.</p>
<div class="answer">
<p><strong>En bref</strong></p>
<ul>
<li>4 à 6 jours : Da Lat, avec un retour par la côte</li>
<li>10 à 14 jours : de Saïgon à Da Nang, en aller simple</li>
<li>21 à 30 jours : de Saïgon à Hanoï, en aller simple</li>
<li>Plus d'un mois : ajoutez la boucle de Ha Giang, tout au nord</li>
<li>Sur une petite moto, prévoyez 150 à 200 km par jour et un jour de repos tous les quatre ou cinq jours</li>
</ul>
</div>
<ul class="chips">
<li><a href="#boucle">4 à 6 jours</a></li>
<li><a href="#da-nang">2 semaines</a></li>
<li><a href="#hanoi">3 à 4 semaines</a></li>
<li><a href="#plus">5 semaines ou plus</a></li>
</ul>
<h2 id="par-jour">Combien de kilomètres par jour ?</h2>
<p>Moins que ce que dit Google Maps. Ses temps sont calculés pour des voitures sur les voies rapides. Vous serez sur les anciennes routes, avec un plus petit moteur, et vous vous arrêterez pour les photos, le café et le déjeuner. Doublez le temps annoncé et vous serez proche de la réalité.</p>
<p>Sur les grands axes du Sud, 150 à 200 km font une journée pleine mais tranquille. En montagne, 100 km peuvent vous occuper jusqu'à l'après-midi. Arrêtez-vous avant la nuit : en arrivant vers 16 h, vous avez le temps de trouver une chambre, de garer la moto et de vous promener.</p>
<h2 id="boucle">4 à 6 jours : la boucle de Da Lat</h2>
<ul class="chips"><li>environ 680 km</li><li>Retour à notre boutique</li><li>Pas de frais d'aller simple</li></ul>
<ol class="stops">
<li><h3>De Saïgon à Da Lat</h3><ul class="chips"><li>environ 300 km</li></ul><p>La route monte par les plantations de thé et de café de Bảo Lộc jusqu'aux forêts de pins. Faites-la en une longue journée, ou en deux avec une nuit à Bảo Lộc.</p></li>
<li><h3>Une journée à Da Lat</h3><ul class="chips"><li>repos</li></ul><p>Air frais, cascades et marché de nuit. Prenez une couche chaude.</p></li>
<li><h3>De Da Lat à Mũi Né</h3><ul class="chips"><li>environ 160 km</li></ul><p>On descend des hauts plateaux vers la mer et les dunes.</p></li>
<li><h3>De Mũi Né à Saïgon</h3><ul class="chips"><li>environ 220 km</li></ul><p>Par la côte, jusqu'à la boutique.</p></li>
</ol>
<p>Le détail est dans notre <a href="/blog/news-2/saigon-to-da-lat-by-motorbike">guide de Saïgon à Da Lat</a> (en anglais). Vous n'avez que trois jours ? Faites plutôt la <a href="/blog/news-2/mekong-delta-by-motorbike">boucle du delta du Mékong</a> (en anglais) : environ 350 km de routes plates, faciles avec toutes nos motos.</p>
<h2 id="da-nang">10 à 14 jours : de Saïgon à Da Nang</h2>
<ul class="chips"><li>environ 1 000 km</li><li>Aller simple</li><li>Moto rendue à Da Nang</li></ul>
<ol class="stops">
<li><h3>De Saïgon à Da Lat</h3><ul class="chips"><li>environ 300 km</li></ul><p>La même montée que dans la boucle ci-dessus.</p></li>
<li><h3>De Da Lat à Nha Trang</h3><ul class="chips"><li>environ 135 km</li></ul><p>Par le col de Khánh Lê, une des plus belles descentes du Sud.</p></li>
<li><h3>De Nha Trang à Quy Nhơn</h3><ul class="chips"><li>environ 220 km</li></ul><p>Le long de la côte, entre baies tranquilles et villages de pêcheurs.</p></li>
<li><h3>De Quy Nhơn à Hội An</h3><ul class="chips"><li>environ 300 km</li><li>2 jours</li></ul><p>À couper en deux avec une nuit à Quảng Ngãi.</p></li>
<li><h3>De Hội An à Da Nang</h3><ul class="chips"><li>environ 30 km</li></ul><p>Par la route des plages jusqu'à notre point de dépôt. Vous pouvez ensuite rentrer en avion ou continuer en train.</p></li>
</ol>
<p>Le jour par jour est dans notre <a href="/blog/news-2/saigon-to-da-nang-by-motorbike-route-guide">guide de Saïgon à Da Nang</a> (en anglais).</p>
<h2 id="hanoi">21 à 30 jours : de Saïgon à Hanoï</h2>
<ul class="chips"><li>2 500 à 3 500 km</li><li>Aller simple</li><li>Moto rendue à Hanoï</li></ul>
<ol class="stops">
<li><h3>De Saïgon à Da Nang</h3><ul class="chips"><li>environ 12 jours</li></ul><p>L'itinéraire ci-dessus, avec le temps de se baigner.</p></li>
<li><h3>De Da Nang à Huế</h3><ul class="chips"><li>environ 100 km</li></ul><p>Par le col de Hai Van jusqu'à l'ancienne ville impériale.</p></li>
<li><h3>De Huế à Phong Nha</h3><ul class="chips"><li>environ 200 km</li></ul><p>Les grottes et la jungle. Restez au moins deux nuits.</p></li>
<li><h3>De Phong Nha à Ninh Bình</h3><ul class="chips"><li>5 à 6 jours</li></ul><p>Vers le nord par la route Hô Chi Minh jusqu'à Hòa Bình, puis Mai Châu, les rizières de Pù Luông et les pitons calcaires autour de Ninh Bình.</p></li>
<li><h3>De Ninh Bình à Hanoï</h3><ul class="chips"><li>environ 100 km</li></ul><p>Une dernière journée courte jusqu'à notre point de dépôt.</p></li>
</ol>
<p>Chaque étape est décrite dans notre guide <a href="/fr/blog/saigon-hanoi-a-moto">de Saïgon à Hanoï à moto</a>.</p>
<h2 id="plus">5 semaines ou plus : ajoutez Ha Giang</h2>
<p>Avec plus d'un mois, continuez après Hanoï jusqu'à la <a href="/blog/news-2/ha-giang-loop-by-motorbike">boucle de Ha Giang</a> (guide en anglais), environ 300 km plus au nord, à la frontière chinoise. C'est en dehors de notre itinéraire habituel : écrivez-nous d'abord et nous vous aiderons pour les dates et le retour de la moto.</p>
<h2 id="prix">Le prix de la location</h2>
<p>Le prix par jour baisse avec la durée : le prix à la semaine s'applique à tous les jours dès 7 jours, et le prix au mois dès 30 jours. Un aller simple ajoute des frais de retour de la moto.</p>
<div class="prices">
<div class="card">
<h3>2 semaines jusqu'à Da Nang</h3>
<span class="price">4 170 000 ₫</span>
<span class="price-sub">environ 160 $ US en Honda Wave Alpha</span>
<dl><dt>14 jours à 205 000 ₫</dt><dd>2 870 000 ₫</dd><dt>Aller simple</dt><dd>1 300 000 ₫</dd></dl>
</div>
<div class="card">
<h3>30 jours jusqu'à Hanoï</h3>
<span class="price">11 200 000 ₫</span>
<span class="price-sub">environ 431 $ US en Honda XR150</span>
<dl><dt>30 jours à 320 000 ₫</dt><dd>9 600 000 ₫</dd><dt>Aller simple</dt><dd>1 600 000 ₫</dd></dl>
</div>
</div>
<p>La <a href="/fr/book">page de réservation</a> affiche le prix pour vos dates et votre moto.</p>
<h2 id="erreurs">Les erreurs des premiers voyages</h2>
<div class="compare">
<div class="card"><h3>Réserver toutes les nuits</h3><p>Réservez la première nuit et les grandes étapes. Laissez le reste ouvert : vous aurez envie de rester plus longtemps quelque part et, hors période du Tết, on trouve une chambre le jour même presque partout.</p></div>
<div class="card"><h3>Oublier les jours de repos</h3><p>Rouler tous les jours pendant trois semaines épuise. Arrêtez-vous une journée tous les quatre ou cinq jours, plus souvent en montagne.</p></div>
<div class="card"><h3>Rouler de nuit</h3><p>Les trous, les camions et les motos sans phare se voient mal. Prévoyez d'arriver en fin d'après-midi.</p></div>
<div class="card"><h3>Croire les temps de Google</h3><p>Doublez-les. Une étape de « 4 heures » sur la carte prend la journée sur une petite moto.</p></div>
</div>
<h2 id="questions">Les questions qu'on nous pose</h2>
<h3>Deux semaines suffisent-elles ?</h3>
<p>Oui, pour la moitié du pays. Roulez de Saïgon à Da Nang, laissez-nous la moto là-bas et gardez le Nord pour une autre fois, ou faites-le en train.</p>
<h3>Quand partir de Saïgon ?</h3>
<p>Pour aller jusqu'à Hanoï, partez entre fin décembre et février : vous aurez la saison sèche sur la côte du Centre et le printemps dans le Nord. Le détail mois par mois est dans notre <a href="/blog/news-2/best-time-to-ride-vietnam-by-motorbike">guide des saisons</a> (en anglais).</p>
<h3>Puis-je changer mes plans en route ?</h3>
<p>Oui. Écrivez-nous sur WhatsApp et nous changeons vos dates si la moto est libre.</p>
<h3>Quelle moto prendre ?</h3>
<p>Seul avec un sac à dos, une <a href="/fr/bikes/wave-alpha-110">Honda Wave Alpha</a> fait tout le pays. À deux avec des bagages, vous serez mieux sur une 150 cc. Comparez <a href="/fr/bikes">toutes nos motos</a>.</p>
<p>Chaque location comprend un casque, un support de téléphone, un porte-bagages avec des tendeurs et notre carte en ligne des meilleures routes du Vietnam. Envoyez-nous vos dates sur WhatsApp et nous vous aiderons à préparer l'itinéraire.</p>`,
  }),
];

export function findFrenchGuide(slug: string) {
  return FRENCH_GUIDES.find((g) => g.slug === slug);
}
