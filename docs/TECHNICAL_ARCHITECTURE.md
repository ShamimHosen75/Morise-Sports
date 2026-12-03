# Technical Architecture (proposal — nothing is built yet)

## Recommendation
**Option B (full platform) with a phased launch**, if Morise Sports will trade as a real store: Next.js + Supabase from day one, but ship storefront + COD/WhatsApp order capture first, then accounts, tracking and admin. Choose **Option A** only for a short validation period with a small catalogue managed by one person.

## Option A — Frontend-first MVP
| Area | Choice |
|---|---|
| App | Vite + React + TypeScript (or Next.js static export) |
| Catalogue | JSON/TS config in repo (`src/data`), edited via PRs |
| Cart & wishlist | Zustand + localStorage |
| Orders | Checkout builds a WhatsApp message (`wa.me/<number>?text=`) + copy fallback. No database, no order ID |
| Accounts / tracking / admin | None. Screens hidden |
| Hosting | Vercel static |
| Pros | Fast to launch, near-zero running cost, no personal data stored |
| Cons | Prices/stock not validated, every order manual, no tracking, catalogue edits need a developer, analytics can't record real purchases |

## Option B — Full e-commerce platform (recommended)
| Area | Choice |
|---|---|
| App | Next.js (App Router) + TypeScript + Tailwind; SSR/ISR for SEO on product and collection pages |
| 3D | Three.js + React Three Fiber + Drei, lazy loaded client islands |
| Animation | GSAP + ScrollTrigger; Motion for UI micro-interactions |
| State | Zustand (cart UI), TanStack Query (server data) |
| Backend | Supabase: Postgres, Auth (phone OTP + email), Storage (images, GLB), Row Level Security, Edge Functions for order creation |
| Orders | Server function validates price, stock, promo; creates order idempotently; reserves stock in a transaction; status history |
| Payments | COD + WhatsApp at launch; bKash/Nagad via approved gateway later (webhook verification) |
| Admin | Next.js `/admin` routes, role-protected (products, inventory, orders, promotions, content, settings) |
| Validation | Zod + React Hook Form, shared schemas client/server |
| Testing | Vitest, Playwright, ESLint, Prettier |
| Hosting | Vercel + Supabase (Singapore region for BD latency) |
| Pros | Real orders and tracking, safe pricing, owner manages catalogue, scalable |
| Cons | More build time, monthly running cost, personal-data responsibility |

### Data model (Option B)
`sports, leagues, teams, categories, products, product_variants (size, sleeve, edition, sku, price, regular_price), inventory, inventory_movements, product_images, model_assets, customization_options, bundles, bundle_items, promotions, coupons, delivery_zones, orders, order_items (incl. custom_name, custom_number, font, colour, badge, fee), order_status_history, customers/profiles, addresses, payments, shipments, settings, audit_logs, roles`.

### Security (Option B)
RLS on every table; service-role key only in server functions; server-side price/stock/discount validation; idempotency keys on order creation; rate limiting on checkout and OTP; input sanitisation; signed URLs for uploads; audit log for admin actions; no secrets in client env.

## Shared front-end architecture (either option)
```
app/ or src/routes/   pages per SITEMAP.md
components/ui         Button, Chip, Price, Tag, Input, Drawer, Modal, Toast
components/commerce   ProductCard, Filters, CartLine, Checkout forms
components/three      Canvas host, JerseyModel, Viewer, Lights, Fallback
sections/             Hero, TeamRail, Showcase, Customizer, KitBuilder…
config/               delivery zones, customization rules, promos, nav
stores/               cart, wishlist, customizer
lib/                  price maths, whatsapp message, analytics
```
- One `<Canvas>` per page, mounted only when in viewport; `frameloop="demand"` outside the hero.
- Shopping never depends on WebGL: every 3D section has a static or 2D equivalent.
- Analytics events per brief; `Purchase` only from Option B confirmed orders.

## Performance plan
LCP element = hero poster image (preloaded AVIF); 3D bundle code-split; fonts self-hosted with `font-display: swap` and subset; images via Next/Image (AVIF/WebP); product grids are plain HTML. Budgets: JS on PLP < 170 KB gz; hero 3D assets ≤ 2.7 MB loaded after LCP.
