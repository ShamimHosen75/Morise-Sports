# Figma Design Specification

File name: **MORISE SPORTS — E-commerce UI/UX Design System**
Status: PENDING APPROVAL · v0.1
Visual source of truth until the Figma file exists: `design/previews/prototype.html` (screens) and `design/previews/index.html` (concepts, system, wireframes, storyboards). Tokens: `design/tokens/morise.tokens.json`.

> Figma file: https://www.figma.com/design/mxPsJBTi1gvvBfvLDMteM3. The account is on Figma Starter (3 pages max), so the 13 pages below are labelled sections across 3 pages: Strategy (00–03), System (04–05), Product UI (06–12).
>
> This thread did not author the Figma file. A separate project thread is building it in Figma from this spec. This document is written so any designer or tool can reproduce the file exactly.

## Conventions
- **Frame names:** `<Breakpoint>/<Screen>` e.g. `Desktop 1440/01 Home`, `Mobile 390/19 PDP`.
- **Layer names:** `Section/Hero`, `Card/Product`, never "Frame 123".
- **Components:** `Category/Name` with properties, e.g. `Button` (variant=primary|dark|outline-light|outline-dark|whatsapp, size=md|lg, state=default|hover|focus|pressed|disabled|loading, icon=boolean).
- **Variables:** import tokens as collections `Color`, `Spacing`, `Radius`, `Type`; mode `Light`/`Dark` for semantic colours.
- **Auto Layout everywhere;** sections fill container width; cards hug height.
- **Placeholder data:** style `Tag/Placeholder` (yellow) on any business fact not yet supplied.

## Pages

| Page | Contents |
|---|---|
| 00 — Cover | Logo on white chip over navy, title, "v0.1 · Design status: PENDING APPROVAL", date |
| 01 — Research & References | Matrix table from `COMPETITOR_COMPARISON.md`, 4 reference summary cards, "Gaps Morise owns" board, note: screenshots pending visual pass |
| 02 — Information Architecture | Sitemap tree (`SITEMAP.md`), category data model, mega-menu map, 7 user flows (`USER_FLOWS.md`) as FigJam-style connectors |
| 03 — Wireframes | Grey low-fi: Home, PLP, PDP, Customizer, Cart, Checkout, Mobile nav (desktop + mobile each) |
| 04 — Design System | Colour swatches with contrast labels, type scale, spacing, grids (12/8/4 col), radius, elevation, icons, motion principles |
| 05 — Components | All components below with every state |
| 06 — Desktop UI | 1440 frames (1920 reference for Home and PLP) |
| 07 — Tablet UI | 768 and 1024 frames for Home, PLP, PDP, Customizer, Checkout |
| 08 — Mobile UI | 390 frames for all core screens, 360 for Home, PDP, Checkout |
| 09 — 3D & Motion Storyboards | 7 storyboards from `3D_ANIMATION_STORYBOARD.md` |
| 10 — Interactive Prototype | Flows: Discover→Buy, Personalize, Matchday Kit, Checkout→WhatsApp, Mobile nav |
| 11 — Admin Dashboard | Placeholder page: "Only if Option B approved" |
| 12 — Developer Handoff | Token table, component specs, breakpoints, asset references, animation specs |

## Screen inventory and templates

The brief lists 42 screens. Similar screens share a template so there are **19 unique designs**.

| # | Screen | Template / frame | In HTML prototype |
|---|---|---|---|
| 1 | Homepage | `Home` | ✅ Home |
| 2–17 | Shop All, Club, National, Cricket, Bangladesh Cricket, Retro, Player, Fan, Customized, Kids, Sportswear, Accessories, Equipment, New Arrivals, Best Sellers, Combo Offers | `Collection` template + optional campaign header (Bangladesh Cricket, Retro, Combos use header variants) | ✅ Collection (template), combos on Home |
| 18 | Product listing | `Collection` | ✅ |
| 19 | Product detail | `PDP` | ✅ Product |
| 20 | 3D product viewer | `PDP / Viewer overlay` (fullscreen modal) | Entry point on PDP; storyboard |
| 21 | Jersey customizer | `Customizer` | ✅ (working 2D preview) |
| 22 | Build Your Matchday Kit | `Kit Builder` | ✅ |
| 23 | Quality guide | `Guide` | ✅ |
| 24 | Size guide | `Guide` section + `Drawer/Size guide` | ✅ |
| 25 | Search results | `Collection` + search header; empty state | ✅ empty state |
| 26 | Wishlist | `Collection` grid variant | ✅ (mobile tab) |
| 27 | Cart page | `Cart` (desktop: lines left, summary right) | Lines + summary shown in checkout and drawer |
| 28 | Cart drawer | `Drawer/Cart` | ✅ (click bag icon) |
| 29 | Checkout | `Checkout` | ✅ |
| 30 | Order request / confirmation | A: `Order/WhatsApp hand-off` · B: `Order/Confirmation` | ✅ A version |
| 31 | Order tracking | `Track` (B only) | Spec only |
| 32 | Customer account | `Account` (B only) | Spec only |
| 33 | Login & registration | `Auth` (B only) — phone + OTP or email | Spec only |
| 34–40 | About, Contact, FAQ, Delivery, Returns, Privacy, Terms | `Content page` template: dark title band + 760px reading column + side nav | Spec only |
| 41 | Empty states | `States` board | ✅ |
| 42 | Error & 404 | `404` | ✅ |

