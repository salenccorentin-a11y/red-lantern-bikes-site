// French versions of the guides, shown under /fr/blog. Each one names the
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
const SEASONS = "/blog/news-2/best-time-to-ride-vietnam-by-motorbike";
const TIPS = "/blog/news-2/riding-a-motorbike-in-vietnam-tips";
const BIKES = "/blog/news-2/best-motorbikes-to-rent-in-vietnam-2026-4";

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
    english: SEASONS,
    title: "Quand partir au Vietnam à moto : la météo région par région",
    date: "2026-12-25",
    metaTitle: "Quand partir au Vietnam à moto ? | Red Lantern Bikes",
    metaDescription:
      "La meilleure période pour rouler au Vietnam à moto : le Sud, la côte du Centre et le Nord mois par mois, les vacances scolaires, et quand quitter Saïgon pour Hanoï.",
    cover: "/photos/versys-dirt-road.webp",
    trip: { href: "/fr/one-way", label: "Voir les allers simples" },
    html: `<p class="lead">En janvier, on transpire à Saïgon pendant que les motards de Ha Giang enfilent tout ce qu'ils ont dans leur sac. Le Vietnam est très étiré, et chacune de ses trois régions a ses propres saisons. Aucun mois n'est idéal pour tout le pays, mais il y en a de bons pour chaque région.</p>
<div class="answer">
<p><strong>En bref</strong></p>
<ul>
<li>Le Sud : de décembre à avril</li>
<li>La côte du Centre : de février à août</li>
<li>Le Nord : mars, avril, octobre et novembre</li>
<li>De Saïgon à Hanoï en un seul voyage : quittez Saïgon entre fin décembre et février</li>
</ul>
</div>
<ul class="chips">
<li><a href="#calendrier">Mois par mois</a></li>
<li><a href="#sud">Le Sud</a></li>
<li><a href="#centre">Le Centre</a></li>
<li><a href="#nord">Le Nord</a></li>
<li><a href="#vacances">Vacances scolaires</a></li>
<li><a href="#hanoi">Saïgon – Hanoï</a></li>
</ul>
<h2 id="calendrier">Le calendrier des saisons</h2>
<div class="seasons">
<table>
<thead><tr><th></th><th>J</th><th>F</th><th>M</th><th>A</th><th>M</th><th>J</th><th>J</th><th>A</th><th>S</th><th>O</th><th>N</th><th>D</th></tr></thead>
<tbody>
<tr><th>Sud</th><td class="b">Idéal</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="o">Variable</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="o">Variable</td><td class="b">Idéal</td></tr>
<tr><th>Centre</th><td class="o">Variable</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="o">Très chaud</td><td class="o">Très chaud</td><td class="o">Très chaud</td><td class="o">Variable</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="r">Pluie</td></tr>
<tr><th>Nord</th><td class="c">Froid</td><td class="c">Froid</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="o">Variable</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="r">Pluie</td><td class="o">Variable</td><td class="b">Idéal</td><td class="b">Idéal</td><td class="c">Froid</td></tr>
</tbody>
</table>
</div>
<ul class="legend"><li class="b">Idéal</li><li class="o">Variable ou très chaud</li><li class="r">Pluie</li><li class="c">Froid</li></ul>
<p class="small">À titre indicatif : la météo change d'une année à l'autre.</p>
<h2 id="sud">Le Sud : Saïgon, le delta du Mékong, Da Lat</h2>
<p>De décembre à avril, c'est la saison sèche. Il fait beau tous les jours, et c'est en mars et avril qu'il fait le plus chaud. La saison des pluies va de mai à novembre : presque chaque après-midi, une grosse averse tombe, puis le ciel se dégage.</p>
<p>Da Lat est en altitude. Il y fait frais toute l'année et froid la nuit, alors prenez une couche chaude même en saison sèche. Pour une courte sortie depuis Saïgon, regardez notre <a href="/blog/news-2/mekong-delta-by-motorbike">boucle du delta du Mékong</a> (en anglais).</p>
<h2 id="centre">La côte du Centre : Nha Trang, Hội An, Huế</h2>
<p>Ici, la pluie arrive plus tard que dans le reste du pays, de septembre à décembre environ. Octobre et novembre sont les mois les plus arrosés. C'est aussi la période des tempêtes et des inondations sur la côte : regardez la météo avant de vous engager dans un col.</p>
<p>De février à août, le temps est plutôt sec, et très chaud en été. En hiver, le col de Hai Van, entre Da Nang et Huế, est souvent dans les nuages.</p>
<figure>
<img src="/photos/mountain-sunset.webp" alt="Un motard sur une moto chargée de bagages, au-dessus d'une vallée au coucher du soleil" width="1500" height="2000" loading="lazy" decoding="async">
<figcaption>Un soir de saison sèche, sur les hauteurs.</figcaption>
</figure>
<h2 id="nord">Le Nord : Hanoï, Ninh Bình, Ha Giang</h2>
<p>Octobre et novembre sont les mois préférés des motards, avec un ciel dégagé et les récoltes en montagne. De décembre à février, il fait froid et il bruine à Hanoï. Plus haut, il fait encore plus froid et il y a du brouillard dans les cols.</p>
<p>Le printemps s'installe en mars et avril. C'est le meilleur moment pour arriver du Sud. De mai à septembre, il fait chaud et humide, et les fortes pluies provoquent des glissements de terrain en montagne.</p>
<p>Pour l'extrême nord, lisez notre <a href="/blog/news-2/ha-giang-loop-by-motorbike">guide de la boucle de Ha Giang</a> (en anglais).</p>
<figure>
<img src="/photos/river-crossing.webp" alt="Un homme installe une moto trail sur un petit bac, au bord d'une rivière un peu brumeuse" width="1200" height="1600" loading="lazy" decoding="async">
<figcaption>Un matin frais et brumeux en montagne.</figcaption>
</figure>
<h2 id="vacances">Et pendant les vacances scolaires ?</h2>
<ul>
<li>Noël : le Sud est au sec. La pluie n'est pas toujours finie sur la côte du Centre et le Nord est froid.</li>
<li>Vacances d'hiver : très bien pour le Sud et la côte du Centre. Vérifiez la date du Tết avant de réserver.</li>
<li>Vacances de printemps : avril est bon dans les trois régions.</li>
<li>Juillet et août : la côte du Centre est la région la plus sèche, mais il y fait très chaud. Dans le Sud, prévoyez de vous abriter l'après-midi.</li>
<li>Toussaint : c'est le Nord qui a le meilleur temps. Dans le Centre, c'est le plus fort de la saison des pluies.</li>
</ul>
<h2 id="hanoi">Quand quitter Saïgon pour Hanoï ?</h2>
<p>La plupart des voyageurs mettent 21 à 30 jours. En quittant Saïgon entre fin décembre et février, on arrive en général sur la côte du Centre après les pluies, et dans le Nord au début du printemps.</p>
<p>En partant en novembre, vous aurez sans doute de la pluie sur la côte du Centre, et il commencera à faire froid dans le Nord à votre arrivée. Emportez une veste chaude et gardez quelques jours de marge.</p>
<blockquote><p>« Au total, j'ai parcouru 3 100 km sur d'incroyables routes côtières et à travers les montagnes de l'intérieur. »</p><cite>Антон Старовойтов, avis Google (traduit)</cite></blockquote>
<div class="tip"><p>Attention au Tết, le Nouvel An lunaire, fin janvier ou en février. Beaucoup de commerces et de pensions ferment quelques jours, les bus et les trains sont pleins et les prix montent. Prévoyez de passer ces jours-là au même endroit, là où vous êtes bien.</p></div>
<p>Le trajet et nos points de dépôt à Da Nang et Hanoï sont sur la page des <a href="/fr/one-way">allers simples</a>. Pour la route elle-même, lisez notre guide <a href="/fr/blog/saigon-hanoi-a-moto">de Saïgon à Hanoï à moto</a>.</p>
<h2 id="sac">À mettre dans le sac, quel que soit le mois</h2>
<ul class="chips"><li>Un poncho qui couvre aussi le sac à dos</li><li>Une couche chaude pour Da Lat, les cols et le Nord</li><li>De la crème solaire</li><li>Un tour de cou contre la poussière</li></ul>
<p>Chaque location comprend un casque, un support de téléphone, un porte-bagages avec des tendeurs et notre carte en ligne des meilleures routes du Vietnam. Envoyez-nous vos dates sur WhatsApp et nous vous aiderons à <a href="/fr/blog/quelle-moto-louer-vietnam">choisir la moto</a>.</p>`,
  }),
  guide({
    english: TIPS,
    title: "Conduire une moto au Vietnam : nos conseils pour une première fois",
    date: "2026-12-25",
    metaTitle: "Conduire une moto au Vietnam : conseils | Red Lantern Bikes",
    metaDescription:
      "Première fois à moto au Vietnam ? La circulation à Saïgon, l'essence, le parking, la pluie, les crevaisons et les mots vietnamiens utiles sur la route.",
    cover: "/photos/covers/riding-tips-saigon.webp",
    trip: { href: "/fr/bikes", label: "Choisir une moto" },
    html: `<p class="lead">Vue du trottoir, la circulation de Saïgon est un mur de scooters sans un seul trou. C'est plus facile d'y rouler que ça en a l'air, une fois qu'on a compris comment ça avance. Voici nos conseils pour vos premiers mètres en sortant de la boutique, puis pour les petits soucis qu'on rencontre plus loin sur la route.</p>
<div class="answer">
<p><strong>En bref</strong></p>
<ul>
<li>Roulez doucement, à allure régulière : les autres passent autour de vous</li>
<li>Klaxonnez pour dire « je suis là »</li>
<li>Quittez la ville vers 9 h, après l'heure de pointe</li>
<li>Garez-vous là où il y a un gardien, et gardez le ticket</li>
<li>Si la moto a un problème, écrivez-nous avant que quelqu'un y touche</li>
</ul>
</div>
<ul class="chips">
<li><a href="#circulation">Circulation</a></li>
<li><a href="#essence">Essence</a></li>
<li><a href="#parking">Parking</a></li>
<li><a href="#pluie">Pluie</a></li>
<li><a href="#panne">Crevaison et panne</a></li>
<li><a href="#mots">Mots utiles</a></li>
</ul>
<h2 id="circulation">Comment ça roule à Saïgon</h2>
<p>La circulation est lente et dense, et elle contourne tout ce qui avance régulièrement. Les autres s'attendent à ce que vous continuiez à la même vitesse. Ce qui les surprend, c'est un gros coup de frein ou un écart. Gardez donc votre allure, mettez le clignotant tôt et tournez doucement. Regardez les motos devant vous et à côté de vous plus que vos rétroviseurs.</p>
<p>Les scooters restent à droite, les voitures et les camions prennent le milieu. Attendez-vous à voir des motos à contresens le long du trottoir, et des gens qui sortent d'une ruelle sans regarder.</p>
<p>Ici, klaxonner n'a rien d'impoli. Un petit coup veut dire « je suis là », et vous en entendrez beaucoup. Klaxonnez avant un virage sans visibilité et quand vous doublez.</p>
<figure>
<img src="/photos/riders/rider-9.webp" style="object-position:50% 66%" alt="Un motard casqué et une autre personne à l'entrée de la ruelle de notre boutique, 235B Nguyễn Văn Cừ" width="720" height="720" loading="lazy" decoding="async">
<figcaption>La ruelle de notre boutique. Vos premiers mètres se font au calme.</figcaption>
</figure>
<p>Pour votre première sortie, évitez les heures de pointe, en gros de 6 h à 8 h&nbsp;30 et de 17 h à 20 h. Pour un long voyage, quittez Saïgon vers 9 h.</p>
<h2 id="essence">Faire le plein</h2>
<p>Il y a des stations partout sur les grands axes. Quelqu'un vous sert : dites « đầy bình » pour un plein et payez à la pompe. Gardez des petites coupures sur vous. Au départ, nous vous dirons quelle essence prend votre moto.</p>
<p>En montagne, les stations sont plus espacées. Faites le plein dès que vous arrivez à la moitié du réservoir. En dépannage, des petites boutiques de village vendent de l'essence dans des bouteilles en plastique.</p>
<h2 id="parking">Se garer</h2>
<p>En ville, garez-vous là où il y a un gardien (cherchez « gửi xe »). On vous donne un ticket, souvent une carte numérotée, et vous payez une petite somme en repartant. Ne perdez pas le ticket : sans lui, vous ne récupérez pas la moto.</p>
<p>Quand vous réservez un hôtel ou une chambre chez l'habitant, dites que vous êtes à moto. La plupart rentrent les motos à l'intérieur ou ont un gardien la nuit. Bloquez la direction, et prenez votre casque avec vous ou attachez-le à la moto.</p>
<h2 id="pluie">Quand il pleut</h2>
<p>Dans le Sud, de mai à novembre, une averse courte et forte tombe presque tous les après-midi. Attendez 20 minutes sous un toit, comme tout le monde. Sinon, enfilez votre poncho et roulez doucement : la route glisse et l'eau cache les nids-de-poule. Pour les saisons de chaque région, lisez <a href="/fr/blog/quand-partir-vietnam-moto">quand partir au Vietnam à moto</a>.</p>
<h2 id="panne">Crevaisons et pannes</h2>
<p>Cherchez un panneau « sửa xe » (réparation de motos) ou « vá xe » (réparation de pneus). En ville, il y en a un tous les quelques centaines de mètres, et la plupart des villages en ont un aussi. Une crevaison se répare en quelques minutes.</p>
<p>Pour un problème plus sérieux, écrivez-nous sur WhatsApp avant que quelqu'un touche à la moto. Envoyez une photo ou une courte vidéo et nous vous aiderons. Vous trouverez des phrases en vietnamien à montrer au mécanicien dans <a href="/blog/news-2/what-to-say-to-a-mechanic-in-vietnam">ce guide</a> (en anglais).</p>
<blockquote><p>« Le porte-bagages a fini par casser une fois, simplement à cause de l'usure, mais il a suffi de 10 minutes de soudure dans un petit atelier et tout s'est bien passé pour le reste du voyage. »</p><cite>James Norris, qui a roulé de Saïgon à Hanoï avec nous (avis Google, traduit de l'anglais)</cite></blockquote>
<h2 id="route">Trouver son chemin</h2>
<p>Installez votre téléphone sur le support et ouvrez Google Maps. Activez « Éviter les autoroutes » et « Éviter les péages », sinon il vous envoie sur les voies rapides. Téléchargez la carte de la région avant de partir, parce que le réseau disparaît en montagne. Et ouvrez notre carte en ligne des meilleures routes, fournie avec chaque location : elle montre où rouler et où s'arrêter.</p>
<h2 id="mots">Les mots vietnamiens utiles</h2>
<div class="card">
<dl>
<dt>Sửa xe</dt><dd>Réparation de motos</dd>
<dt>Vá xe</dt><dd>Réparation de pneus</dd>
<dt>Bơm bánh xe</dt><dd>Gonfler le pneu</dd>
<dt>Đổ xăng</dt><dd>Prendre de l'essence</dd>
<dt>Đầy bình</dt><dd>Le plein</dd>
<dt>Gửi xe</dt><dd>Parking</dd>
<dt>Bao nhiêu tiền?</dt><dd>Combien ça coûte ?</dd>
<dt>Cảm ơn</dt><dd>Merci</dd>
</dl>
</div>
<h2 id="inclus">Ce qui est fourni avec la moto</h2>
<ul class="chips"><li>Un casque</li><li>Un support de téléphone</li><li>Un porte-bagages et des tendeurs</li><li>Notre carte en ligne des meilleures routes</li></ul>
<h2 id="questions">Les questions qu'on nous pose</h2>
<h3>Est-ce dangereux de rouler à moto au Vietnam ?</h3>
<p>Moins vous roulez vite, moins c'est dangereux. Portez votre casque, arrêtez-vous avant la nuit, ne roulez pas fatigué et prenez des jours de repos sur un long voyage. Vous pouvez ajouter une assurance pour la moto, à partir de 80 000 ₫ par jour (environ 3 $ US). La <a href="/fr/faq">FAQ</a> explique ce qu'elle couvre.</p>
<h3>J'ai très peu conduit. Quelle moto prendre ?</h3>
<p>Commencez par une Honda Wave Alpha 110 cc, légère et facile dans la circulation. Nous expliquons pourquoi dans <a href="/fr/blog/quelle-moto-louer-vietnam">quelle moto louer au Vietnam</a>.</p>
<h3>De quel côté roule-t-on ?</h3>
<p>À droite, comme en France.</p>
<p>Vous préparez un voyage plus long ? Notre <a href="/fr/blog/itineraire-moto-vietnam">itinéraire moto au Vietnam</a> va de quatre jours à un mois. Vous pouvez aussi nous écrire sur WhatsApp, et nous vous aiderons à choisir la moto.</p>`,
  }),
  guide({
    english: BIKES,
    title: "Quelle moto louer au Vietnam selon votre expérience",
    date: "2026-12-25",
    metaTitle: "Quelle moto louer au Vietnam ? | Red Lantern Bikes",
    metaDescription:
      "Honda Wave Alpha, XR150, CB150X ou Kawasaki Versys X300 : quelle moto louer au Vietnam selon votre expérience et votre itinéraire, avec les prix par jour et au mois.",
    cover: "/blog/best-motorbikes-to-rent-in-vietnam-2026-4.webp",
    trip: { href: "/fr/bikes", label: "Voir toutes les motos" },
    html: `<p class="lead">« Quelle moto je prends ? » C'est l'une des premières questions qu'on nous pose. La réponse dépend de votre expérience, de votre itinéraire et de vos bagages. Voici quatre motos de notre flotte, de la plus facile à la plus puissante, avec leurs prix.</p>
<div class="answer">
<p><strong>En bref</strong></p>
<ul>
<li>Vous débutez : Honda Wave Alpha 110 cc</li>
<li>Vous avez un peu d'expérience et vous voulez aussi rouler sur des pistes : Honda XR150</li>
<li>Vous partez plusieurs semaines et vous voulez du confort : Honda CB150X</li>
<li>Vous roulez souvent et vous allez jusqu'à Hanoï : Kawasaki Versys X300</li>
</ul>
</div>
<h2 id="prix">Les prix par jour</h2>
<table>
<thead><tr><th>Moto</th><th>1 à 6 jours</th><th>Dès 30 jours</th></tr></thead>
<tbody>
<tr><td><a href="#wave">Wave Alpha</a><br>Débutant</td><td>240 000 ₫ (9 $ US)</td><td>185 000 ₫ (7 $ US)</td></tr>
<tr><td><a href="#xr150">XR150</a><br>Intermédiaire</td><td>420 000 ₫ (16 $ US)</td><td>320 000 ₫ (12 $ US)</td></tr>
<tr><td><a href="#cb150x">CB150X</a><br>Expérimenté</td><td>650 000 ₫ (25 $ US)</td><td>400 000 ₫ (15 $ US)</td></tr>
<tr><td><a href="#versys">Versys X300</a><br>Expérimenté</td><td>1 200 000 ₫ (46 $ US)</td><td>900 000 ₫ (35 $ US)</td></tr>
</tbody>
</table>
<p class="small">Les montants en dollars sont arrondis. Il y a aussi des prix dès 7, 21 et 45 jours : ils sont sur la page de chaque moto.</p>
<h2 id="wave">Pour débuter : Honda Wave Alpha 110 cc</h2>
<ul class="chips"><li>Semi-automatique, 4 vitesses</li><li>Ville et long voyage en solo</li></ul>
<p>C'est la moto de tous les jours au Vietnam. Marchez dans n'importe quelle rue de Saïgon et vous en verrez des centaines. On passe les vitesses au pied, sans levier d'embrayage, et on prend vite le coup. Elle est légère, elle consomme peu, elle est très solide et tous les mécaniciens du pays savent la réparer.</p>
<p>Avec 110 cc, elle ne va pas vite, mais au Vietnam on n'a pas besoin de vitesse. Pour découvrir Saïgon ou traverser tout le pays seul avec un sac à dos, la <a href="/fr/bikes/wave-alpha-110">Wave Alpha</a> suffit.</p>
<h2 id="xr150">Pour la route et les pistes : Honda XR150</h2>
<ul class="chips"><li>Manuelle, 5 vitesses</li><li>Ville, campagne et montagne</li></ul>
<p>La <a href="/fr/bikes/honda-xr150">XR150</a> est notre moto la plus louée. Elle a un embrayage, mais elle reste facile à reprendre en main si vous savez conduire une moto et que vous n'avez pas beaucoup roulé ces derniers temps. Son moteur de 150 cc suffit pour la côte et pour toutes les routes de montagne.</p>
<p>Elle passe bien sur la terre et le gravier, donc vous pouvez quitter les grands axes pour les petites routes de campagne. Elle est assez confortable pour des journées de 200 km, et assez maniable pour la circulation de Saïgon.</p>
<h2 id="cb150x">Pour le confort : Honda CB150X</h2>
<ul class="chips"><li>Manuelle, 6 vitesses</li><li>Côte et voyage de plusieurs semaines</li></ul>
<p>Sur la <a href="/fr/bikes/honda-cb150x">CB150X</a>, on est assis bien droit derrière un pare-brise, et ça compte quand on passe la journée en selle. Son moteur 150 cc à injection est souple et régulier. Elle est stable sur les routes de la côte et à l'aise dans les cols du Centre.</p>
<p>Si vous partez deux semaines ou plus, elle vaut la différence de prix avec la XR150 : 190 000 ₫ de plus par jour pour deux semaines, 80 000 ₫ de plus par jour dès 30 jours.</p>
<h2 id="versys">Pour les longues distances : Kawasaki Versys X300</h2>
<ul class="chips"><li>Manuelle, 6 vitesses</li><li>300 cc, ABS et top-case</li></ul>
<p>La <a href="/fr/bikes/kawasaki-versys-x300">Versys X300</a> est notre plus grosse moto. C'est celle que nous conseillons pour faire Saïgon – Hanoï avec de la puissance. Elle monte sans forcer le col de Hai Van et les routes des hauts plateaux, elle reste confortable sur des journées de 300 km et elle emporte les bagages de deux semaines.</p>
<p>Prenez-la si vous roulez régulièrement depuis au moins un an.</p>
<h2 id="autres">Un scooter automatique, ou une moto pour deux</h2>
<div class="compare">
<div class="card"><h3>Vous ne voulez pas passer de vitesses</h3><p>La <a href="/fr/bikes/honda-vision-110cc">Honda Vision 110 cc</a> est légère et facile à garer, à 260 000 ₫ par jour. Les <a href="/fr/bikes/yamaha-nvx125">Yamaha NVX</a> sont à 300 000 ₫ en 125 cc et 360 000 ₫ en 155 cc.</p></div>
<div class="card"><h3>Vous partez à deux</h3><p>Prenez au moins une 125 cc. Avec des bagages, vous serez mieux sur une 150 cc, par exemple la <a href="/fr/bikes/honda-winner-x-150">Honda Winner X</a> à 360 000 ₫ par jour.</p></div>
</div>
<h2 id="reserver">Comment réserver</h2>
<p>Choisissez vos dates sur la <a href="/fr/book">page de réservation</a> : vous voyez le prix total avant d'envoyer votre demande, et la demande est gratuite. Nous confirmons par e-mail. Vous nous versez ensuite un acompte de 1 500 000 ₫ par moto (environ 58 $ US), non remboursable et déduit du prix, et vous payez le reste au départ.</p>
<p>Vous hésitez encore ? Dites-nous sur WhatsApp ce que vous avez déjà conduit, où vous voulez aller et votre budget, et nous vous dirons quelle moto prendre. La boutique est dans le 1er arrondissement de Saïgon, ouverte tous les jours. Pour vos premiers jours sur la route, lisez aussi <a href="/fr/blog/conduire-moto-vietnam-conseils">nos conseils pour une première fois</a>.</p>`,
  }),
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
<p>Pour aller jusqu'à Hanoï, partez entre fin décembre et février : vous aurez la saison sèche sur la côte du Centre et le printemps dans le Nord. Le détail mois par mois est dans notre <a href="/fr/blog/quand-partir-vietnam-moto">guide des saisons</a>.</p>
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
