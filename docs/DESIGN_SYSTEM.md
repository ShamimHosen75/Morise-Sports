# Design System — Morise Sports

Status: **PENDING APPROVAL** · v0.1 · 2026-12-03
Machine-readable tokens: [`design/tokens/morise.tokens.json`](../design/tokens/morise.tokens.json) (W3C design-token format, ready to import as Figma variables).
Live reference: `design/previews/prototype.html` (every token below is used there).

## 1. Brand foundation

| Asset | File | Rule |
|---|---|---|
| Full logo (mark + wordmark) | `design/assets/brand/morise-logo-full.png` (2172×724, transparent) | Used unchanged. Wordmark is navy, so on navy or photo backgrounds it sits on a **white rounded chip** (8px radius, 5×10px padding). |
| Favicon / app mark | `design/assets/brand/morise-favicon-mark.png` (1254×1254, transparent) | Used unchanged on light backgrounds. On dark tab bars use the same white chip. |
| Open decision | — | A reversed (white wordmark) logo for dark surfaces would remove the chip. Needs owner approval; not created. |
| Asset quality note | — | Both PNGs show slightly rough anti-aliased edges around the lime/cyan swoosh. A vector (SVG/AI) master is recommended before production. |

Concept: **"Matchday programme."** Navy is the floodlit stadium where we tell stories (hero, 3D, customizer, kit builder, footer). White and light grey are the pitch-side shop where people compare and buy (catalog, PDP, cart, checkout, account). Lime is the referee's whistle: it marks the one action that matters on screen.

## 2. Colour

### Core palette (from brief)
| Token | Hex | Role |
|---|---|---|
| `color.brand.navy` | `#071526` | Dark background, primary text on lime, dark buttons |
| `color.brand.lime` | `#C6FF32` | Primary CTA fill, active state, key price on dark, promo accent |
| `color.brand.cyan` | `#00CFEA` | Stadium light, 3D rim light, labels/eyebrows on dark, focus ring |
| `color.neutral.white` | `#FFFFFF` | Light surface |
| `color.neutral.light` | `#F3F5F7` | Light section background |
| `color.neutral.surfaceDark` | `#243247` | Raised surface on navy |
| `color.text.primary` | `#101820` | Body text on light |
| `color.text.muted` | `#64748B` | Secondary text on white |
| `color.border.dark` | `#334155` | Borders on navy |
| `color.border.light` | `#E2E8F0` | Borders on light |
| `color.feedback.error` | `#DC2626` | Errors, out-of-stock tag text |
| `color.feedback.success` | `#16A34A` | Success icons/fills |

### Added support tokens (proposed, need approval)
| Token | Hex | Why |
|---|---|---|
| `color.text.mutedOnDark` | `#9FB0C6` | Secondary text on navy (8.3:1) |
| `color.surface.darkRaised` | `#0D2340` | Cards/inputs on navy, a step lighter than navy |
| `color.text.mutedOnLight` | `#56657A` | Secondary text on `#F3F5F7` (`#64748B` is only 4.35:1 there) |
| `color.feedback.successText` | `#15803D` | Success **text** (`#16A34A` is 3.3:1 on white) |
| `color.whatsapp` | `#25D366` | WhatsApp button fill only, navy text (9.25:1) |
| `color.placeholder` | `#FFF7D6` / `#7A5B00` | Design-only tag marking business data still needed |

### Contrast checks (WCAG 2.2)
| Pair | Ratio | Use |
|---|---|---|
| Lime on navy / navy on lime | 15.5 | ✅ CTA, prices on dark |
| Cyan on navy | 9.7 | ✅ eyebrows, links on dark |
| White on navy | 18.4 | ✅ |
| `#9FB0C6` on navy | 8.3 | ✅ muted on dark |
| Ink on white | 17.9 | ✅ |
| `#64748B` on white | 4.76 | ✅ small text OK |
| `#64748B` on `#F3F5F7` | 4.35 | ⚠️ large text only → use `#56657A` |
| Cyan on white | 1.89 | ❌ never as text on light; decoration only |
| Lime on white | 1.18 | ❌ never as text on light; use as fill with navy text, or a highlighter band under navy text |
| Error red on white | 4.83 | ✅ |

### Usage rules
- Max **one lime element per viewport group** (primary CTA). Secondary actions: white outline on dark, navy outline on light.
- Cyan is light, not ink: beams, rim lights, focus rings, eyebrow labels on navy.
- No gradients except: stadium radial (navy → `#12345A`), floodlight beams (cyan/lime → transparent), product image well (`#EEF2F6` → `#E3E9F0`).
- No glassmorphism. Shadows only on floating jersey (drop shadow) and overlays.

## 3. Typography

| Token | Family | Weight | Size / line | Tracking | Case | Use |
|---|---|---|---|---|---|---|
| `display.xl` | Barlow Condensed | 800 | 104 / 0.9 (desktop) · 56–68 (mobile) | −1% | UPPER | Hero headline only |
| `display.l` | Barlow Condensed | 800 | 72 / 0.95 · 44 | 0 | UPPER | Section statement (customizer, showcase) |
| `display.m` | Barlow Condensed | 800 | 52 / 0.95 · 34 | 0 | UPPER | Section titles |
| `display.s` | Barlow Condensed | 800 | 26–28 / 1 | 0 | UPPER | Card titles, drawer titles, combo names |
| `eyebrow` | Manrope | 700 | 13 / 1.4 | +8% | UPPER | Short section label on navy (cyan) |
| `body.l` | Manrope | 500 | 17 / 1.55 | 0 | Sentence | Hero/section lead |
| `body.m` | Manrope | 400–600 | 15 / 1.5 | 0 | Sentence | Default UI |
| `body.s` | Manrope | 500 | 13 / 1.45 | 0 | Sentence | Meta lines, hints |
| `label` | Manrope | 700 | 13–14 / 1.3 | 0 | Sentence | Form labels, filters |
| `price.l` | Manrope | 800 | 26 | 0 | — | PDP price |
| `price.m` | Manrope | 800 | 17 | 0 | — | Card price |
| `bangla` | Hind Siliguri | 500/700 | body sizes +1px | 0 | — | If Bangla approved |

