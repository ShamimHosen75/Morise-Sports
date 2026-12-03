# Reference Analysis

Status: Stage A research · Captured 2026-12-03 · Author: design team (Claude)

## How this research was done, and its limits

| Item | Detail |
|---|---|
| Method | Server-side page fetch (HTML → text) of each site's homepage plus 3–5 internal pages. No orders, no add-to-cart, no form submissions. |
| Not possible this round | Live browser automation. The cloud container's network blocks these hosts, the Chrome extension was not connected, and the linked desktop was offline. So **no screenshots, no visual/hover/mega-menu-open inspection, no mobile viewport test, no Lighthouse/performance measurement, no accessibility audit** were performed. |
| Consequence | Everything below is about **content, structure, labels, prices, policies and flows** as they appear in page markup. Visual judgements (colour, spacing, motion) are **not** made about the references. Where a statement is an inference it is marked *(inferred)*. |
| Partial fetches | Some long pages were only partly verbatim; facts taken from the summarised tail are marked *(summary)*. |
| Blocked | `jersey.com.bd/track/order` is disallowed by the site's robots rules and was not read. |
| To complete before approval (recommended) | A 30-minute visual pass in a real browser at 1440px and 390px to capture screenshots into `references/screenshots/` and confirm mobile navigation behaviour. |

## Pages read

| Site | URLs read |
|---|---|
| The Jersey Nation | `/`, `/collections/real-madrid-collection`, `/products/real-madrid-home-26-27-kit`, `/collections/customize-your-jersey`, `/pages/shipping-policy` |
| Jersey Freak BD | `/`, `/category/jersey`, `/product/liverpool-away-25-26-fan-half`, `/category/BADMINTON-AXYow`, `/page/deliverypolicy` (policy body was empty) |
| Jersey.com.bd | `/`, `/product/real-madrid-2627-home-jersey-player-version-imported`, `/combos`, `/shop`, `/shipping/policy`, `/return/policy` (`/track/order` blocked) |
| JCClub | `/`, `/player-edition-vs-fan-edition/`, `/product-category/teams/barcelona/`, `/product/chelsea-2026-27-home-jersey-usdc/`, `/shipping-policy/` |

---

## 01 · The Jersey Nation (thejerseynation.in) — India, Shopify

**Observed**
- **Mega menu by league:** LALIGA (6 clubs), PREMIER LEAGUE (10), SERIE A (8), BUNDESLIGA (5), LIGUE 1 (5), FIFA WORLD CUP 2026 (18 national teams), OTHER CLUBS (8), RETRO/VINTAGE (split into Clubs 11 / Countries 8). Every club has its own collection URL.
- **Announcement marquee:** new-season kits live, World Cup kits live, name & number printing available, retro restocked.
- **Hero:** player-legacy storytelling slide + "new season 26/27" slide.
- **Homepage:** "Shop by favorite" with **tabs Football Clubs / National Teams** and logo tiles; "Iconic players" quick links (Messi, Ronaldo, Neymar, Yamal). *(summary)* further rows: Newly Added, Fan Version Sets, Player Version, Master Version, Full Sleeves, Customize Your Jersey, Kids Sets, World Cup collection.
- **Collection page:** filters only Availability + Price; rich sort (Featured, Best selling, A–Z, price, date); item count; grid toggle; numbered pagination.
- **Product page:** Home/Away/Third shown as **thumbnail tiles linking sibling products**; sizes S–XXL + size guide link; **tiered multi-buy block** (1/2/3 jerseys, auto-applied at checkout); **badge add-ons priced per badge (+₹100 / +₹200)**; structured spec list (season, edition, version, fit, logo application); care block; processing time 1–3 business days.
- **Shipping policy:** clear delivery windows by zone, customization adds 2–3 days, fee per payment type.
- **No authenticity/licensing claim** seen.