## Component specs

**Header (desktop 68px, mobile 58px):** navy, 1px `border.dark` bottom, sticky. Left logo chip (42px). Centre nav 8 items, 14px/600, 3px lime underline on hover/open. Right icons 40px circles; cart count badge lime 17px. Announcement bar above: lime, 13px/700 navy, rotates every 6s, pause on hover/focus, each message has an end date.

**Mega menu:** full-width panel `#0C1D33`, 28px padding, 3 link columns + 1 feature tile (kit image, eyebrow, display.s title, primary button). Column heads cyan 13/700. Opens on click/Enter/Space and hover-intent 150ms; Esc closes and returns focus to trigger.

**Mobile nav:** header (menu, logo, search, bag) + bottom tab bar (Home, Shop, Customize, Wishlist, Menu; 22px icons, 11px labels, lime active). Drawer: search field, accordion categories in display.s, CTA stack (Customize, Matchday Kit, WhatsApp).

**Hero (desktop 640–720px tall):** 2 columns (copy 1fr / scene 1.1fr). Copy: eyebrow cyan, display.xl two lines (line 2 lime), body.l max 460px, primary + outline buttons. Scene: floodlight beams (cyan 45%→0, lime 30%→0), pitch ellipse lines lime 35%, giant "MORISE" ghost type 4% white, particles, floating jersey 420px with e2 shadow. Bottom bar: 4 kit thumbnails 46px (selected = lime border), current product name (Barlow 20) + team/edition/price, "Scroll to explore". Mobile: copy first, scene 330px, thumbnails below.

**Product card:** radius 14, 1px border. Image well 4:5 gradient. Badges top-left; wishlist 36px circle top-right. Body: meta (team · season · edition · sleeve) 12px muted, name 15/800, price row, size quick-add chips (desktop only), full-width dark button "Choose size" or "Notify me" (OOS). Hover: image scale 1.05 (300ms), swap to back image. Skeleton loading variant.

**PDP:** gallery 72px thumbs + main well (min 520px, mobile 360) with 360° and fabric pills. Info: meta, title display (46), price.l + was + save, kit tiles (Home/Away/Third, 64px), edition segmented control + "Player or fan?" link, sleeve segmented, size chips + "Size guide" link, stock line (success text), personalise panel (navy), qty + Add to bag (dark) + Buy now (lime) + Order on WhatsApp (green). Delivery panel with zone fees. Accordions: Description, Fabric fit & care, Delivery & returns, Customization terms. Mobile: purchase block sticky above tab bar.

**Customizer:** navy section. Left: preview panel (radial navy) min 460px, Front/Back toggle, "2D preview · 3D when supported" pill, print disclaimer. Right: jersey select, name (max 12, A–Z space . ' -) with live counter and error state, number (0–99), font select, colour swatches 34px, badge checkbox with fee, size chips, price breakdown (jersey, name, number, badge, total lime), primary CTA disabled while invalid.

**Kit builder:** steps pills (lime done), orbit preview (central jersey, add-ons animate to fixed slots), sport tabs, jersey row, add-on option list (checkbox cards with price), totals with discount rule, Add kit / Reset.

**Cart drawer:** 420px right drawer, title display.s, lines (72px thumb, name, edition · sleeve · size, print line + fee, mini stepper, remove), summary, Checkout (lime) + Order on WhatsApp (outline). Empty state.

**Checkout:** 3 numbered boxes (Contact, Delivery, Payment) left; sticky summary right. Mobile phone format hint. Division → District dependent selects; zone notice shows fee (demo value). Payment radio cards: COD, WhatsApp; bKash/Nagad disabled "after approval". Primary button shows total.

**Order request (Option A):** step label, title, amber "Not confirmed yet" notice, message preview (monospace, green tint), Open WhatsApp (disabled until number supplied), Copy order details, analytics note.

## Prototype connections (page 10)
1. Home hero "Shop Jerseys" → Collection → card → PDP → Add to bag → Cart drawer → Checkout → Order request.
2. Home customizer teaser → Customizer → type name/number (variables) → Add → Cart drawer.
3. Home kit teaser → Kit builder → toggle add-ons (component swap) → Add kit → Cart drawer.
4. Header Football → Mega menu → La Liga → Collection.
5. Mobile: tab bar Menu → Drawer → Football accordion → Collection.
Transitions: Smart Animate 250ms ease-out for UI; 600ms for hero kit switch.

## Responsive behaviour
| Element | ≥1024 | 768–1023 | <768 |
|---|---|---|---|
| Nav | inline + mega | drawer | drawer + bottom tab bar |
| Hero | 2 columns | stacked, scene 420 | stacked, scene 330, full-width CTAs |
| Product grid | 4 | 3 | 2 |
| Filters | left sidebar 260 | drawer + chips | drawer + sort sheet |
| PDP | 2 columns | 1 column | 1 column, sticky buy bar |
| Customizer / Kit | 2 columns | 1 column | 1 column, sticky price |
| Checkout | form + sticky summary | stacked | stacked, collapsible summary |
| Footer | 4 columns | 2 | 1 |
