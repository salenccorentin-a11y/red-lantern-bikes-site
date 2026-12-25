# Decisions

Choices made while planning the rebuild, with the reason for each. Pricing rules are in `docs/pricing.md`.

## Booking and availability (10 October 2026)

- **Dates, not times.** A booking covers whole days, and both the pick-up and drop-off days count.
- **Cleaning gap.** A whole number of days, set in staff settings, default 0. Because both days count, a bike returned on the 17th can go out again on the 18th with a gap of 0.
- **One-way returns.** After a Saigon to Hanoi or Saigon to Da Nang rental, the bike goes back to Saigon by train, which takes 3 days from either city (decided 11 October 2026). It is blocked for those days, then it's available in Saigon again. Transit days are set per route, so this can change.
- **Reverse routes** (Hanoi or Da Nang to Saigon) are enquiry forms, not instant bookings.
- **Bike assignment.** The system picks a free physical bike of the chosen model when the booking is made. Staff can swap it later.
- **No double-booking, enforced by the database.** Every booking, maintenance block and transit block is a date range on one bike. PostgreSQL refuses to store two overlapping ranges on the same bike (an exclusion constraint), so two customers submitting at the same moment can't both get the bike. The stored range includes the cleaning gap and transit days, fixed at the moment of booking.
- **Bookings for the same bike take turns** (11 October 2026). Before saving a booking or maintenance block, the system locks that one bike for a few milliseconds and re-checks it's free. Customers booking different bikes never wait for each other. Without this, two customers booking the same bike at the same instant could stall each other for about a second until the database cancelled one, which then failed with an error instead of getting another bike. The no-overlap rule remains the final guarantee.
- **Timezone.** All dates are in Asia/Ho_Chi_Minh.

## Launch set-up and data (17 November 2026)

