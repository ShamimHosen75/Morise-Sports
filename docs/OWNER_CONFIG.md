# Owner configuration checklist

Everything below is a **placeholder** today. The site shows a yellow "To be confirmed" tag wherever one of these values appears.
Replace the value, then set its `placeholder` flag to `false` (or `STORE.catalogIsSample` to `false` for the catalogue).

| What | File | Current placeholder |
|---|---|---|
| WhatsApp business number | `.env.local` → `VITE_WHATSAPP_NUMBER` (digits, e.g. `8801XXXXXXXXX`), or `DEMO_WHATSAPP_NUMBER` in `src/config/business.ts` | **Dummy** `8801700000000` so the flow works; tagged "Demo number" in the UI. Must be replaced before launch |
| Delivery zones, fees, times | `src/config/business.ts` → `DELIVERY_ZONES`, `zoneForDistrict` | Inside Dhaka ৳70 / 1–2 days · Outside Dhaka ৳130 / 2–4 days |
| Printing time | `src/config/business.ts` → `CUSTOMIZATION_PROCESSING` | +2 days |
| Returns / exchange terms | `src/config/business.ts` → `RETURNS` | Generic size-exchange wording |
| Email, phone, address, hours | `src/config/business.ts` → `STORE` | hello@morisesports.com, dummy phone 01700-000000, Dhaka |
| Name/number rules and fees, fonts, colours, badges | `src/config/customization.ts` | 12 letters, 0–99, name ৳150, number ৳100, badges ৳200/৳250 |
| Catalogue: products, prices, stock, sizes, descriptions | `src/data/catalog.ts` | 32 sample products (`catalogIsSample: true` shows the preview banner) |
| Combo offers and end dates | `src/data/catalog.ts` → `COMBOS` | 3 sample combos |
| Size chart | `src/pages/ContentPages.tsx` → `ADULT`, `KIDS` | Generic measurements |
| Product photos | Not wired yet | Products are drawn from their colours (`src/components/art/jerseyArt.ts`) |
| Reversed (white) logo | `public/` | Navy logo on a white chip in dark areas |
| Privacy policy, terms, trade licence | `src/pages/ContentPages.tsx` | Short honest summaries, marked for legal review |

Team names are used as product labels only. No crests, sponsor marks or third-party photos are included; confirm the rights for any team artwork you add.
