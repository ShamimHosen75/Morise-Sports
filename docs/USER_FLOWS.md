# Customer Journeys & User Flows

## Personas

| Persona | Context | Goal | Key needs |
|---|---|---|---|
| **Rafi, 22, Dhaka, football fan** | Mobile, Facebook ad → site | Club home kit with own name before a match | Fast team path, live name/number preview, clear price, COD |
| **Nusrat, 34, Chattogram, parent** | Mobile, searching "Bangladesh cricket jersey kids" | Kids' jersey in right size | Size guide in cm, delivery fee outside Dhaka, easy exchange info |
| **Tanvir, 28, team captain** | Desktop | 11 matching jerseys with names/numbers | Bulk add, separate lines per player, WhatsApp hand-off to confirm |
| **Arif, 19, collector** | Mobile, browsing | Retro jersey, compare Player vs Fan | Quality guide, honest edition info, photos/3D |

## Flow 1 — Discover → buy a jersey (primary)
```
Ad / search → Homepage hero ─(Shop Jerseys)→ Collection
     │                         └─(Shop by club rail)→ Team collection
Collection → filter (size, edition, sleeve) → Product card ─(Quick add size)→ Cart drawer
                                           └→ Product page → choose kit / edition / size / sleeve
                                                → [Add to cart] → Cart drawer → Checkout
                                                → [Buy now] → Checkout (this item only)
                                                → [Order on WhatsApp] → WhatsApp hand-off screen
```

## Flow 2 — Personalize a jersey
```
PDP "Add name & number" ─or─ Header "Customize" → Customizer
 1 Pick jersey (preloaded from PDP)        2 Edition · size · sleeve
 3 Name (validated live: length, A–Z, space, . ' -)   4 Number (range e.g. 0–99)
 5 Font / print colour / badge (only options configured for this product)
 → preview updates instantly (3D if supported, otherwise 2D front/back canvas)
 → price = base + name fee + number fee + badge fees  (shown as line items)
 → [Add customized jersey] → cart line keeps all fields; different names = different lines
 → note shown: "Preview is a visualization; final print may vary within production tolerance."
```
Errors: invalid character → inline message, preview not updated; number out of range → inline; product sold out in size → size disabled with "Out of stock".

## Flow 3 — Build Your Matchday Kit
```
Step 1 Sport (Football / Cricket / Training)
Step 2 Jersey (team → edition → size → sleeve → optional personalization)
Step 3 Add-ons (shorts, socks, ball, shin guards, bag, bottle) — each with size/qty
Step 4 Live presentation: items animate around jersey (3D) or appear in a grid (2D)
Step 5 Summary: items, variants, unit prices, configured bundle discount (if rule met), estimated total
 → [Add kit to cart] → kit stored as grouped lines, editable or removable as a group
 Edit / Reset available at every step; progress saved locally.
```

## Flow 4 — Checkout (Bangladesh)
```
Cart → Checkout (single page, 3 sections, guest)
 1 Contact: Full name · Mobile (01XXXXXXXXX, validated BD format) · Email (optional)
 2 Delivery: Division ▸ District ▸ Area/Upazila (dependent selects) · Address · Landmark (opt) · Notes (opt)
    → delivery zone resolved (Inside Dhaka / Outside Dhaka / …) → fee + estimate shown
 3 Payment: ○ Cash on Delivery  ○ Order on WhatsApp   (bKash / Nagad shown as "coming soon" only if approved)
 Order summary (sticky on desktop, collapsible on mobile): lines, subtotal, customization fees, discount, delivery, total
 → [Place order]
     Option A → Order request screen: pre-filled WhatsApp message + [Open WhatsApp] + [Copy details];
                copy says "Your order is not confirmed until Morise Sports replies on WhatsApp."
     Option B → server validates price/stock/promo → Order confirmation with real order number → SMS/WhatsApp update
```

## Flow 5 — Order tracking (Option B only)
```
/track → Order number + mobile → status timeline (Confirmed → Processing → Customization → Ready → Shipped → Delivered)
```
Option A: no tracking screen; footer shows "Questions about an order? WhatsApp us."

## Flow 6 — Learn before buying
```
PDP "Player or Fan?" link → Quality guide (product-specific comparison if data exists, otherwise general guide)
PDP "Size guide" → drawer: cm/in toggle, measuring illustration, fit note for this edition
```

## Flow 7 — Mobile navigation
```
Bottom bar: Home · Shop · Customize · Wishlist · Menu
Menu drawer → accordion: Football ▸ Leagues ▸ Clubs … ; Search on top; Offers, Matchday Kit, Help, WhatsApp
```

## Edge & empty states to design
Empty cart · empty wishlist · no search results (suggest teams, clear filters) · filter combination with 0 results · product out of stock (all sizes) · 3D failed to load (image fallback + notice) · WebGL unsupported (2D customizer) · promotion expired · network error on checkout (retry, details kept) · 404.