- **Hosting**: Railway (Singapore) for the site, database and hourly job; Cloudflare's free plan for the domain's DNS, the bare-domain redirect to `www`, and email forwarding. The live branch is `main`, kept in step with `build/foundation`.
- **Archiving finished rentals** (2026-11-17, owner's choice): done by hand in the owner's Notion Rentals database. The "Archive to Notion" button was removed; its `archivedAt` column is dropped by a later migration rather than deleting the migration that added it, so databases that already ran it stay in step.
- **Email**: there's no mailbox on the domain; the owner uses a Gmail address. Booking emails go out through Resend from an address on the domain, and Cloudflare Email Routing forwards replies sent to that address to the owner's Gmail, which is never shown to customers.
- **How long booking data is kept** (changed 2026-11-17): booking details stay on the site to manage the rental, and the owner also records the rental by hand in the Notion Rentals database. Both are kept until the customer asks for deletion, unless the law requires keeping them. The privacy page says so.
- **Drop-off points** in Hanoi and Da Nang are near the city centre (FAQ and one-way page, EN, FR, KO).
- **One-way fee** for the CRF150 and WR155R confirmed at $60, the same as the XR150 (already in the seed).

## WhatsApp, deposits, home page (17 November 2026)

- **WhatsApp button on every public page** (`FloatingWhatsApp`), bottom right. On phones it's a round icon and sits above the price bar on bike and booking pages; on the booking page it moves to the left so it never covers the prices. Wider screens show "Chat on WhatsApp".
- **Two deposits, two names.** "Booking deposit": 1,500,000₫, non-refundable, paid to the shop after confirmation. "Security deposit": passport or cash (US$300 scooter, US$500 motorcycle), left at pick-up and returned. The booking page states the booking deposit amount at the tick box and explains the security deposit before the request is sent. In Korean the booking deposit is 예약금 and the security deposit 보증금.
- **Phone or WhatsApp is required** on the booking form (at least 6 digits), because the booking deposit is arranged through it.
- **≈ $ on the booking page**: each bike row and the total in the phone bar.
- **Home page**: the "Two ways to ride" tiles and the Lao Tzu quote are gone (they repeated the route section). The riders wall and Google reviews come straight after the route, on mist. A "Why rent instead of buying?" block follows the popular bikes, for backpackers who'd otherwise buy a bike in Saigon and sell it in Hanoi.

## Blog clean-up, licence, reviews (16 November 2026)

- **Licence.** International Driving Permits are recognised in Vietnam under the 1968 Vienna Convention, not the 1949 Geneva Convention (owner, 16 Nov 2026). Every licence text says 1968 Vienna (bike pages, FAQ, guides, old blog post, pick-up email, FR and KO). The site doesn't discuss enforcement, and doesn't say the insurance depends on the licence: the shop decides that case by case.
- **Old blog posts** (imported from Odoo) now match the site: Vietnam drives on the right; booking is a free request, confirmed by email, then a 1,500,000₫ deposit paid directly to the shop and the rest at pick-up; free delivery to hotels in or near District 1; prices from the bike pages. Fake "•" bullets became real lists, the comparison is a real table, stray `&nbsp;` removed.
- **Bikes over 175cc** (the Versys X300) follow the same rule as the others: a Vietnamese motorcycle licence or a 1968 Vienna IDP covering motorbikes (owner, 16 Nov 2026).
- **Opening hours.** Every day, 8am to 8pm (owner, 16 Nov 2026), in the text and the structured data.
- **XR150 photos.** The riding photo with the old logo pasted on it is out of the gallery (file kept). The studio photo comes first, replaced by the owner's cut-out `XR.png` (black and orange XR150) on a white 1200×800 background like the other bikes.
- **Reviews.** Until the Google Places key is set up, `src/content/reviews.json` holds three real 5-star reviews copied word for word from the Google Maps listing on 16 Nov 2026 (4.9 from 252 reviews). Once the key is set, the live reviews replace them.

## Before launch: tours, drop-off cities, contract terms (16 November 2026)

- **No tour pages.** The shop doesn't run guided tours, only self-guided trips with its map. The tour pages, their nav and footer links, the home tile and the sitemap entries are gone. `/tours` and `/tours/*` (also under `/fr` and `/ko`) redirect to the one-way page. To bring tours back, restore `src/content/tours.ts`, `src/views/ToursView.tsx`, `src/components/tourPhotos.ts` and the `tours` route folders from the commit before this change, and remove the redirect. The `TOUR` enquiry kind stays in the database for enquiries sent before.
- **Drop-off cities.** Bookable online: Da Nang and Hanoi only. Da Lat, Hue and Nha Trang can be arranged on request, so the one-way page, FAQ and terms say so and point to the contact page.
- **Terms, FAQ and the insurance extra follow the rental contract of 11 November 2026:** the new insurance cover and its two conditions (oil-change photos, contact the shop before any repair), return hours (9am to 4pm in Da Nang and Hanoi, more flexible in Saigon) and hourly late fees. Flat tyres stay covered (owner, 16 Nov 2026). The site doesn't show the fine amounts; they are in the contract. The 24-hour rental (for pick-ups after noon) is handled case by case and stays off the site on purpose. The deposit stays 1,500,000₫, non-refundable (confirmed 16 Nov 2026). The seed doesn't overwrite existing extras, so a database seeded before this change keeps the old insurance description until it's edited in staff settings.

## Booking requests instead of online payment (15 November 2026)

Online payment isn't possible yet, so this replaces the "Payments" rules below until it is.

- **Online bookings are requests.** The customer chooses dates and a bike, sees the full price and sends a request. Nothing is paid on the website.
- **The request holds the bike** while it waits, so two customers can't both be promised the same bike. The no-double-booking rules are unchanged.
- **The shop answers by email.** Each request is emailed to the shop (`BOOKINGS_EMAIL`, or `ENQUIRIES_EMAIL` if that isn't set) with every detail and two buttons, Accept and Decline. They open a page that shows the request and asks for one more click, so email scanners that open links automatically can't answer by accident. The page needs no sign-in: the link holds a random code that is only ever sent to that inbox, so keep that inbox private. The same buttons are on the booking in the staff area.
- **Accept:** the booking is confirmed, the bike stays reserved, and the customer gets an email saying the shop will contact them about the deposit. The page then shows WhatsApp and email links to the customer with a message started. The shop collects the deposit directly; there is no payment record in the system yet, so use the staff note.
- **Decline:** the request is cancelled, the bike is free again, and the customer gets an email with the shop's message, if it wrote one.
- **No answer:** the shop has 24 hours (the "hours you have to answer" setting). It gets one reminder 3 hours before the end. After that the request runs out, the bike is released and the customer is told. A request that ran out can still be accepted afterwards, as long as its bike is still free and the pick-up day hasn't passed.
- **Emails to customers are in English** for now, like the other emails.
- **When online payment arrives,** accepting can lead straight to a payment page; the accept and decline steps stay the same.

## Payments (10 October 2026)

Not in use yet: see "Booking requests" above.

- **Online bookings must pay the deposit online,** by Vietcombank transfer or e-wallet QR (Momo, ZaloPay, VNPay).
- **Unpaid holds.** An unpaid online booking holds the bike for 24 hours, then the hold is released.
- **Cash** is for walk-in bookings and for the balance at pickup.
- **References.** Each booking gets a unique reference (`RLB-XXXXXX`). Bank transfers use a VietQR code, so the amount and reference fill in automatically in the customer's banking app.
- **One payment interface.** All payment methods sit behind a single interface, so a card gateway can be added later without touching the booking code.

## Site (10 October 2026)

- **English only at launch,** built so languages can be added later. Every old language URL (`/vi`, `/fr`, `/nl`, `/ja`, `/ko_KR`, `/zh_CN`) gets a 301 to the matching English page.
- **French and Korean added (November 2026).** The key pages (home, bikes, one-way, tours, FAQ, contact) and the booking steps exist in French under `/fr` and Korean under `/ko`; English keeps its original addresses. About, blog, terms, privacy, emails and the staff area stay in English. Old `/fr` and `/ko_KR` addresses now go to the French and Korean page where one exists. The Korean wording is a draft that needs a native speaker's check.
- **Currency.** Prices are charged and stored in VND, with an approximate USD figure shown beside them. Staff set the exchange rate in settings.
- **Tours.** Each tour gets its own page with an enquiry form. No online tour booking at launch.
- **Staff login.** Email magic links sent through Resend: no passwords to store, and only listed staff emails can sign in. Two roles: owner (sees costs and profit, edits prices) and staff.

## Staff area (15 October 2026)

- **Sign-in by email link.** Staff enter their email and get a one-time link, valid for 15 minutes. Opening it shows a "Sign in" button, so email scanners that open links automatically can't use it up. A sign-in lasts 30 days. Links and sessions are stored only as hashes. Switching a staff member off signs them out everywhere at once. Staff are added with `npm run staff:add` or from Settings, never in the code.
- **Two roles.** Owners see profit and can change prices and settings; staff handle bookings, bikes, maintenance and the incident log. There is always at least one active owner, and nobody can remove their own owner access.
- **Requests can be checked out** without being accepted first (handing over the bike is the answer): the customer pays at the counter.
- **Early returns.** Checking in a Saigon round trip before its end date frees the remaining days (after the cleaning gap) so the bike can be rented again. The price doesn't change. One-way trips keep their train-back days.
- **Profit per bike** = revenue from rentals where the bike actually went out (counted in the period the rental started) minus the incident and repair log's parts, labour and other costs, plus anything recovered from the customer or insurer. Changed on 25 December 2026: see "One rental record".

## Fleet and prices from the staff area (18 November 2026)

- **Five price tiers** (owner): daily, weekly from 7 days, 3 weeks from 21, monthly from 30, 45 days from 45, each a price per day applied to every day. The 3-week and 45-day prices are optional columns: until the owner enters them, a model skips that tier. Booking snapshots record the new tiers (`THREE_WEEKS`, `FORTY_FIVE_DAYS`). See `docs/pricing.md`.
- **Adding and removing bikes** (owner): staff add several bikes of a model at once (one plate per line). A bike with no bookings, blocks or repairs can be deleted (added by mistake); any other bike is retired, which keeps its history.
- **New models from the staff area** (owner): name, type, licence, prices, one-way fees and an English summary and description, stored on the model. Its page is `/bikes/<slug>`, with the lantern logo until a studio photo is added to `public/bikes/<slug>.webp`, and English text on the French and Korean pages until translated. It isn't in the sitemap until its text moves to `src/content/bikes.ts`. A model with no bikes and no bookings can be deleted; otherwise it's taken off sale.
- **Booking page follows the link** (bug fix): the booking form kept the bike chosen on an earlier visit when reopened from another bike's "Book this bike" (pages stay alive in the background with `cacheComponents`). The bike and trip in the address now win, and the address follows the visitor's choices.

## Colours (21 November 2026)

- **Egyptian blue, stone blue and a little scarlet** (owner's request, approved after a local test). Dark bands are deep Egyptian blue, panels and text links the Egyptian blue pigment, the light greys are stone blue, and scarlet stays for Book buttons, the route line and errors. The lantern's yellow star is kept. The staff area keeps its own plain palette. Values and contrast ratios are in `docs/design.md`.

## Audit and critique fixes (22 November 2026)

From the Impeccable audit (14/20) and critique (28/40); owner: booking page first, everything listed.

- **Booking calendar**: on a one-way trip, drop-off days too early for the route's minimum are greyed out; "Pick up" and "Drop off" are separate halves, and "Drop off" changes only the end date. The too-short warning gives the earliest drop-off date.
- **Dates in the address** (`?start=&end=`), so a reload keeps the trip.
- **Details checked before sending**: missing name, email, phone or deposit tick show next to the field at once; the cursor goes to the first one.
- **Deposit moment**: "Free request: nothing to pay now…" right above the send button; "non-refundable" once (tick box); "Can I cancel?" links to the FAQ.
- **Trip length**: booking options say "At least 12 days, most riders take 21 to 30 days" (Da Nang 7 / 10 to 14).
- **Bike list**: unchanged (owner: every bike can do the long ride and is easy); grouping and the XR150 badge were tried and dropped. Only colours changed: selected bike in Egyptian blue, "Only 2 left" in slate.
- **Licence mentioned only in the FAQ, the terms and three bike pages** (Kawasaki Versys X300, Honda CB150X, Yamaha WR155R). Removed from the home steps, the booking page, the other bike pages, the route guides, the pick-up reminder email and the "everything you need to know" blog post (its search description kept, per the SEO rule). The shop asks about licences in private messages, so customers aren't scared off (owner, 2026-11-22).
- **Scarlet only for booking**: ticks, selected bike, card hover glow and FAQ arrows in Egyptian blue or slate; lit route cards in the star's gold. On phones the bottom bar steps aside when the summary is on screen.
- **Hero**: words and booking bar visible at once; only the photo fades in (1.6 s).
- **WhatsApp button**: not on the booking page (the summary has WhatsApp); room under the footer on phones.
- **Bike pages**: "from" shows the lowest daily price (the longest tier), not the 1–6 day price.
- **CSS as files, not inlined**: home 101 → 65 KB gzipped, /book 52 → 21 KB.

## "Choose your bike" game (23 December 2026)

- **What**: `/choose-your-bike`, four questions, a short 8-bit ride, then three bikes side by side, each with a link to the booking page (bike and drop-off filled in). English only for now, opened from a button in the English home page hero ("Which bike is right for you?") and from the bikes list.
- **Matching** is a plain table in `src/content/bike-game.ts`, checked by the owner. Two people never get the Wave Alpha, Vision or GD110. First-time riders planning a trip, or with a passenger, are sent to WhatsApp. Enduro offers the XR150, CRF150 and WR155R, which all have a clutch, so scooter-only riders are sent to WhatsApp for it. Scooter-only riders with a passenger get two bikes: only the NVX125 and NVX155 are automatic and carry two.
- **No prices and no availability in the game**: both come from the booking page, so nothing here goes out of date. Adding or removing a bike model makes a test fail until the table is updated.
- **All drawn in code** (`src/components/bikegame`): no image files for the scenes, no sound, nothing for the server to do beyond serving the page.

## Phone bar, 3D map, booking form (24 December 2026)

- **WhatsApp on phones** is a slim bar along the bottom instead of the round corner button, which covered text. Bike pages keep the icon in their price bar; the booking page has none.
- **"Book a bike" in that bar** on the home and one-way pages (`PhoneBookButton`), only once the booking button at the top has scrolled away, so one scarlet button shows at a time.
- **The 3D map waits for the visitor**: nothing loads until the first scroll, touch, key or mouse move. Its two pictures are decoded off the main thread (`dalle` in `public/relief/carte-relief.js`; the copy in the content studio does not have this).
- **Booking form**: every message is tied to its field, the first field to fix gets the focus (the deposit box too), and a message goes away when its field is changed.
- **"Helmet and more included"**, not "Helmet and gear" (owner): riding gear is not included.

## Bike page redesign (24 December 2026)

The owner found the layout of the bike pages "not optimal". They tried it on a test version first.

- **Booking card** (`BikeBookingCard`): days, price per day by length, drop-off city, trip total with the one-way fee, one Book button. It replaces the price boxes, the one-way line, the "longer is cheaper" box and two of the three buttons. Same calculator as a booking (`src/lib/trip-estimate.ts`, tested against `quote()` for every length from 1 to 90 days). It starts on 14 days.
- **A one-way trip raises the counter** to the route's minimum (7 or 12 days) instead of refusing it.
- **Price cap shown**: when a longer rental costs the same (20 and 21 days), the card says so.
- **The number of days goes along to the booking page** (`/book?days=14`): choosing the pick-up day fills in the drop-off day, once. "Drop off" still changes it.
- **Phone bar** keeps "from" the lowest price per day (owner, 22 November) until the visitor sets a trip, then shows its total.
- **Photos**: one big, up to four under it, all of them full size in a window; phones swipe them edge to edge.
- **One list of specifications**; the four quick facts under the name are gone, as they repeated it.
- **Three other bikes** at the bottom, picked by hand in `OTHER_BIKES` (`src/content/bikes.ts`).
- **No floating WhatsApp button on bike pages on wider screens**: the card has WhatsApp in it and stays in view.

## Several bikes in one booking (24 December 2026)

Until now a customer could only book one bike at a time online.

- **"How many bikes?"** at the top of step 3, 1 by default, up to 6 (`MAX_BIKES_ONLINE`; bigger groups write on WhatsApp). With two or more, buttons show which bike is being chosen, and each bike has its own extras. Dates and drop-off city are shared. With one bike the form is as before.
- **The booking deposit is 1,500,000₫ per bike** (owner, 24 December 2026), or that bike's whole price if it's less. FAQ and terms say "per bike".
- **One booking per bike**, as with walk-ins, all or nothing. The bookings of one online request share a `groupId`, so the shop gets one email and answers once for all of them (accept or decline). A bike can still be cancelled on its own from the staff area.
- **One email per request**, not per bike: request, answer, reminder to the shop, notice when it ran out, day before pick-up.
- **The address keeps the choice**: `/book?model=honda-xr150&also=wave-alpha-110,-` (`-` is a bike not chosen yet).

## Staff area: late bikes, swaps, payments (25 December 2026)

Ten improvements the owner picked from a review of the staff area.

- **Late bikes**: a rental blocks its bike up to its return date only, so a bike that wasn't back looked free. Now a bike still out after its return date counts as taken until tomorrow, moving on every day, until staff press Returned. Later trips can still be booked. Late bikes come first on the staff home and in the 08:00 email, and keep their oil reminders. The rule is in `src/lib/late.ts`.
- **A bike can't be checked out twice**: the previous rental has to be marked returned first, or the booking gets another bike.
- **Undo a return** (`undoCheckIn`): the rental gets its days back, unless the bike was booked or blocked meanwhile. Not once it's in the archive.
- **Swap the bike** (`src/server/bike-swap.ts`): before pick-up all the days move; on the road the first bike keeps its days up to today. Any free bike can be chosen, the price stays, and the change is written in the staff note. The first bike can be blocked for repair in the same step.
- **WhatsApp buttons** (`src/lib/staff-messages.ts`) only open WhatsApp with a text ready; staff send it.
- **Pick-up and return checklist**: odometer, helmets, Workshop link. All optional. No fuel level: the shop doesn't check it. Never a passport number.
- **Agreed price** (walk-in form): one total for the whole rental, shared between the bikes by their usual price. It changes the rental line, so every price list still adds up. Extending adds the usual price of the extra days.
- **Search** shows the whole rental when one of its bikes matches, so Returned and Archive never split a group.

## One rental record (25 December 2026)

Owner, the same day: "The payment and rental record should merge. The only we need to record for benefits is how much was paid for rental, insurance, transfer (which we don't make profit on) and security deposit (same). When the bike is marked as checked out, it means we got the full payment."

- **One form per bike** (`src/server/rental-record.ts`): rental, insurance, transfer, security deposit, helmet, notes, problems, and the check-out button. The list of payments and the separate agreed price are gone from the booking page.
- **One set of figures**: the amounts are the booking's own prices, already filled in. Changing one changes the price everywhere. Extras like helmets count in the rental amount. An emptied rental amount goes back to the usual price. VND only: "350$" is refused.
- **Checked out = paid in full.** Nothing else marks a rental as paid. Extending a rental that's out adds the extra days to the amounts, so they count as paid too.
- **Profit** = rental + insurance, minus repairs, for bikes that have gone out. Transfers are shown as a total under the table and not counted. The security deposit stays in words ("300$", "Passport") and is never counted. A booking deposit kept from a cancelled booking isn't counted.
- **Customers table**: just the price, one line per bike, without the plates. **Older words from Notion** (Paid, Transfer, Insurance) show there only when a bike has no amount; on the booking they stay under the amounts. They can't be edited any more.
- The `Payment` table is still in the database, unused, for online payments later.

## Order of the bikes (25 December 2026, test version)

Owner: "The bikes are not well organised on the main website (I'm talking about the vision and NVX125)".

- **Two groups**: "No clutch" (scooters and semi-automatics), then "With a clutch", cheapest first. Bikes used to show in the order they were added, so the Vision came after the Versys X300. The groups only say whether there is a clutch: every bike is easy and can do the long ride (22 November).
- **Same order everywhere**: bike list, booking page, one-way fees, walk-in form (`src/lib/bike-order.ts`). It comes from the type and the price, so a new model goes to the right place by itself.
- **NVX125 and NVX155 have a card each** on the bike list; both open the shared page, on the right engine. "Other bikes" at the bottom of a bike's page still shows one card for both.
