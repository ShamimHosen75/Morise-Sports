# Asset licences and permissions

## Jersey Freak BD product photos and product data

- **Source:** https://jerseyfreakbd.com/ (images served from admin.jerseyfreakbd.com).
- **Permission:** On 2026-12-03 the store owner stated in the project thread that jerseyfreakbd.com is
  their own brand and authorised Morise Sports to use its product images freely
  ("this is my brand. don't copywrite issue. you can use feel free").
- **What is used:** product names, prices (copied 2026-12-03) and one main product photo per jersey,
  converted to WebP by `scripts/fetch-photos.mjs` and stored in `public/products/`.
- **Rule from the owner:** no avatar, model or people photos anywhere on the site. Each photo is
  checked by eye before it is committed; any photo showing a person goes in the script's `EXCLUDE` list.
- **Note:** the jerseys show club and national-team crests and sponsor marks that belong to their
  respective owners. The owner is responsible for having the right to sell and show those products.

## Player Version 26/27 kit photos (Real Madrid, FC Barcelona)

- **Source:** 16 photos the owner uploaded to the project on 2026-12-03 for these products (Home / Away /
  Third kits, front, back and crest close-ups). Converted to WebP and stored in `public/products/kits/`.
- **Rule:** same no-people rule as above; all 16 were checked by eye and show only the jerseys.

## Other assets

- Logo and favicon: supplied by the owner, used unchanged.
- Drawn jersey and gear illustrations: generated in code (`src/components/art/jerseyArt.ts`).
- Fonts: Barlow Condensed, Manrope, Hind Siliguri (SIL Open Font License, via Fontsource).
