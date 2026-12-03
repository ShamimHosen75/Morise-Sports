# Morise Sports

Premium 3D sports and jersey e-commerce for Bangladesh. Full brief: [MASTER_PROMPT.md](MASTER_PROMPT.md).

**Stage B — development (Option A: frontend-first MVP), light and dark themes.**
Approved by the owner on 2026-12-03. Design package from Stage A stays in `design/` and `docs/`.

## Run it

```bash
npm install
cp .env.example .env.local   # set VITE_WHATSAPP_NUMBER when the owner confirms it
npm run dev                   # http://localhost:5173
npm test                      # unit tests (pricing, validation, WhatsApp message)
npm run build                 # type-check + production build into dist/
```

Node 20+ recommended. The site is a static SPA: any static host works, but it needs a
"rewrite all paths to /index.html" rule (included for Vercel in `vercel.json`). **Not deployed yet**: deploy only with the owner's go-ahead.

## What's built

| Area | Where |
|---|---|
| Stadium 3D hero (entrance, product switch, scroll exit, idle float) | `src/sections/Hero.tsx`, `src/components/three/StadiumScene.tsx` |
| Scroll showcase (desktop 3D, mobile snap frames) | `src/sections/HomeSections.tsx`, `ShowcaseScene.tsx` |
| 360° viewer (drag, zoom, front/back/side, auto-rotate) | `JerseyStage.tsx`, `ViewerScene.tsx` |
| Jersey customizer with live name/number texture | `src/pages/CustomizePage.tsx` |
| Matchday Kit builder | `src/pages/KitBuilderPage.tsx` |
| Collections, team pages, search, filters (URL-synced) | `src/pages/CollectionPage.tsx`, `src/data/collections.ts` |
| Product page, size guide drawer, buy now | `src/pages/ProductPage.tsx` |
| Bag drawer + page, wishlist (localStorage) | `src/stores/`, `src/components/layout/Chrome.tsx` |
| Bangladesh checkout → WhatsApp hand-off (+ copy fallback) | `src/pages/CheckoutPages.tsx`, `src/lib/whatsapp.ts` |
| Light / dark theme toggle (follows system first) | `src/stores/theme.ts`, `src/index.css` |
| Help & policy pages, 404 | `src/pages/ContentPages.tsx` |

Honesty rules from the brief are built in: no order numbers or tracking (Option A), "not confirmed until we reply"
on the WhatsApp step, "Save x%" only with a real regular price, combos have end dates and an Ended state,
and every unconfirmed business value shows a yellow **To be confirmed** tag.

## Owner data still needed
See [docs/OWNER_CONFIG.md](docs/OWNER_CONFIG.md). Short version: WhatsApp number, delivery fees and times,
print fees, returns terms, real catalogue (products, prices, stock, photos), size chart, contact details.

## 3D
The jersey is a **procedural placeholder model** (no licensed GLB yet). See [docs/3D_ASSETS.md](docs/3D_ASSETS.md).
Shopping never depends on WebGL: every 3D view has a 2D fallback, and the footer has "Simpler view (no 3D)".

## Stack
Vite 5 · React 18 · TypeScript · Tailwind 3 · React Router 6 · Zustand · Three.js + React Three Fiber + Drei · GSAP + ScrollTrigger · Vitest.
3D and GSAP are lazy-loaded; the initial JS is about 100 KB gzipped.
