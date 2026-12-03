# Sitemap & Information Architecture

`(B)` = only with Option B backend. `[T]` = rendered by a shared template, not a unique design.

```
/                                   Homepage
├── /shop                           Shop All                            [T: Collection]
├── /football                       Football landing                    [T: Collection + league rail]
│   ├── /football/clubs             Football Club Jerseys               [T]
│   ├── /football/national-teams    National Team Jerseys               [T]
│   ├── /football/league/:league    Premier League, La Liga, …          [T]
│   └── /teams/:team                Team collection (Real Madrid, Argentina, …) [T]
├── /cricket                        Cricket Jerseys                     [T]
│   └── /cricket/bangladesh         Bangladesh Cricket Collection       [T + campaign header]
├── /jerseys
│   ├── /jerseys/retro              Retro Jerseys                       [T]
│   ├── /jerseys/player-edition     Player Edition                      [T]
│   ├── /jerseys/fan-edition        Fan Edition                         [T]
│   ├── /jerseys/customized         Customized Jerseys                  [T]
│   └── /jerseys/kids               Kids' Jerseys                       [T]
├── /sportswear                     Sportswear                          [T]
├── /accessories                    Sports Accessories                  [T]
├── /equipment                      Sporting Equipment                  [T]
├── /new-arrivals                   New Arrivals                        [T]
├── /best-sellers                   Best Sellers (only with real sales data) [T]
├── /offers                         Offers & Combos (combo grid + active campaigns)
│   └── /offers/:combo              Combo detail
├── /product/:slug                  Product Detail (+ 3D viewer overlay, size guide drawer)
├── /customize                      Jersey Customizer (standalone)
│   └── /customize/:slug            Customizer preloaded with a product
├── /matchday-kit                   Build Your Matchday Kit
├── /search?q=                      Search results                      [T]
├── /wishlist                       Wishlist (local in A, synced in B)
├── /cart                           Cart page   (+ cart drawer on every page)
├── /checkout                       Checkout
├── /order/request                  Order request — WhatsApp hand-off (A)
├── /order/:id                      Order confirmation (B)
├── /track                          Order tracking (B)
├── /account                        Account: orders, addresses, wishlist (B)
├── /login  /register               Login & registration (B)
├── /guides/quality                 Jersey Quality Guide (Player vs Fan)
├── /guides/size                    Size Guide
├── /about                          About Us
├── /contact                        Contact
├── /faq                            FAQ
├── /delivery                       Delivery Information
├── /returns                        Return & Exchange Policy
├── /privacy                        Privacy Policy
├── /terms                          Terms & Conditions
└── /404                            Not found / error
```

## Category hierarchy (data model, not hard-coded pages)

```
Sport ─┬─ Football ─┬─ League (PL, La Liga, Serie A, Bundesliga, Ligue 1, Other)
       │            │     └─ Team (club)
       │            └─ Nations ─ Team (country)
       ├─ Cricket ──┬─ Bangladesh ─ Teams (national, BPL franchises if stocked)
       │            └─ International ─ Team
       ├─ Badminton, Basketball, Running, Gym & Fitness   (only if stocked at launch)
Product type: Jersey · Shorts · Training top · Tracksuit · Jacket · Socks · Ball · Bat · Racket · Bag · Bottle · …
Attributes:  Edition (Player, Fan, Kids, Training, Custom, Retro) · Kit (Home, Away, Third, Special)
             Sleeve (Half, Full) · Season · Size · Colour · Customizable (y/n) · Has 3D model (y/n)
Collections: saved filters over the attributes above (e.g. Retro = edition:retro)
Bundles:     Combo (fixed items) · Matchday Kit (rule-based)
```

Every collection screen in the brief (#2–#17) is a **saved query** rendered by the Collection template with an optional campaign header. Adding a new sport means adding data, not pages.

## Navigation

**Header (desktop ≥1024):** Logo · Home · Football ▾ · Cricket ▾ · Jerseys ▾ · Sportswear ▾ · Accessories ▾ · Customize · Offers · | Search · Account (B) · Wishlist · Bag (count)

| Mega menu | Column 1 | Column 2 | Column 3 | Feature tile |
|---|---|---|---|---|
| Football | Leagues: PL, La Liga, Serie A, Bundesliga, Ligue 1, Other | Featured clubs (12, configurable) | Nations (8) · Retro · Player / Fan edition | New-season kit image + CTA |
| Cricket | Bangladesh · International teams | Domestic league (if stocked) · Training jerseys | Cricket accessories | Bangladesh collection |
| Jerseys | Player · Fan · Kids · Retro · Customized | Half sleeve · Full sleeve | Quality guide · Size guide | Customizer promo |
| Sportswear | Training tops · T-shirts · Shorts · Tracksuits · Jackets · Gym wear · Pants | — | — | Collection image |
| Accessories | Football gear · Cricket gear · Badminton | Bags · Bottles · Socks · Caps · Wristbands | Fitness | Matchday Kit promo |

Behaviour: opens on click/Enter/Space and on hover-intent (150 ms); Esc closes; arrow keys move between columns; focus trapped while open; closes on outside click.

**Mobile (<1024):** top bar Logo · Search · Bag; bottom tab bar Home · Shop · Customize · Wishlist · Account/Menu. Drawer with accordion categories, search field, quick links (Offers, Matchday Kit, Track order (B)), contact.

**Footer:** Shop · Help (Size guide, Quality guide, Delivery, Returns, FAQ, Track order (B)) · Company (About, Contact, Privacy, Terms) · Contact block (WhatsApp, phone, address, hours, trade licence) · Socials · Newsletter · Payment methods.
