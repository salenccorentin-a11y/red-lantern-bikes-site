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
    postSlug: "what-to-say-to-a-mechanic-in-vietnam",
    title: "What to Say to a Mechanic in Vietnam",
    subtitle: null,
    date: "2026-12-17",
    metaTitle: "What to Say to a Mechanic in Vietnam | Red Lantern Bikes",
    metaDescription:
      "Vietnamese sentences to show a motorbike mechanic: flat tyre, oil change, weak brakes, a bike that won't start. Plus how to find a repair shop on the road.",
    cover: "/photos/covers/mechanic-street.webp",
    trip: { href: "/bikes", label: "Choose your bike" },
    html: `<p class="lead">There's a motorbike mechanic in nearly every town in Vietnam, and most of them can get you going again. The harder part is explaining what's wrong. Open this page, find your problem, and show the Vietnamese sentence on your screen.</p>
<div class="answer">
<p><strong>The short answer</strong></p>
<ul>
<li>Look for a sign saying "sửa xe" (motorbike repairs) or "vá xe" (tyre repairs)</li>
<li>Show the sentence on your phone, then point at the problem</li>
<li>Ask the price before the work starts: "Bao nhiêu tiền?"</li>
<li>If you're renting, message the shop before anyone works on the bike</li>
</ul>
</div>
<ul class="chips">
<li><a href="#tyre">Flat tyre</a></li>
<li><a href="#start">Won't start</a></li>
<li><a href="#engine">Engine</a></li>
<li><a href="#brakes">Brakes</a></li>
<li><a href="#oil">Oil change</a></li>
<li><a href="#fall">After a fall</a></li>
<li><a href="#price">Price</a></li>
</ul>
<h2 id="find">Finding a repair shop</h2>
<p>In towns there's one every few hundred metres, and most villages have one too. Some are a proper garage. Others are a man with a toolbox and an air hose on the pavement, like the one in the photo at the top.</p>
<figure>
<img src="/photos/repair-shop-night.webp" alt="Two men working on a Yamaha at night outside a repair shop with a sửa chữa sign" width="1200" height="767" loading="lazy" decoding="async">
<figcaption>"Sửa chữa" on the sign means repairs. This one was still working after dark.</figcaption>
</figure>
<h2 id="tyre">You have a flat tyre</h2>
<dl class="say">
<dt lang="vi">Vá xe giúp tôi.</dt><dd>Please fix my flat tyre.</dd>
</dl>
<p>A puncture is fixed in a few minutes. If you can, push the bike there instead of riding it flat: that ruins the tyre and the wheel.</p>
<h2 id="start">The bike won't start, or keeps stopping</h2>
<dl class="say">
<dt lang="vi">Xe không nổ máy.</dt><dd>The bike won't start.</dd>
<dt lang="vi">Xe hay bị tắt máy.</dt><dd>The engine keeps cutting out.</dd>
</dl>
<p>Before you look for help, check the three things everyone forgets: the red kill switch on the right handlebar, the side stand, and the petrol.</p>
<h2 id="engine">Something is wrong with the engine</h2>
<dl class="say">
<dt lang="vi">Xe chạy yếu, không bốc.</dt><dd>The bike has lost power.</dd>
<dt lang="vi">Máy có tiếng kêu lạ.</dt><dd>The engine makes a strange noise.</dd>
<dt lang="vi">Máy bị nóng quá.</dt><dd>The engine is overheating.</dd>
<dt lang="vi">Xe bị chảy nhớt.</dt><dd>The bike is leaking oil.</dd>
<dt lang="vi">Côn bị trượt.</dt><dd>The clutch is slipping.</dd>
</dl>
<p>If it's overheating or leaking oil, stop and switch off first. Take a short video with the sound on while the problem is happening. It helps the mechanic, and it helps us if you're on one of our bikes.</p>
<h2 id="brakes">The brakes are weak, or the bike wobbles</h2>
<dl class="say">
<dt lang="vi">Thắng không ăn. Kiểm tra thắng giúp tôi.</dt><dd>The brakes are weak. Please check them.</dd>
<dt lang="vi">Xe bị lắc. Kiểm tra bánh xe giúp tôi.</dt><dd>The bike wobbles. Please check the wheels.</dd>
</dl>
<h2 id="oil">You need an oil change</h2>
<dl class="say">
<dt lang="vi">Làm ơn thay nhớt giúp tôi.</dt><dd>Please change the oil.</dd>
<dt lang="vi">Tăng sên nếu bị chùng, vệ sinh sên và thêm nhớt vào sên giúp tôi.</dt><dd>Please tighten the chain if it's loose, clean it and oil it.</dd>
</dl>
<p>On a long trip you'll need this more than any other sentence. We ask our riders to change the oil every 800 km, and every 2,500 km on the Honda CB150X and the Kawasaki Versys, which run on Motul 7100. Oil is cheap in Vietnam, and fresh oil is safer for the engine when you ride every day.</p>
<p>How much oil to pour depends on the bike. On ours it's 1 litre, except the Honda XR150 (1.1 litres), the Suzuki GSX-R150 (1.3 litres) and the Kawasaki Versys (2.2 litres). On another shop's bike, ask before you leave. Have the chain done at the same stop. Scooters don't have one, so skip the second sentence if you ride a Vision or an NVX.</p>
<h2 id="fall">After a fall or a flooded road</h2>
<dl class="say">
<dt lang="vi">Xe bị ngã. Kiểm tra giúp tôi.</dt><dd>The bike fell over. Please check it.</dd>
<dt lang="vi">Xe bị ngập nước. Đừng nổ máy.</dt><dd>The bike was in flood water. Don't start it.</dd>
</dl>
<p>A bike that stalled in deep water shouldn't be started again until someone has looked at it. Push it to dry ground first.</p>
<h2 id="price">Before they start, and when you pay</h2>
<dl class="say">
<dt lang="vi">Bao nhiêu tiền?</dt><dd>How much is it?</dd>
<dt lang="vi">Chờ chút, tôi gọi cho chủ xe trước.</dt><dd>Wait a moment, I'm calling the bike's owner first.</dd>
<dt lang="vi">Cảm ơn anh.</dt><dd>Thank you (to a man).</dd>
</dl>
<p>Ask the mechanic to type the price on a phone, so nobody mixes up the zeros. Carry cash.</p>
<p>On one of our bikes, message us on WhatsApp before the repair starts, with a photo or a short video. We'll talk you through it.</p>
<h2 id="guide">The guide that comes with our bikes</h2>
<figure>
<img src="/photos/workshop/honda-xr150.webp" class="drawing" alt="3D drawing of a Honda XR150 taken apart" width="1000" height="840" loading="lazy" decoding="async">
<figcaption>The Honda XR150, taken apart in our guide.</figcaption>
</figure>
<p>When you rent from us, you get a guide to your own bike on your phone. You can take the bike apart in 3D and see what each part does, look up a problem, and show the mechanic these sentences in big letters. Once you've opened it, it works without internet too.</p>
<p>There's a version for each model, from the <a href="/bikes/wave-alpha-110">Honda Wave Alpha</a> to the <a href="/bikes/honda-xr150">Honda XR150</a> and the <a href="/bikes/kawasaki-versys-x300">Kawasaki Versys X300</a>.</p>
<h2 id="questions">Questions people ask</h2>
<h3>Do mechanics in Vietnam speak English?</h3>
<p>Some do in the big cities and the tourist towns. On the road between them, expect Vietnamese only. Showing the words works better than saying them, because the same word said in a different tone can mean something else.</p>
<h3>Can I use Google Translate instead?</h3>
<p>Yes, for anything that isn't on this page. Type short sentences with one problem in each. Download Vietnamese in the app before you leave, so it works without signal.</p>
<h3>What if I break down far from a town?</h3>
<p>Ask whoever is around: people usually know who fixes bikes nearby. If you're on one of our bikes, send us your location on WhatsApp and we'll help you from there, anywhere in Vietnam.</p>
<p>More for your first days on the road in our <a href="/blog/news-2/riding-a-motorbike-in-vietnam-tips">tips for riding a motorbike in Vietnam</a>.</p>`,
  }),
  guide({
    postSlug: "vietnam-motorbike-itinerary",
    title: "Vietnam Motorbike Itinerary: 1, 2, 3 or 4 Weeks",
    subtitle: null,
    date: "2026-12-08",
    metaTitle: "Vietnam Motorbike Itinerary: 1 to 4 Weeks | Red Lantern Bikes",
    metaDescription:
      "How long you need to ride Vietnam by motorbike, with routes from Saigon for 4 days, 2 weeks and a month, how far to ride each day, and what the rental costs.",
    cover: "/photos/covers/vietnam-itinerary.webp",
    trip: { href: "/one-way", label: "See one-way trips" },
    html: `<p class="lead">Most riders plan a Vietnam trip backwards. They know how many days they have, and they want to know how far that gets them. Here's a route for every trip length, from four days to a month, all starting at our shop in Saigon.</p>
<div class="answer">
<p><strong>The short answer</strong></p>
<ul>
<li>4 to 6 days: up to Da Lat and back along the coast</li>
<li>10 to 14 days: Saigon to Da Nang, one way</li>
<li>21 to 30 days: Saigon to Hanoi, one way</li>
<li>More than a month: add the Ha Giang loop in the far north</li>
<li>On a small bike, plan about 150 to 200 km a day and a rest day every four or five days</li>
</ul>
</div>
<ul class="chips">
<li><a href="#loop">4 to 6 days</a></li>
<li><a href="#da-nang">2 weeks</a></li>
<li><a href="#hanoi">3 to 4 weeks</a></li>
<li><a href="#more">5 weeks or more</a></li>
</ul>
<h2 id="per-day">How far can you ride in a day?</h2>
<p>Less than Google Maps says. Its times are for cars on the expressways, and you'll be on the old roads, on a smaller engine, stopping for photos, coffee and lunch. Double the time it gives you and you'll be close.</p>
<p>On the main roads of the South, 150 to 200 km makes a full but relaxed day. In the mountains, 100 km can take you until the afternoon. Stop before dark: a day that ends at 4pm leaves time to find a room, park the bike and walk around.</p>
<h2 id="loop">4 to 6 days: the Da Lat loop</h2>
<ul class="chips"><li>about 680 km</li><li>Round trip from our shop</li><li>No one-way fee</li></ul>
<ol class="stops">
<li><h3>Saigon to Da Lat</h3><ul class="chips"><li>about 300 km</li></ul><p>Up through Bao Loc's tea and coffee farms into the pine forest. One long day, or two with a night in Bao Loc.</p></li>
<li><h3>A day in Da Lat</h3><ul class="chips"><li>rest day</li></ul><p>Cool air, waterfalls and the night market. Bring a warm layer.</p></li>
<li><h3>Da Lat to Mui Ne</h3><ul class="chips"><li>about 160 km</li></ul><p>Down from the highlands to the sea and the sand dunes.</p></li>
<li><h3>Mui Ne to Saigon</h3><ul class="chips"><li>about 220 km</li></ul><p>Along the coast and back to the shop.</p></li>
</ol>
<p>The whole route is in our <a href="/blog/news-2/saigon-to-da-lat-by-motorbike">Saigon to Da Lat guide</a>. Only three days? Ride the <a href="/blog/news-2/mekong-delta-by-motorbike">Mekong Delta loop</a> instead: about 350 km of flat roads, fine on any bike.</p>
<h2 id="da-nang">10 to 14 days: Saigon to Da Nang</h2>
<ul class="chips"><li>about 1,000 km</li><li>One way</li><li>Drop-off in Da Nang</li></ul>
<ol class="stops">
<li><h3>Saigon to Da Lat</h3><ul class="chips"><li>about 300 km</li></ul><p>The same climb as the loop above.</p></li>
<li><h3>Da Lat to Nha Trang</h3><ul class="chips"><li>about 135 km</li></ul><p>Over the Khanh Le pass, one of the best descents in the South.</p></li>
<li><h3>Nha Trang to Quy Nhon</h3><ul class="chips"><li>about 220 km</li></ul><p>Along the coast, with quiet bays and fishing villages.</p></li>
<li><h3>Quy Nhon to Hoi An</h3><ul class="chips"><li>about 300 km</li><li>2 days</li></ul><p>Best split with a night in Quang Ngai.</p></li>
<li><h3>Hoi An to Da Nang</h3><ul class="chips"><li>about 30 km</li></ul><p>Along the beach road to our drop-off point. Fly home or carry on by train.</p></li>
</ol>
<p>Day by day in our <a href="/blog/news-2/saigon-to-da-nang-by-motorbike-route-guide">Saigon to Da Nang guide</a>.</p>
<h2 id="hanoi">21 to 30 days: Saigon to Hanoi</h2>
<ul class="chips"><li>2,500 to 3,500 km</li><li>One way</li><li>Drop-off in Hanoi</li></ul>
<ol class="stops">
<li><h3>Saigon to Da Nang</h3><ul class="chips"><li>about 12 days</li></ul><p>The route above, with time for a swim or two.</p></li>
<li><h3>Da Nang to Hue</h3><ul class="chips"><li>about 100 km</li></ul><p>Over the Hai Van Pass to the old imperial city.</p></li>
<li><h3>Hue to Phong Nha</h3><ul class="chips"><li>about 200 km</li></ul><p>Caves and jungle. Stay at least two nights.</p></li>
<li><h3>Phong Nha to Ninh Binh</h3><ul class="chips"><li>5 to 6 days</li></ul><p>North on the Ho Chi Minh Road to Hoa Binh, through Mai Chau and the rice valleys of Pu Luong, then down to the limestone karst around Ninh Binh.</p></li>
<li><h3>Ninh Binh to Hanoi</h3><ul class="chips"><li>about 100 km</li></ul><p>A short last day to our drop-off point.</p></li>
</ol>
<p>Every stop is in our <a href="/blog/news-2/ho-chi-minh-city-to-hanoi-by-motorbike-the-complete-route-guide-2026-3">Saigon to Hanoi route guide</a>.</p>
<blockquote><p>"I received a map with comments, which I used to adjust my route."</p><cite>Антон Старовойтов, who rode 3,100 km with us (Google review)</cite></blockquote>
<h2 id="more">5 weeks or more: add Ha Giang</h2>
<p>With more than a month, keep going past Hanoi to the <a href="/blog/news-2/ha-giang-loop-by-motorbike">Ha Giang loop</a>, about 300 km further north on the Chinese border. It's outside our usual route, so message us first and we'll help you plan the dates and the drop-off.</p>
<h2 id="cost">What the rental costs</h2>
<p>Our price per day drops the longer you ride: the weekly price applies to every day from 7 days, the monthly price from 30 days. One-way trips add a drop-off fee.</p>
<div class="prices">
<div class="card">
<h3>2 weeks to Da Nang</h3>
<span class="price">4,170,000₫</span>
<span class="price-sub">about $160 on a Honda Wave Alpha</span>
<dl><dt>14 days at 205,000₫</dt><dd>2,870,000₫</dd><dt>One-way fee</dt><dd>1,300,000₫</dd></dl>
</div>
<div class="card">
<h3>30 days to Hanoi</h3>
<span class="price">10,600,000₫</span>
<span class="price-sub">about $408 on a Honda XR150</span>
<dl><dt>30 days at 300,000₫</dt><dd>9,000,000₫</dd><dt>One-way fee</dt><dd>1,600,000₫</dd></dl>
</div>
</div>
<p>The <a href="/book">booking page</a> shows the price for your exact dates and bike.</p>
<h2 id="mistakes">Mistakes first-timers make</h2>
<div class="compare">
<div class="card"><h3>Booking every night ahead</h3><p>Book the first night and the big stops. Leave the rest open: you'll want to stay longer somewhere, and outside Tết you'll find rooms on the day almost everywhere.</p></div>
<div class="card"><h3>No rest days</h3><p>Riding every day for three weeks wears you out. Stop for a day every four or five days, more in the mountains.</p></div>
<div class="card"><h3>Riding after dark</h3><p>Potholes, trucks and unlit bikes are hard to see at night. Plan to arrive by late afternoon.</p></div>
<div class="card"><h3>Trusting Google's times</h3><p>Double them. A "4 hour" day on the map is a full day on a small bike.</p></div>
</div>
<h2 id="questions">Questions people ask</h2>
<h3>Is two weeks enough to ride Vietnam?</h3>
<p>It's enough for half the country. Ride Saigon to Da Nang, leave the bike with us there, and see the North another time or by train.</p>
<h3>When should I leave Saigon?</h3>
<p>For Saigon to Hanoi, leave between late December and February to meet the dry season on the central coast and spring in the North. Month by month in our <a href="/blog/news-2/best-time-to-ride-vietnam-by-motorbike">best time to ride guide</a>.</p>
<h3>Can I change my plans on the road?</h3>
<p>Yes. Message us on WhatsApp and we'll change your dates if the bike is free.</p>
<h3>Which bike should I take?</h3>
<p>Riding alone with a backpack, a Honda Wave Alpha does the whole country. Two people with bags will be more comfortable on a 150cc. Our guide to the <a href="/blog/news-2/best-motorbikes-to-rent-in-vietnam-2026-4">best motorbikes to rent in Vietnam</a> compares them.</p>
<p>Every rental comes with a helmet, a phone holder, a luggage rack and straps, and our online map of the best roads to ride in Vietnam. Message us on WhatsApp with your dates and we'll help you plan the route.</p>`,
  }),
  guide({
    postSlug: "riding-a-motorbike-in-vietnam-tips",
    title: "Riding a Motorbike in Vietnam: Tips for First-Timers",
    subtitle: null,
    date: "2026-12-04",
    metaTitle: "Riding a Motorbike in Vietnam: Tips | Red Lantern Bikes",
    metaDescription:
      "First time on a motorbike in Vietnam? How Saigon traffic works, filling up, parking, rain, flat tyres, and the Vietnamese words you'll need on the road.",
    cover: "/photos/covers/riding-tips-saigon.webp",
    trip: { href: "/bikes", label: "Choose your bike" },
    html: `<p class="lead">Your first look at Saigon traffic is a wall of scooters with no gaps in it. It's easier to ride in than it looks once you know how it moves. These tips start with your first ride out of our shop and go on to the small problems you'll meet further down the road.</p>
<div class="answer">
<p><strong>The short answer</strong></p>
<ul>
<li>Ride slowly and steadily, and the traffic flows around you</li>
<li>Use the horn to say "I'm here"</li>
<li>Leave the city early, before the rush</li>
<li>Park where there's an attendant, and keep the ticket</li>
<li>If the bike has a problem, message us before anyone works on it</li>
</ul>
</div>
<h2>How Saigon traffic works</h2>
<p>Traffic here is slow and dense, and it moves around anything that keeps a steady line. The riders around you expect you to carry on at the same speed. What surprises them is someone braking hard or swerving. So hold your speed, signal early and turn slowly, and watch the bikes in front and beside you more than your mirrors.</p>
<p>Scooters keep to the right and cars and trucks take the middle. Expect bikes riding the wrong way along the edge, and people pulling out of alleys without looking.</p>
<p>The horn isn't rude here. A short beep means "I'm here", and you'll hear a lot of them. Use yours before blind corners and when you overtake.</p>
<figure>
<img src="/photos/riders/rider-9.webp" style="object-position:50% 66%" alt="Two riders on scooters at the gate of the lane to the Red Lantern Bikes shop, 235B Nguyen Van Cu" width="720" height="720" loading="lazy" decoding="async">
<figcaption>The lane to our shop. Your first few metres are quiet ones.</figcaption>
</figure>
<p>For your first ride, avoid the rush hours, roughly 6 to 8.30am and 5 to 8pm. On a long trip, leave Saigon at around 9am.</p>
<h2>Filling up</h2>
<p>Petrol stations are everywhere on the main roads. An attendant fills the tank for you: say "đầy bình" for a full tank and pay them at the pump. Carry small notes. We'll tell you which petrol your bike takes when you pick it up.</p>
<p>In the mountains the stations are further apart, so fill up when you're down to half a tank. In an emergency, small shops in the villages sell petrol in plastic bottles.</p>
<h2>Parking</h2>
<p>In the cities, park where there's an attendant (look for "gửi xe"). They give you a ticket, often a numbered card, and you pay a small fee when you leave. Keep the ticket: you won't get the bike back without it.</p>
<p>At hotels and homestays, tell them you have a motorbike when you book. Most keep bikes inside or have a guard at night. Lock the steering, and take your helmet with you or lock it to the bike.</p>
<h2>Rain</h2>
<p>From May to November in the South, most afternoons bring a short, heavy shower. Wait it out under a roof for 20 minutes like everyone else, or put your poncho on and ride slowly: wet roads are slippery and the water hides potholes. Our <a href="/blog/news-2/best-time-to-ride-vietnam-by-motorbike">best time to ride guide</a> has the seasons for each region.</p>
<h2>Flat tyres and breakdowns</h2>
<p>Look for a sign saying "sửa xe" (motorbike repairs) or "vá xe" (tyre repairs). In towns there's one every few hundred metres, and most villages have one too. A puncture is fixed in a few minutes.</p>
<p>For anything bigger, message us on WhatsApp before anyone works on the bike. Send a photo or a short video and we'll help you sort it out.</p>
<blockquote><p>"The bag rack did end up breaking once just due to wear and tear but it took a 10 minute welding job at a little shop and all was good for the rest of the trip."</p><cite>James Norris, who rode from Saigon to Hanoi with us (Google review)</cite></blockquote>
<h2>Finding your way</h2>
<p>Put Google Maps on the phone holder and turn on "avoid highways" and "avoid tolls": it has no motorbike mode. Download the area you're riding to before you leave, because the signal drops in the mountains. And open our online map of the best roads, which comes with every rental, to see where to ride and where to stop.</p>
<h2>Vietnamese words for the road</h2>
<div class="card">
<dl>
<dt>Sửa xe</dt><dd>Motorbike repairs</dd>
<dt>Vá xe</dt><dd>Tyre repairs</dd>
<dt>Bơm bánh xe</dt><dd>Pump up the tyre</dd>
<dt>Đổ xăng</dt><dd>Fill up with petrol</dd>
<dt>Đầy bình</dt><dd>A full tank</dd>
<dt>Gửi xe</dt><dd>Parking</dd>
<dt>Bao nhiêu tiền?</dt><dd>How much is it?</dd>
<dt>Cảm ơn</dt><dd>Thank you</dd>
</dl>
</div>
<h2>What comes with the bike</h2>
<ul class="chips"><li>A helmet</li><li>A phone holder</li><li>A luggage rack and straps</li><li>Our online map of the best roads</li></ul>
<h2>Questions people ask</h2>
<h3>Is it safe to ride a motorbike in Vietnam?</h3>
<p>The slower you ride, the safer it is. Wear your helmet, stop before dark, don't ride tired, and take rest days on a long trip. You can add insurance for the bike from $3 a day.</p>
<h3>I've hardly ridden before. Which bike should I take?</h3>
<p>Start on a Honda Wave Alpha 110cc, light and easy in traffic. Our guide to the <a href="/blog/news-2/best-motorbikes-to-rent-in-vietnam-2026-4">best motorbikes to rent in Vietnam</a> explains why.</p>
<h3>Which side of the road?</h3>
<p>The right, as in most of Europe and in North America.</p>
<p>Planning a longer ride? See our <a href="/blog/news-2/vietnam-motorbike-itinerary">Vietnam motorbike itinerary</a> for trips from four days to a month, or message us on WhatsApp and we'll help you pick a bike.</p>`,
  }),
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
<p>The first hour is the hardest part of every ride on this page. Leave at around 9am, once the morning rush is over, and try to be back before the evening rush, roughly 5 to 8pm. New to riding here? Read our <a href="/blog/news-2/riding-a-motorbike-in-vietnam-tips">tips for first-timers</a> first.</p>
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
<figcaption>Leave Saigon at around 9am, after the morning rush.</figcaption>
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
<p>Leave Saigon at around 9am, once the morning rush is over. The road is busy for the first hour, then calmer as it climbs. Bao Loc, about halfway, has tea hills and waterfalls and makes a good overnight stop if you'd rather not ride the whole way in one day.</p>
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