Alternative display font: **Anton** (single weight, use only if Barlow Condensed is rejected).
Number print font on jerseys: needs a licensed varsity/block font for production; Barlow Condensed 800 used in previews.
Currency: `৳1,290` (taka sign, Indian/Bangla digit grouping via `en-IN`, no decimals). Struck regular price follows the current price. Discount `Save 11%` computed from the approved regular price, rounded down.

## 4. Spacing, grid, radius, elevation

- **Spacing scale (4px base):** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96.
- **Section padding:** desktop 64 top/bottom · tablet 48 · mobile 40.
- **Page gutters:** 1440 → 32px margins inside a 1376 container (content max 1376); 1920 → content max 1520 centred. Tablet 24px. Mobile 16px.
- **Grid:** 12 columns / 24px gutter (desktop) · 8 columns / 20px (tablet) · 4 columns / 16px (mobile).
- **Product grid:** 4 cols ≥1024 · 3 cols 768–1023 · 2 cols <768 (never 1).
- **Radius:** 4 (tags), 6 (size chips), 8 (buttons, inputs), 10 (options), 14 (cards), 16–20 (feature panels), 999 (pills, tabs).
- **Elevation:** `e0` flat with 1px border (default) · `e1` drawer/menu `0 10px 30px rgba(7,21,38,.25)` · `e2` floating jersey `drop-shadow(0 30px 40px rgba(0,0,0,.45))`. Overlay scrim `rgba(7,21,38,.55)`.
- **Breakpoints:** 360 · 390 · 768 · 1024 · 1440 · 1920. Layout switches at <768 (mobile) and <1024 (tablet nav → drawer).

## 5. Iconography
Lucide-style outline icons, 24px grid, 1.8px stroke, round caps. Core set: search, user, heart, bag, menu, close, home, grid, shirt, chevron, plus/minus, check, truck, rotate-3d, zoom, whatsapp (brand glyph, filled). Icons never carry meaning alone: every icon button has an accessible label.

## 6. Components (summary — specs in FIGMA_DESIGN_SPEC.md)

| Component | Variants | States |
|---|---|---|
| Button | primary (lime) · dark (navy) · outline-light · outline-dark · whatsapp · text-link | default, hover (+lift colour), focus (3px cyan ring, 2px offset), pressed, disabled (45% opacity), loading (spinner, label kept) |
| Size chip | default · selected · out-of-stock (struck, disabled) | hover, focus |
| Segmented control | 2–4 options | selected, focus |
| Tag/badge | New (lime) · 3D View (navy/cyan) · Customizable · Retro · Sale · Out of stock (red) · Pre-order · Ended | — |
| Price | large · medium · with regular+save · range | — |
| Product card | default · hover (zoom + back image) · out of stock · wishlisted · loading skeleton | — |
| Team tile | club · nation | hover, selected |
| Input / select / textarea | light · dark | default, focus, error (+message), disabled, filled |
| Checkbox / radio card | — | checked, focus, disabled |
| Quantity stepper | small · large | min/max reached |
| Header | desktop · tablet · mobile · mega-open | sticky |
| Mega menu | Football · Cricket · Jerseys · Sportswear · Accessories | keyboard focus |
| Cart line | regular · customized · kit group | qty change, remove |
| Drawer | cart · filters · size guide · mobile menu | open/closed |
| Modal | quick view · 360 viewer fullscreen | — |
| Toast | added to bag · error · copied | auto-dismiss 4s, pausable |
| Empty state | bag · wishlist · search · filters · 3D failed | — |
| Notice | info (cyan) · warning (amber) · placeholder | — |

## 7. Motion principles
1. **Product first.** Motion only moves the product or confirms an action. No decorative loops except the hero jersey float (6s ease-in-out, ±3% Y, ±1.5° rotate).
2. **Fast UI, slow camera.** UI 150–250 ms (`cubic-bezier(.2,.8,.2,1)`); camera and product transitions 600–1200 ms (`power3.inOut`).
3. **Never block shopping.** No intro loader; CTAs are interactive on first paint. Pinned scroll sections ≤ 1.5 viewport heights and skippable.
4. **Reversible.** Scroll animations scrub both ways.
5. **Reduced motion:** all float/rotation stops; camera moves become cross-fades; scroll scenes show their final frame.
Full storyboards: `docs/3D_ANIMATION_STORYBOARD.md`.

## 8. Content and honesty rules built into components
- Price component cannot show "Save" without an approved regular price.
- Low-stock tag only from inventory ≤ configured threshold; never hard-coded.
- Promo/combo cards require an end date and render an **Ended** state.
- Reviews block is hidden when there are no verified reviews.
- Yellow placeholder tag marks business data still missing (design files only, removed in production).
