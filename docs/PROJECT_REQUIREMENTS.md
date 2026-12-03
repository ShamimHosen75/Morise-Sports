# Project Requirements

Source: `MASTER_PROMPT.md`. This document condenses it into testable requirements and lists what the business still has to supply.

## 1. Product

| Item | Value |
|---|---|
| Brand | Morise Sports — The Ultimate Sports Store |
| Market / currency | Bangladesh · BDT (৳), format `৳1,250` (no decimals on cards, 2 decimals not needed) |
| Language | English (Bangla via Hind Siliguri, if approved) |
| Tagline / slogan | Born to Play. Built to Win. · Your Team. Your Game. Your Identity. |
| Domains | morisesports.com (primary), morisesports.com.bd (alt) |

## 2. Priority tiers (MoSCoW)

**Must (launch)**
- Header + keyboard-accessible mega menus (Football, Cricket, Jerseys, Sportswear, Accessories), mobile drawer.
- Homepage with 3D stadium hero **and** static image fallback; shop-by-sport/league/club/nation; trending; new arrivals; combos; benefits; FAQ; footer.
- Collection template (one template for all ~17 collection screens) with facets, sort, URL state, Load more.
- Product detail page: gallery, kit-type siblings, edition switch, size, sleeve, qty, size guide, personalization entry, Add to cart / Buy now / Order on WhatsApp, delivery estimate.
- Jersey customizer (name, number, font, colour, badge) with **2D preview always available**, 3D when supported.
- Cart drawer + cart page; separate lines for different personalization.
- Bangladesh checkout: guest, name, mobile, optional email, division → district → area, address, landmark, notes, COD and WhatsApp.
- Order request screen honest to scope (Option A: "send on WhatsApp to confirm"; Option B: real order number).
- Size guide, Quality guide, Delivery, Returns, Privacy, Terms, FAQ, About, Contact, 404, empty states.
- Performance and accessibility targets (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, WCAG 2.2 AA).

**Should**
- 360° viewer on selected products; scroll-driven "More than just a jersey" showcase; Player vs Fan comparison; Build Your Matchday Kit; search suggestions; wishlist.

**Could**
- 3D mannequin dressing room; fabric explorer hotspots; accessories 3D showcase; Bangla language.

**Option B only**
- Accounts, login/registration, order tracking, admin dashboard, server-validated inventory/promotions, bKash/Nagad.

## 3. Content rules (non-negotiable)
- No fake reviews, counts, ratings, history, countdowns, low-stock, discounts or authenticity/licensing claims.
- Expired promotions auto-hide; design shows expired state.
- Crests and club logos only with authorization; otherwise text + product photography.
- Opening WhatsApp is never an order confirmation or a Purchase analytics event.
- Placeholder business data is visibly marked `[PLACEHOLDER]` in designs.

## 4. Business inputs needed (open decisions)

| # | Needed from owner | Blocks |
|---|---|---|
| 1 | Backend scope: Option A (frontend MVP) or Option B (Supabase full platform) | Account, tracking, admin, order confirmation screens |
| 2 | Logo variant for dark backgrounds (white/reversed wordmark) — supplied logo has a navy wordmark that is not readable on navy | Header on dark hero, footer |
| 3 | Business WhatsApp number, phone, address, trade licence, hours, socials | Footer, contact, WhatsApp flow |
| 4 | Delivery zones, fees, time estimates; customization processing time | PDP delivery block, checkout |
| 5 | Return & exchange terms | Policy pages, PDP |
| 6 | Customization rules: max name length, allowed characters, number range, fonts (with licences), print colours, badge list, fees | Customizer validation and pricing |
| 7 | Launch categories actually stocked (which sports, accessories) | Shop by sport, navigation |
| 8 | Product data: editions, fabrics, fits, size charts per product/supplier | PDP, size & quality guides |
| 9 | Product photography and 3D models (or budget to commission) | Hero, viewer, customizer realism |
| 10 | Team imagery/crest rights | Team rails, collection headers |
| 11 | Approved promotions/combos and their rules | Offers, combos, kit builder discount |
| 12 | Bangla language: yes/no | Typography, content |
| 13 | Payment roadmap (bKash/Nagad timing) | Checkout payment section |
