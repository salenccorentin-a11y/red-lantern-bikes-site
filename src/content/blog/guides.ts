// Route guides written for the new site (not imported from the old one).
// Same shape as the imported posts, plus `trip`: where the reading-progress
// button ("Rent a bike for this trip") goes, and what it says.
//
// Draft text from November 2026: distances and times are rounded and should be
// checked by the owner against real rides.

export type Trip = { href: string; label: string };

type Guide = {
  blogSlug: string;
  postSlug: string;
  path: string;
  category: string;
  title: string;
  subtitle: string | null;
  date: string;
  metaTitle: string;
  metaDescription: string;
  cover: string;
  html: string;
  trip: Trip;
};

const guide = (g: Omit<Guide, "blogSlug" | "path" | "category">): Guide => ({
  ...g,
  blogSlug: "news-2",
  path: `/blog/news-2/${g.postSlug}`,
  category: "Route guides",
});

export const GUIDES: Guide[] = [
  guide({
    postSlug: "day-trips-from-saigon-by-motorbike",
    title: "Day Trips from Saigon by Motorbike",
    subtitle: null,
    date: "2026-12-01",
    metaTitle: "Day Trips from Saigon by Motorbike | Red Lantern Bikes",
    metaDescription:
      "Easy motorbike rides from Saigon: the Cu Chi tunnels, Can Gio's mangroves, Vung Tau, the Ho Coc coast and the city at night, with distances and tips.",
    cover: "/photos/covers/day-trips-from-saigon.webp",
    trip: { href: "/book", label: "Rent a bike for a day" },
    html: `<p class="lead">You don't need three weeks to ride in Vietnam. Pick up a bike in the morning and by lunch you can be in a mangrove forest, at the beach, or underground in the Cu Chi tunnels. Here are the best rides from our shop in District 1, from one evening to two days.</p>
<div class="answer">
<p><strong>The short answer</strong></p>
<ul>
<li>One evening: Saigon at night, about 25 km</li>
<li>Nature close to town: Can Gio, about 60 km each way</li>
<li>History: the Cu Chi tunnels, about 70 km each way</li>
<li>The beach: Vung Tau, about 100 km each way</li>
<li>Two days: the Ho Coc coast, about 130 km each way</li>
</ul>
</div>
<h2>How far each ride is from District 1</h2>
<ul class="bars">
<li style="--w:19%"><span>Saigon at night</span><b>about 25 km</b></li>
<li style="--w:46%"><span>Can Gio</span><b>about 60 km</b></li>
<li style="--w:54%"><span>Cu Chi tunnels</span><b>about 70 km</b></li>
<li style="--w:65%"><span>Ben Tre</span><b>about 85 km</b></li>
<li style="--w:77%"><span>Vung Tau</span><b>about 100 km</b></li>
<li style="--w:100%"><span>Ho Coc</span><b>about 130 km</b></li>
</ul>
<p class="small">One way, rounded. Google Maps has no motorbike mode, so turn on "avoid highways" and "avoid tolls" before you follow it.</p>
<h2>The rides</h2>
<ol class="stops">
<li>
<h3>Saigon at night</h3>
<ul class="chips"><li>One evening</li><li>about 25 km</li><li>Any bike</li></ul>
<p>Go out after dark, when it cools down. Cross the river to Thu Thiem through the tunnel, come back over the bridge for the skyline, then ride up to Landmark 81 and back along the river. Finish with a late dinner in District 4, just across the canal from our shop.</p>
</li>
<li>
<h3>Can Gio mangroves</h3>
<ul class="chips"><li>Full day</li><li>about 60 km</li><li>Flat, one short ferry</li></ul>
<p>Ride south through Nha Be and cross by ferry at Binh Khanh. From there the road runs straight through the mangrove forest, with hardly a building on it. Stop at the monkey forest (the monkeys will grab anything you leave on the bike) or take a boat into the swamp, then carry on to the beach and the seafood market at the end of the road.</p>
</li>
<li>
<h3>The Cu Chi tunnels</h3>
<ul class="chips"><li>Half a day</li><li>about 70 km</li><li>Busy road out</li></ul>
<p>Ben Dinh is the site most visitors see. Ben Duoc, a bit further on, is quieter. Leave by 7am, because the first hour out of the city is the busiest part of the ride. You can crawl through a short stretch of tunnel, and it's narrower than you'd think.</p>
</li>
<li>
<h3>Ben Tre and the Mekong</h3>
<ul class="chips"><li>Long day, or stay a night</li><li>about 85 km</li><li>Flat</li></ul>
<p>Coconut palms, canals and little bridges, south-west of the city. You can do it in a day, but it's better with a night in a homestay. It's the first day of our <a href="/blog/news-2/mekong-delta-by-motorbike">Mekong Delta loop</a>.</p>
</li>
<li>
<h3>Vung Tau</h3>
<ul class="chips"><li>Full day</li><li>about 100 km</li><li>Coast</li></ul>
<p>Saigon's weekend beach. The road out is busy with trucks for most of the way. Once you're there, climb the steps to the Christ statue for the view, ride around the cape and eat seafood at Back Beach. Head home by mid-afternoon so you're not on the main road after dark.</p>
</li>
<li>
<h3>Long Hai to Ho Coc</h3>
<ul class="chips"><li>Two days</li><li>about 130 km</li><li>Coast road</li></ul>
<p>Past Vung Tau the coast gets quieter. The road from Long Hai through Ho Tram to Ho Coc runs between the sea and the forest, and the beaches are emptier, especially on weekdays. It's too far for a comfortable day, so stay a night and ride back in the morning.</p>
</li>
</ol>
<h2>Which bike for a day out?</h2>
<div class="compare">
<div class="card">
<h3>In the city, or riding alone</h3>
<p>A <a href="/bikes/wave-alpha-110">Honda Wave Alpha 110cc</a> is light and easy in traffic, and it's our cheapest bike at 240,000₫ a day.</p>
</div>
<div class="card">
<h3>Two people, or the coast</h3>
<p>A <a href="/bikes/honda-winner-x-150">Honda Winner X 150</a> has more power for the road to Vung Tau, at 360,000₫ a day.</p>
</div>
</div>
<p>Staying a week? From 7 days our weekly price applies to every day, so a bike for the whole stay can cost less than you'd think. <a href="/blog/news-2/best-motorbikes-to-rent-in-vietnam-2026-4">Compare all our bikes</a>.</p>
<h2>Getting out of Saigon</h2>
<p>The first hour is the hardest part of every ride on this page. Leave around 6 or 7am, before the traffic builds, and try to be back before the evening rush, roughly 5 to 7pm.</p>
<div class="tip"><p>Pack a rain poncho from May to November. Keep the parking ticket when you leave the bike at a sight. And if the bike has a problem, message us on WhatsApp before anyone works on it.</p></div>
<h2>Questions people ask</h2>
<h3>Can I rent a motorbike for just one day?</h3>
<p>Yes. We count whole days, so a bike picked up and returned on the same day is one day.</p>
<h3>Can you bring the bike to my hotel?</h3>
<p>Yes, for free in District 1 and the areas close to it.</p>
<h3>What comes with the bike?</h3>
<p>A helmet, a phone holder, a luggage rack and straps, and our online map of the best roads to ride in Vietnam.</p>
<p>Message us on WhatsApp with your day and we'll have a bike ready.</p>`,
  }),
  guide({
    postSlug: "mekong-delta-by-motorbike",
    title: "The Mekong Delta by Motorbike: A Loop from Saigon",
    subtitle: null,
    date: "2026-11-27",
    metaTitle: "Mekong Delta by Motorbike from Saigon | Red Lantern Bikes",
    metaDescription:
      "A 3 to 5 day motorbike loop from Saigon through the Mekong Delta: Ben Tre's coconut roads, Can Tho's floating market and Chau Doc. Flat roads, fine on any bike.",
    cover: "/photos/mekong-canal.webp",
    trip: { href: "/book", label: "Rent a bike for this trip" },
    html: `<p class="lead">Coconut palms over the road, wooden boats on brown water and a floating market at sunrise. The Mekong Delta is the easiest big ride you can do from Saigon, and it starts at our shop door.</p>
<ul class="chips">
<li><strong>3 days</strong> · about 350 km</li>
<li><strong>5 days</strong> · about 600 km</li>
<li>Flat roads, fine on any bike</li>
<li>Best from December to April</li>
<li>Back in Saigon, no one-way fee</li>
</ul>
<p>Distances here are approximate. Google Maps has no motorbike mode, so turn on "avoid highways" and "avoid tolls" before you follow it.</p>
<figure>
<img src="/photos/saigon-city.webp" alt="A rider on a Honda scooter at a junction in front of Ben Thanh Market, Saigon" width="1080" height="1440" loading="lazy" decoding="async">
<figcaption>Leave Saigon early, before the traffic builds.</figcaption>
</figure>
<h2>The loop, day by day</h2>
<ol class="stops">
<li>
<h3>Saigon to Ben Tre</h3>
<ul class="chips"><li>Day 1</li><li>about 85 km</li></ul>
<p>Ride south-west through My Tho and cross the Mekong into Ben Tre, the coconut province. The small roads between the canals are the best part of the day, with palms, little bridges and hardly any cars. Sleep in a homestay out on the islands rather than in town.</p>
</li>
<li>
<h3>Ben Tre to Can Tho</h3>
<ul class="chips"><li>Day 2</li><li>about 100 km</li></ul>
<p>Ride to Vinh Long and cross to An Binh island for its orchards and a long lunch, then carry on to Can Tho, the biggest city in the Delta.</p>
</li>
<li>
<h3>Cai Rang floating market</h3>
<ul class="chips"><li>Day 3</li><li>about 170 km back to Saigon</li></ul>
<p>The market is busiest early in the morning, so book a boat for around sunrise. On a three-day trip, ride back to Saigon after breakfast. It's a long day, but an easy one.</p>
</li>
<li>
<h3>Can Tho to Chau Doc</h3>
<ul class="chips"><li>Day 4</li><li>about 120 km</li></ul>
<p>Keep heading west towards the Cambodian border. Take a boat through the Tra Su flooded forest, about 30 km out of Chau Doc, which is at its wettest in the flood season, roughly September to November. Finish the day on Sam Mountain for the sunset.</p>
</li>
<li>
<h3>Chau Doc back to Saigon</h3>
<ul class="chips"><li>Day 5</li><li>about 250 km</li></ul>
<p>A big day on a small bike. You can split it with a night in Sa Dec or Can Tho.</p>
</li>
</ol>
<h2>When to go</h2>
<p>December to April is the dry season in the South and the best time for this loop. From May to November it rains most afternoons, usually hard and short. Pack a rain poncho whatever the month.</p>
<h2>Which bike?</h2>
<div class="compare">
<div class="card">
<h3>Riding alone</h3>
<p>A <a href="/bikes/wave-alpha-110">Honda Wave Alpha 110cc</a> is plenty on these flat roads, and it's our cheapest bike at 240,000₫ a day.</p>
</div>
<div class="card">
<h3>Two people with bags</h3>
<p>A 150cc such as the <a href="/bikes/honda-winner-x-150">Honda Winner X</a> is more comfortable two-up.</p>
</div>
</div>
<p>Any bike in our fleet can ride the Delta, and our weekly price applies from 7 days if you'd like to take it slow.</p>
<div class="tip"><p>Ride in daylight: canal roads are narrow and dark at night. Slow down in the villages, where kids, dogs and chickens share the road with you. And if the bike has a problem, message us on WhatsApp before anyone works on it.</p></div>`,
  }),
  guide({
    postSlug: "best-time-to-ride-vietnam-by-motorbike",
    title: "The Best Time to Ride Vietnam by Motorbike",
    subtitle: null,
    date: "2026-11-23",
    metaTitle: "Best Time to Ride Vietnam by Motorbike | Red Lantern Bikes",
    metaDescription:
      "When to ride the South, the central coast and the North of Vietnam by motorbike, with a month-by-month season calendar, and when to set off on a Saigon to Hanoi trip.",
    cover: "/photos/versys-dirt-road.webp",
    trip: { href: "/one-way", label: "See one-way trips" },
    html: `<p class="lead">In January you can be sweating in Saigon while riders in Ha Giang pull on every layer they packed. Vietnam is long and thin, and its three regions keep their own seasons. There's no best month for the whole country, but there's a best month for where you're going.</p>
<div class="answer">
<p><strong>The short answer</strong></p>
<ul>
<li>The South: December to April</li>
<li>The central coast: February to August</li>
<li>The North: October, November, March and April</li>
<li>Saigon to Hanoi in one trip: leave Saigon between late December and February</li>
</ul>
</div>
<h2>Vietnam's seasons at a glance</h2>
<div class="seasons">
<table>
<thead><tr><th></th><th>J</th><th>F</th><th>M</th><th>A</th><th>M</th><th>J</th><th>J</th><th>A</th><th>S</th><th>O</th><th>N</th><th>D</th></tr></thead>
<tbody>
<tr><th>South</th><td class="b">Best</td><td class="b">Best</td><td class="b">Best</td><td class="b">Best</td><td class="o">Mixed</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="o">Mixed</td><td class="b">Best</td></tr>
<tr><th>Centre</th><td class="o">Mixed</td><td class="b">Best</td><td class="b">Best</td><td class="b">Best</td><td class="b">Best</td><td class="o">Very hot</td><td class="o">Very hot</td><td class="o">Very hot</td><td class="o">Mixed</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="r">Rainy</td></tr>
<tr><th>North</th><td class="c">Cold</td><td class="c">Cold</td><td class="b">Best</td><td class="b">Best</td><td class="o">Mixed</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="r">Rainy</td><td class="o">Mixed</td><td class="b">Best</td><td class="b">Best</td><td class="c">Cold</td></tr>
</tbody>
</table>
</div>
<ul class="legend"><li class="b">Best</li><li class="o">Mixed or very hot</li><li class="r">Rainy</li><li class="c">Cold</li></ul>
<p class="small">A rough guide: the weather changes from year to year.</p>
<h2>The South: Saigon, the Mekong Delta, Da Lat</h2>
<p>December to April is the dry season, sunny every day and hottest in March and April. From May to November it's the rainy season: most days bring a short, heavy shower in the afternoon, and then it clears. Da Lat is up in the highlands, so it's cool all year and cold at night. Bring a warm layer even in the dry season.</p>
<p>For a short ride from Saigon, see our <a href="/blog/news-2/mekong-delta-by-motorbike">Mekong Delta loop</a>.</p>
<h2>The central coast: Nha Trang, Hoi An, Hue</h2>
<p>The centre gets its rain later than the rest of the country, from about September to December, heaviest in October and November. That's also when storms and floods hit the coast, so check the forecast before you ride a mountain pass. From February to August it's mostly dry, and very hot in the summer months. The Hai Van Pass between Da Nang and Hue is often in the clouds in winter.</p>
<figure>
<img src="/photos/mountain-sunset.webp" alt="A rider on a loaded adventure motorbike above a valley at sunset" width="1500" height="2000" loading="lazy" decoding="async">
<figcaption>Dry season evenings in the hills.</figcaption>
</figure>
<h2>The North: Hanoi, Ninh Binh, Ha Giang</h2>
<p>October and November are the favourite months, with clear skies and the harvest in the mountains. From December to February it's cold and drizzly in Hanoi and colder in the mountains, with fog on the passes. March and April bring spring, the best time to arrive from the south. From May to September it's hot and wet, and heavy rain in the mountains brings landslides.</p>
<p>More on the far north in our <a href="/blog/news-2/ha-giang-loop-by-motorbike">Ha Giang loop guide</a>.</p>
<figure>
<img src="/photos/river-crossing.webp" alt="A rider loading a dirt bike onto a small river ferry on a misty morning" width="1200" height="1600" loading="lazy" decoding="async">
<figcaption>Cool, misty mornings in the mountains.</figcaption>
</figure>
<h2>When to leave Saigon for Hanoi</h2>
<p>Most riders take 21 to 30 days from Saigon to Hanoi. Leaving Saigon between late December and February usually gets you to the central coast after the rains and to the North as spring starts.</p>
<p>Leave in November and you'll probably meet rain on the central coast, and the North will be getting cold when you arrive. Pack a warm jacket and give yourself a few spare days.</p>
<blockquote><p>"In total, I covered 3,100 km along incredible coastal roads and through the mountains inland."</p><cite>Антон Старовойтов, Google review</cite></blockquote>
<div class="tip"><p>Watch out for Tết, the Lunar New Year, in late January or February. Many shops and guesthouses close for a few days, buses and trains are full, and prices go up. Plan to stay put somewhere nice for those days.</p></div>
<p>Our <a href="/one-way">one-way trips</a> page has the route and the drop-offs in Da Nang and Hanoi. For the ride itself, see our <a href="/blog/news-2/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3">Saigon to Hanoi route guide</a>.</p>
<h2>Pack for every month</h2>
<ul class="chips"><li>A rain poncho that fits over your backpack</li><li>A warm layer for Da Lat, the passes and the North</li><li>Sunscreen</li><li>A buff for the dust</li></ul>
<p>Every rental comes with a helmet, a phone holder, a luggage rack and straps, and our online map of the best roads to ride in Vietnam. Message us on WhatsApp with your dates and we'll help you pick a bike.</p>`,
  }),
  guide({
    postSlug: "saigon-to-da-nang-by-motorbike-route-guide",
    title: "Saigon to Da Nang by Motorbike: Route Guide",
    subtitle: null,
    date: "2026-11-07",
    metaTitle: "Saigon to Da Nang by Motorbike – Route Guide | Red Lantern Bikes",
    metaDescription:
      "Ride from Saigon to Da Nang in 10 to 14 days: Da Lat's highlands, Nha Trang, the central coast and Hoi An. Route, stops, best season and which bike to rent one-way.",
    cover: "/photos/beach.webp",
    trip: { href: "/book?dropoff=DA_NANG", label: "Rent a bike for this trip" },
    html: `<p>Saigon to Da Nang is the first half of the classic north-south ride, and for many travellers it's the better half to do on two wheels: cool highlands, long empty beaches and the old town of Hoi An, all in about 1,000 kilometres. Take 10 to 14 days and you'll have time to stop, swim and get lost a little.</p>
<p>You pick the bike up at our shop in District 1 and leave it at our drop-off point in Da Nang. We bring it home, so you don't ride back.</p>
<h2>The route at a glance</h2>
<ul>
<li><strong>Saigon to Da Lat:</strong> about 300 km, through Bao Loc's tea and coffee country and up into the highlands.</li>
<li><strong>Da Lat to Nha Trang:</strong> about 135 km over the Khanh Le pass, one of the best descents in the south.</li>
<li><strong>Nha Trang to Quy Nhon:</strong> about 220 km along the coast, with quiet bays and fishing villages.</li>
<li><strong>Quy Nhon to Hoi An:</strong> about 300 km, best split in two days via Quang Ngai.</li>
<li><strong>Hoi An to Da Nang:</strong> about 30 km along the beach road.</li>
</ul>
<h2>Saigon to Da Lat (days 1 to 3)</h2>
<p>Leave Saigon early: the first hour out of the city is the hardest riding of the whole trip. Once past Dong Nai, the road climbs gently through rubber plantations and then the tea and coffee farms around Bao Loc, a good place to stop for the night if you don't want a long first day.</p>
<p>Da Lat sits at about 1,500 metres. Nights are cool, so pack a warm layer. Give yourself at least a full day here for the waterfalls, the lake, the coffee farms and the night market.</p>
<h2>Da Lat to Nha Trang (days 4 to 6)</h2>
<p>The road from Da Lat down to Nha Trang drops from pine forest to the sea in a couple of hours, through the curves of the Khanh Le pass. Ride it in the morning, when the clouds are lower and the traffic lighter. Nha Trang is busy, but the beaches just north of town are quieter.</p>
<h2>The central coast to Quy Nhon (days 7 and 8)</h2>
<p>North of Nha Trang the coast opens up: long beaches, lagoons and headlands. Quy Nhon is a relaxed city with good seafood and far fewer visitors than Nha Trang, a good place for a rest day.</p>
<h2>Quy Nhon to Hoi An and Da Nang (days 9 to 12)</h2>
<p>The last stretch runs through rice fields and fishing towns to Hoi An, whose old town is worth at least two nights. From there it's a short, flat ride up the beach road to Da Nang, where you drop the bike. If you still have time, ride the Hai Van Pass north of Da Nang as a day trip before you hand it back.</p>
<h2>When to go</h2>
<p>The central coast has its rainy season from around September to December, with the risk of storms in October and November. From January to August the weather is usually drier. The highlands around Da Lat get afternoon rain from about May to October, but mornings are often clear.</p>
<h2>Which bike?</h2>
<p>The roads are paved the whole way. A <a href="/bikes/honda-xr150">Honda XR150</a> or <a href="/bikes/honda-cb150x">CB150X</a> is comfortable for luggage and the mountain passes; a <a href="/bikes/honda-winner-x-150">Honda Winner X</a> is lighter and quick on the coast road. If you've never ridden a manual, the <a href="/bikes/wave-alpha-110">Honda Wave Alpha</a> is easy to learn on, just slower on the climbs.</p>
<h2>Good to know</h2>
<ul>
<li>One-way rentals to Da Nang are at least 7 days. The one-way fee depends on the bike and is shown when you book.</li>
<li>Every rental includes a helmet, phone holder, luggage rack and roadside help by WhatsApp, wherever you are.</li>
</ul>`,
  }),
  guide({
    postSlug: "saigon-to-da-lat-by-motorbike",
    title: "Saigon to Da Lat by Motorbike: A Highland Loop",
    subtitle: null,
    date: "2026-11-06",
    metaTitle: "Saigon to Da Lat by Motorbike – Highland Loop | Red Lantern Bikes",
    metaDescription:
      "A 4 to 6 day motorbike loop from Saigon to Da Lat and back by the coast: tea country, pine forests, waterfalls and the beaches of Mui Ne. Route, tips and which bike to rent.",
    cover: "/photos/mountain-sunset.webp",
    trip: { href: "/book", label: "Rent a bike for this trip" },
    html: `<p>If you have less than a week, a loop from Saigon up to Da Lat and back along the coast is the best short ride in the south. You climb from the heat of the city into cool pine forest, then come down to the sea and ride home past fishing villages and sand dunes. Four to six days is enough; there's no need to ride far each day.</p>
<p>It's a round trip, so you pick up and return the bike at our shop in District 1.</p>
<h2>The loop</h2>
<ul>
<li><strong>Saigon to Da Lat:</strong> about 300 km, via Bao Loc's tea and coffee farms.</li>
<li><strong>Da Lat to Mui Ne:</strong> about 160 km, down from the highlands to the coast.</li>
<li><strong>Mui Ne to Saigon:</strong> about 220 km, along the coast and back into the city.</li>
</ul>
<h2>Up to Da Lat</h2>
<p>Start early to get out of the city before the traffic builds. The road is busy for the first hour, then calmer as it climbs. Bao Loc, about halfway, has tea hills and waterfalls and makes a good overnight stop if you'd rather not ride the whole way in one day.</p>
<h2>In Da Lat</h2>
<p>Da Lat is cool all year, so bring a jacket for the evenings. Spend a day or two riding out to the waterfalls and coffee farms around the city, or up towards Langbiang mountain for the views. The roads around town are hilly but well paved.</p>
<h2>Down to the coast</h2>
<p>The descent from the highlands to Mui Ne is long and winding, with big views on clear mornings. Mui Ne is known for its red and white sand dunes and its wind, and is an easy place to stop for a night or two.</p>
<h2>Back to Saigon</h2>
<p>The ride back follows the coast for a while, then heads inland to the city. Plan to arrive in daylight and avoid the evening rush hour.</p>
<h2>When to go</h2>
<p>From about December to April the weather is usually dry. From May to October, expect short, heavy afternoon showers, especially in the highlands, so ride in the mornings.</p>
<h2>Which bike?</h2>
<p>Any of our bikes can do this loop. For two people or lots of luggage, a 150cc such as the <a href="/bikes/honda-xr150">Honda XR150</a> or <a href="/bikes/honda-winner-x-150">Winner X</a> makes the climbs easier. Our weekly price applies from 7 days, if you'd like to take your time.</p>`,
  }),
  guide({
    postSlug: "ha-giang-loop-by-motorbike",
    title: "The Ha Giang Loop by Motorbike",
    subtitle: null,
    date: "2026-11-05",
    metaTitle: "The Ha Giang Loop by Motorbike – Guide | Red Lantern Bikes",
    metaDescription:
      "The Ha Giang loop in Vietnam's far north: Heaven's Gate, the Dong Van karst plateau and the Ma Pi Leng pass. Route, best season, safety and how to fit it into a Saigon to Hanoi ride.",
    cover: "/photos/river-crossing.webp",
    trip: { href: "/contact", label: "Ask us about this trip" },
    html: `<p class="lead">The Ha Giang loop is the most spectacular ride in Vietnam: a few days of switchbacks, limestone peaks and deep river canyons right up against the Chinese border. It's a loop of roughly 350 kilometres from Ha Giang town, and most riders take three or four days.</p>
<ul class="chips">
<li><strong>3 to 4 days</strong> · about 350 km</li>
<li>Steep, paved mountain roads</li>
<li>Best from September to November</li>
<li>About 300 km north of Hanoi</li>
</ul>
<p>Ha Giang is about 300 km north of Hanoi, past the end of our usual Saigon to Hanoi route. If you'd like to add it to a long ride north, message us and we'll help you plan the dates, the route and the drop-off.</p>
<p>Distances here are approximate. Google Maps has no motorbike mode, so turn on "avoid highways" and "avoid tolls" before you follow it.</p>
<h2>Getting to Ha Giang</h2>
<p>From Hanoi it's a full day on the bike, or a night on a sleeper bus. If you're riding up from Saigon on one of our bikes, tell us before you leave Hanoi so we can sort out where the bike ends its trip. If you'd rather not ride the loop yourself, take the bus up and ride with a local driver from Ha Giang town.</p>
<h2>The loop, day by day</h2>
<ol class="stops">
<li>
<h3>Ha Giang town to Yen Minh</h3>
<ul class="chips"><li>Day 1</li><li>about 100 km</li></ul>
<p>Leave town on road 4C and climb the Bac Sum pass. At Quan Ba, stop at Heaven's Gate for your first big view over the karst, and look down on the two round hills locals call the Fairy Bosom. Then the road drops through pine forest to Yen Minh.</p>
</li>
<li>
<h3>Yen Minh to Dong Van</h3>
<ul class="chips"><li>Day 2</li><li>about 90 km with the detours</li></ul>
<p>Climb the Tham Ma pass onto the Dong Van karst plateau, a UNESCO Global Geopark. Turn off to see the Hmong King's palace at Sa Phin, then ride up to the Lung Cu flag tower, close to the northernmost point of Vietnam. Sleep in Dong Van and walk its old quarter in the evening.</p>
</li>
<li>
<h3>Dong Van to Meo Vac</h3>
<ul class="chips"><li>Day 3</li><li>about 25 km</li></ul>
<p>A short ride, so take it slowly. This is the Ma Pi Leng pass, high above the Nho Que river and the Tu San canyon, and the most famous stretch of the loop. Stop only where there's room off the road. With a free afternoon, take a boat on the river below.</p>
</li>
<li>
<h3>Meo Vac back to Ha Giang</h3>
<ul class="chips"><li>Day 4</li><li>about 160 km</li></ul>
<p>The quick way back goes through Yen Minh. The road through Du Gia is quieter and rougher in places, with rice terraces and a waterfall to swim in. Add a night in Du Gia and it becomes a five-day loop.</p>
</li>
</ol>
<p>Dong Van and Meo Vac both have a market on Sunday mornings, when people from the villages come down to trade. Plan your days so you wake up in one of them on a Sunday.</p>
<h2>When to go</h2>
<p>Autumn, from about September to November, is the favourite season: clear skies, rice terraces turning gold and, in October and November, pink buckwheat flowers. Spring is also good. Winter can be cold and foggy, and summer brings heavy rain and the risk of landslides.</p>
<h2>Is it for you?</h2>
<p>The roads are paved but steep, narrow and full of hairpins, with trucks and buses on blind corners. It's a ride for people already comfortable on a manual motorbike in the mountains. If you're not, local guides and drivers in Ha Giang offer the loop on the back of their bike.</p>
<ul>
<li>Don't ride after dark, and allow extra time for fog and roadworks.</li>
<li>Pack warm, waterproof layers whatever the season.</li>
</ul>
<h2>Good to know</h2>
<ul>
<li>Fill up in the towns. Petrol stations are few and far between on the passes.</li>
<li>Bring cash. Away from Ha Giang town, most homestays and small shops only take cash.</li>
<li>The rules for foreigners in the border area change from time to time. Ask at your homestay in Ha Giang town before you set off.</li>
<li>October and November are the busiest months, so book your beds a day or two ahead.</li>
</ul>
<h2>Which bike?</h2>
<p>A dual-sport such as the <a href="/bikes/honda-xr150">Honda XR150</a> is ideal for the climbs, loose patches and roadworks. The <a href="/bikes/honda-cb150x">Honda CB150X</a> is more comfortable for long days with luggage. Tell us your plans and we'll suggest the right bike.</p>
<div class="tip"><p>Coming from the south? Our <a href="/blog/news-2/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3">Saigon to Hanoi route guide</a> covers the ride up, and our <a href="/blog/news-2/best-time-to-ride-vietnam-by-motorbike">season guide</a> helps you time it for the North.</p></div>`,
  }),
];