**Strengths:** the best league → club navigation of the four; sibling-kit switcher; transparent per-badge pricing; clear spec table.
**Weaknesses:** very few filters (no size, edition, sleeve); several mega-menu links point to wrong slugs (e.g. Morocco → colombia-copy); one-jersey bundle price lower than displayed price (confusing); no name/number fields on product page despite marquee promise.

## 02 · Jersey Freak BD (jerseyfreakbd.com) — Bangladesh, Next.js front end *(inferred from asset paths)*

**Observed**
- **Top nav:** JERSEY, MEN, BACKPACK, WINTER COLLECTION, BADMINTON, ACCESSORIES, Customer Rewards & Benefits. No submenus found in markup. Mobile menu links pointed to `#`.
- **Promo strip:** volume-discount ladder (buy 1/2–3/4 jerseys → increasing % off). A clearance hero showing a **date window already in the past** at capture time.
- **League logo row** (PL, Bundesliga, EFL, La Liga, Ligue 1, Serie A, International).
- **Homepage rows:** Deals, trust strip, Best Seller, Exclusive caps drop, video row ("Watch & Discover"), Retro Classic, Polo, Pre-order.
- **Category page — the richest filters of the four:** Size, Type, Version, Season, Team, Sleeve, Discount %, Price, Brand, Colour. Count shown ("59 item"), numbered pagination with "Go to page".
- **Cards:** BDT price `৳850`, low-stock line ("Only 3 left"), PRE ORDER / BEST SELLER badges, Add to Cart.
- **Product page:** sizes S–4XL + Size Chart link, attribute list (Club/Type/Version), quantity, Favorite, Share, reviews (0), "Best seller" and "Others also bought" carousels. Out-of-stock state replaces the button.
- **Price ladder by edition:** fan ≈ ৳850–890, player ≈ ৳1,150–1,190, full-sleeve player ৳1,290.
- **Trust/claims:** trust strip says "100% Authentic Jerseys" while the category meta describes A-grade replicas. Trade licence number and three outlet map links in footer.
- Delivery policy page returned no body text → **delivery fees unverified**.

**Strengths:** BD-native pricing, broad non-jersey categories (badminton, bags, winter), strong faceted filtering, stock-aware cards, physical-store trust signals.
**Weaknesses:** contradictory authenticity messaging; stale campaign dates (exactly the "false urgency" Morise must avoid); attribute errors (title Away / attribute Home); empty policy page; flat navigation with no league/club depth.

## 03 · Jersey.com.bd — Bangladesh, getCommerce platform *(meta generator)*

**Observed**
- **Utility bar:** Track Order, Sign In, Wishlist, cart count.
- **Main nav:** Shop; Football Club Jersey (→ Half / Full sleeve); Football Country Jersey (→ Half / Full sleeve); Retro; National Team; **Bangladesh Cricket Jersey**; Combo; Shorts.
- **Homepage rows:** Exclusive Combo Deals → Full Sleeve → Club → Country → Imported Shorts → Testimonials (4).
- **Cards:** sale + regular price with **"Save 21%"** badge, **two CTAs "Buy Now" and "Order Now"**, "Stock Out" label.
- **Combos page:** 8 combos at two price points, each "Save 24%", but **no explanation of what a combo contains** on the listing.
- **Shop page:** flag filters (Trending, Best Selling, New Arrival, Offered), price, size, brand; sort; "Showing 1–16 of 61".
- **Product page:** sizes S–3XL, size guide table (length/chest/tolerance, **units not stated, 3XL missing**), **Add to Cart + Buy Now + Order on WhatsApp (pre-filled with product, price, SKU, URL) + Call for order**, EMI modal, review form with photo upload, related products.
- **Account area:** My orders, wishlist, payment history, support tickets, order tracking.
- **Shipping policy (verified):** Inside Dhaka ৳70 / 1–2 days · Dhaka suburb ৳80 · Outside Dhaka ৳130 / 1–5 days.
- **Return policy:** inspect in front of courier; no returns after courier leaves; customer pays both-way delivery.
- Footer: address, phone, WhatsApp, socials, full policy set, newsletter.

