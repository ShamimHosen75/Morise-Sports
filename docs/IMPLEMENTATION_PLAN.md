# Implementation Plan

Stage B starts only after the owner sends exactly **APPROVED — START DEVELOPMENT** and picks a backend option.

| Phase | Scope | Depends on | Exit check |
|---|---|---|---|
| 05 Foundation | Framework, tokens → Tailwind config, fonts, base components (Button, Chip, Price, Input, Drawer, Modal, Toast), layout shell, CLAUDE.md | Approval | Storybook-style component page matches Figma |
| 06 Main website | Header + mega menu + mobile nav, Home (static hero poster), Collection template with URL filters, PDP, content pages | Product data sample | Playwright: browse → PDP on 390 and 1440 |
| 07 3D & animation | Hero scene, scroll showcase, 360 viewer, accessories podium; fallbacks | Jersey GLB + stadium | Lighthouse LCP ≤ 2.5s with 3D lazy |
| 08 Customization | Name/number engine (CanvasTexture), 2D fallback, kit builder, mannequin (if approved) | Print font licence, customization rules | Unit tests for validation + price |
| 09 Commerce | Cart, wishlist, checkout (BD address data), WhatsApp message, COD | Delivery zones/fees | E2E checkout + message snapshot test |
| 10 Backend & admin (Option B) | Supabase schema, RLS, order function, auth, tracking, admin | Option B approval | RLS tests, concurrency test on stock |
| 11 Optimisation & QA | Perf, a11y (axe), security review, Figma comparison report | — | QA_REPORT.md, VISUAL_COMPARISON.md |
| 12 Deployment prep | Env config, docs, launch checklist | Owner authorisation | No public deploy without go-ahead |

## Rough effort (one senior dev, indicative only)
Option A: about 5–7 weeks. Option B: about 10–14 weeks. 3D realism depends on model delivery, which usually sets the critical path.

## Order of value
1. Fast, honest shopping on mobile (nav, PLP, PDP, cart, COD/WhatsApp).
2. Customizer with live preview (the clearest gap in all four references).
3. Hero and showcase 3D.
4. Kit builder, mannequin, fabric explorer.
