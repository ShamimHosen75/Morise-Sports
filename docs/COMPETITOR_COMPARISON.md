# Competitor Comparison Matrix

Captured 2026-12-03. Sites: **JN** = thejerseynation.in · **JF** = jerseyfreakbd.com · **JB** = jersey.com.bd · **JC** = jcclub.in
Evidence column gives the page path read. "Obs." = directly observed in page markup. "Inf." = inference. "—" = not observed (may exist but was not seen). Visual and mobile behaviour were **not** tested (see REFERENCE_ANALYSIS.md, limits).

| # | Feature | Site | Observed functionality | Design strength | Usability weakness | Improvement | Morise Sports implementation | Evidence |
|---|---|---|---|---|---|---|---|---|
| 1 | League mega menu | JN | Obs. 8 top items by league/tournament, clubs listed under each, retro split clubs/countries | Deep, scannable football taxonomy | Several links point to wrong collections | Data-driven menu from one team table | Football mega menu: leagues column, featured clubs grid, nations, retro, editions; keyboard + click, not hover-only | `/` |
| 2 | Flat category nav | JF | Obs. 7 flat top items, no submenus; mobile links `#` | Broad sports coverage (badminton, bags, winter) | No league/club depth; broken mobile links | Add depth without losing breadth | "Accessories" and "Sportswear" mega panels with sport groupings | `/` |
| 3 | Sleeve-split nav | JB | Obs. Club & Country each split Half / Full sleeve | Matches local buying habit | Duplicated sleeve categories per group | Make sleeve a filter + quick chips | Sleeve as a facet and quick chip on every jersey listing | `/` |
| 4 | Team nav placement | JC | Obs. Header has no team menu; teams on homepage/footer | Big team tile grid on home | Team discovery hidden in header | Put teams in header | Header Football menu + homepage "Shop by club/nation" rail | `/` |
| 5 | Announcement bar | JN, JF, JC | Obs. marquee (JN), discount ladder (JF), delivery/COD/customization facts (JC) | Communicates key promises | JF campaign dates already expired | Admin-scheduled messages with end dates | Rotating, pausable bar; each message has start/end, auto-hides when expired | `/` all |
| 6 | Hero | JN, JB | Obs. JN storytelling slides; JB 4 image banners with empty alt text | Emotional storytelling (JN) | JB banners unreadable to screen readers | Real text in HTML over visuals | 3D stadium hero, HTML headline + 2 CTAs, image fallback, featured-kit switcher | `/` |
| 7 | Shop by team tiles | JN, JC | Obs. JN tabs Clubs / National Teams; JC 24 team tiles | Fast path to a team | Uses crest logos (licensing risk) | Licensed or wordmark-only tiles | Horizontal team rail with Clubs/Nations tabs; text + kit photo, crests only if licensed | `/` |
| 8 | Player quick links | JN | Obs. Messi, Ronaldo, Neymar, Yamal buttons | Taps fan identity | Name-rights risk; scope creep | Optional curated collections | Optional "Iconic numbers" collection if business approves | `/` |
| 9 | Collection filters | JF | Obs. Size, Type, Version, Season, Team, Sleeve, Discount, Price, Brand, Colour | Most complete facets | Colour facet showed sizes (data error) | Validated facet data | Facets: sport, league, team, country, season, type, edition, sleeve, age group, size, colour, price, availability, customizable, discount; URL-synced | `/category/jersey` |
| 10 | Collection filters | JN, JC | Obs. JN availability + price only; JC none | — | Hard to narrow 70–90 items | — | (as above) | `/collections/real-madrid-collection`, `/product-category/teams/barcelona/` |
| 11 | Sorting | JN, JB, JC | Obs. featured/best selling/A–Z/price/date (JN); popularity/rating/newest/price (JC) | Familiar options | "Popularity"/"rating" with few real reviews | Show only data-backed sorts | Featured, Newest, Price ↑, Price ↓, Name A–Z; Popularity only once real data exists | listed pages |
| 12 | Result count + pagination | All | Obs. counts and numbered pages; JF "Go to page" | Orientation | Numbered pages tiring on mobile | Accessible Load more + page URL | Count + "Load 24 more" button (keeps `?page=`), back-to-top | listed pages |
| 13 | Product card price | JB | Obs. sale + regular + "Save 21%" | Clear saving | Regular price not always struck in markup | Strike + % from real regular price | Price component: current (lime on dark / navy on light), struck regular, "Save X%" computed | `/` |
| 14 | Card CTAs | JB | Obs. "Buy Now" and "Order Now" both go to PDP | Strong action language | Two labels, same result → confusion | One clear primary + quick add | Card: Quick add (size popover) + wishlist; PDP: Add to cart / Buy now / WhatsApp | `/` |
| 15 | Stock indicator | JF | Obs. "Only 3 left", out-of-stock button | Stock-aware | Risk of fake scarcity | Show only real stock thresholds | "Low stock" only from live inventory ≤ configured threshold; OOS → Notify me (Option B) | `/category/jersey`, product |
| 16 | Badges | JF, JN | Obs. PRE ORDER, BEST SELLER, Sale, Sold out | Scannable | Best seller without data | Data-backed badges only | New, Pre-order, Sale, Low stock, 3D View, Customizable | listed |
| 17 | Edition handling | JN, JC | Obs. JN version badge; JC edition in product name in brackets, separate products | Clear per-product | Hard to compare | Edition switcher between sibling products | Edition segmented control on PDP switching sibling SKUs + compare link | product pages |
| 18 | Kit switcher | JN | Obs. Home/Away/Third tiles link sibling products | Great discovery | — | Keep | Kit-type tiles under title (Home/Away/Third/Special) | `/products/real-madrid-home-26-27-kit` |
| 19 | Size chart | JC | Obs. cm + inch tables, ±2.5 cm tolerance, "size up" advice | Most helpful | Two tables slightly different formats | One table, unit toggle | Size guide drawer: product-specific, cm/in toggle, measuring illustration, tolerance, fit note per edition | `/product/chelsea-...` |
| 20 | Size chart | JB | Obs. table without units, 3XL row missing | — | Ambiguous | — | (avoid) | product |
| 21 | Badge add-ons | JN | Obs. badges +₹100 / +₹200 as options | Transparent add-on pricing | No visual preview | Visual preview of badge | Customizer badge picker with preview + fee | product |
| 22 | Name/number customization | JC, JN | Obs. JC via WhatsApp only (+3 days); JN collection of "customize" products, no fields seen | Customization exists | No live preview, no price on page | On-page live preview + price | 3D/2D customizer with validated name/number, font, colour, live fee, separate cart lines | `/collections/customize-your-jersey`, JC product |
| 23 | Quality guide | JC | Obs. Player vs Fan vs Set comparison, who-it's-for advice | Educational, builds trust | Generic claims across all products | Product-specific data | Quality Guide page + PDP comparison module driven by per-product attributes | `/player-edition-vs-fan-edition/` |
| 24 | Combos | JB | Obs. 8 combos, "Save 24%", contents not explained | Good BD offer pattern | Hidden contents | Itemised combos | Combo cards list items + sizes; Matchday Kit builder | `/combos` |
| 25 | Multi-buy ladder | JN, JF | Obs. JN 1/2/3 jersey prices; JF 40/50/60% ladder | Increases basket size | JN 1-jersey bundle < shown price | Show computed per-cart saving | Configurable tier promos with live "you save" in cart | product, `/` |
| 26 | Full-set bundle | JC | Obs. "Complete the kit" + Home+Away+Third bundle | Cross-sell | — | — | "Complete your kit" rail on PDP → Kit builder | product |
| 27 | WhatsApp order | JB | Obs. "Order on WhatsApp" pre-filled with product, price, SKU, URL; "Call for order" | Very local, low-friction | No customer/size in message | Full cart-based message | WhatsApp message from cart incl. size, custom name/number, delivery zone + copy fallback; never treated as confirmed | product |
| 28 | WhatsApp support | JC | Obs. 3 WhatsApp CTAs (customize, queries, player vs fan) | Contextual help | — | — | Floating help button with topic options | product |
| 29 | Delivery fees | JB | Obs. Dhaka ৳70, suburb ৳80, outside ৳130; 1–2 / 1–5 days | Transparent | — | — | Zone-based fees from config (values TBD by owner) shown on PDP and checkout | `/shipping/policy` |
| 30 | Returns | JB | Obs. inspect in front of courier; no returns after | Locally familiar | Strict, customer pays both ways | Clear, friendly summary | Policy page + PDP summary; owner must approve terms | `/return/policy` |
| 31 | Delivery timeline | JN, JC | Obs. zone windows, customization +2–3 days (JN); dispatch 24–72h (JC) | Sets expectations | — | — | PDP "Delivery estimate" by zone + custom processing time (configurable) | shipping pages |
| 32 | Account | JB | Obs. orders, wishlist, payment history, support tickets, tracking | Complete | — | — | Option B only: account with orders, addresses, wishlist, tracking | `/` |
| 33 | Order tracking | JB, JN | Obs. link only (JB page robots-blocked) | — | Not verified | — | Option B: order ID + phone lookup with real status timeline. Option A: no tracking page | `/` |
| 34 | Wishlist | JB, JF | Obs. wishlist link / Favorite button | — | — | Guest wishlist | Local wishlist (A) / synced (B) | `/` |
| 35 | Reviews | JB, JC | Obs. review form with photos (JB); duplicated reviews (JC) | Photo reviews | Duplicates, empty states | Verified-purchase only | Reviews section hidden until genuine reviews exist | product |
| 36 | Trust strip | JF, JC, JN | Obs. "100% authentic" (JF), "Since 2018" (JC), "Premium quality" (JN) | Reassurance | Unverified/contradictory claims | Only verifiable statements | Benefits strip with owner-approved facts only (e.g. COD, delivery zones, exchange terms) | `/` |
| 37 | Physical trust | JF | Obs. trade licence no., outlet map links, hours | Strong local trust | — | — | Footer: business address, trade licence, hours (placeholders until supplied) | `/` |
| 38 | EMI | JB | Obs. EMI modal with empty table | — | Empty modal | — | Not in scope until payment gateway approved | product |
| 39 | Video content | JF | Obs. "Watch & Discover" YouTube row | Engagement | Heavy | — | Optional later; not in MVP | `/` |
| 40 | Footer | All | Obs. policies, contact, socials, newsletter | Complete | — | — | Dark footer: shop links, help, policies, contact, socials, newsletter, payment methods | `/` |
| 41 | Checkout | All | Not observed (no cart actions taken by rule) | — | — | — | BD checkout designed from brief (division → district → area) | — |
| 42 | Mobile nav / responsive | All | **Not tested** (no live browser) | — | — | — | Designed from first principles; verify competitors in a visual pass | — |
| 43 | Performance / a11y | All | **Not measured**. Only observed: empty alt text on JB hero banners | — | — | — | Targets per brief: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, WCAG AA | — |

## Summary: what Morise takes from whom

| Source | Adopt | Avoid |
|---|---|---|
| The Jersey Nation | League → club mega menu, Clubs/Nations tabs, kit-type sibling tiles, per-badge pricing, spec table | Broken links, under-filtered listings, bundle price confusion |
| Jersey Freak BD | Facet set, BDT price format, broad sport/accessory categories, stock-aware cards, physical trust details | Contradictory authenticity claims, stale campaign dates |
| Jersey.com.bd | Buy Now + WhatsApp pre-fill + call, zone delivery fees, Bangladesh cricket category, combos, sleeve split, account/tracking | Ambiguous dual CTAs, hidden combo contents, unit-less size chart |
| JCClub | Shop by team, quality guide, cm/inch size guide with advice, complete-the-kit, contextual WhatsApp help | Customization only via chat, missing filters, unverified stats |