**Strengths:** the most complete **local purchase toolkit** (Buy Now, WhatsApp pre-fill, call, COD, tracking, account), clear zone delivery fees, Bangladesh cricket as a first-class category, combo concept.
**Weaknesses:** "Buy Now" vs "Order Now" are ambiguous (both go to the product page); combo contents hidden; size chart without units; placeholder `৳0.00` totals on product page; page title branding inconsistent; strict "inspect at door" return policy is unfriendly but very local.

## 04 · JCClub (jcclub.in) — India, WordPress/WooCommerce *(inferred)*

**Observed**
- **Header:** Shop, My Orders, Cart, Contact, **Quality Guide** — team browsing lives on the homepage and footer, not in the header.
- **Strip:** free delivery / partial COD 20% advance / **customization available · extra 3 days**.
- **Homepage:** Shop by Team (24 tiles) → Trending → Player Edition → Fan Edition → Fan Edition Set → Retro → Clearance → trust strip → New Arrivals ("View all 703") → testimonials → loyalty code → kids sets → SEO copy block.
- **Team collection page:** breadcrumb, count ("1–16 of 90"), sort (popularity, rating, newest, price), **no facet filters**, numbered pagination, inline "Player or Fan – which to buy?" banner, size table in inches.
- **Cards:** discount badge, edition in brackets in the product name, offer line ("Buy 2, save ₹200"), "Select options".
- **Product page:** size-only variant (edition is a separate product), Add to cart, **three WhatsApp CTAs: Customize this item / Other queries / Player vs Fan**, size chart in **both cm and inches** with tolerance and "between sizes, size up" advice, delivery block (dispatch 24–72h, delivery 4–8 days), care, "Complete the kit" cross-sell, "Buy the full set — Home + Away + Third" bundle.
- **Quality guide page:** a clear three-column comparison — Player (light breathable fabric, slim fit runs small, heat-pressed badge), Fan (thicker fabric, regular fit, stitched badge), Fan Set (jersey + shorts) with "from" prices and a recommendation of who each is for.
- **Claims needing caution:** "Since 2018", "10,000+ orders", "4.3 on Trustpilot" (unverified); duplicated review entries; contradictory exchange statements on one page.

**Strengths:** **the best education layer** (quality guide, edition comparison, size advice in two units); WhatsApp-assisted customization; "complete the kit" cross-sell is the closest existing idea to Morise's Matchday Kit.
**Weaknesses:** customization is off-site (WhatsApp only, no price shown); no filters; header hides team navigation; inconsistent claims.

---

## Cross-site conclusions

1. **Nobody offers real on-page name/number customization with a live preview and price.** All four either push it to WhatsApp or sell badges only. This is Morise's clearest gap to own.
2. **Nobody explains combos well.** Jersey.com.bd has combos but hides contents; JCClub has a "full set" bundle; Jersey Nation has a quantity ladder. A visual, itemised **Matchday Kit builder** is genuinely new.
3. **Edition education matters** (JCClub). Morise should make Fan vs Player a first-class, product-specific comparison, not generic claims.
4. **Bangladesh purchase behaviour** (Jersey.com.bd, Jersey Freak): COD, WhatsApp pre-fill, call-to-order, zone delivery fees, inspect-on-delivery. Morise checkout must feel this familiar.
5. **Trust is a weak spot everywhere** (contradictory authenticity claims, stale dates, duplicated reviews, broken links). Morise's differentiator can be **honest, verified information**: dated promos that auto-expire, unit-labelled size charts, product-specific quality data, no fake counts.
6. **Navigation:** combine Jersey Nation's league → club depth with Jersey.com.bd's sleeve split and Jersey Freak's broad sport/accessory categories, and keep team browsing in the header (JCClub's omission).
7. **Filtering:** Jersey Freak's facet set is the benchmark; add edition, sleeve, customization-available and age group, and keep them in the URL.
