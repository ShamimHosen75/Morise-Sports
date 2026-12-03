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

## The Jersey Nation 26/27 club jerseys

- **Source:** https://thejerseynation.in/collections/new-clubs-26-27-jerseys (product data and images
  from the store's public product feed).
- **Permission:** On 2026-12-03 the person running this project stated in the project thread that the
  owner of thejerseynation.in is their brother and gave permission to use the product photos ("I hav
  permission from owner., he is my brother").
- **What is used:** 106 jerseys (Fan Kit, Master Version and Player Version; Home / Away / Third of 20
  clubs), their names, prices and all 177 product photos, converted to WebP by
  `scripts/fetch-jersey-nation.mjs` and stored in `public/products/jn/`. Not imported: the
  "<Player> Version" name-printed listings, the separate full-sleeve listings (used only to offer a
  full-sleeve option and fee), and Real Madrid / FC Barcelona Player Version (already on the site).
- **Prices:** the source prices are in INR. They are converted at about 1.40 BDT per INR, rounded to a
  price ending in 90, and tagged "To be confirmed" on the site until the owner sets BDT prices.
- **Rule:** same no-people rule as above; all 177 photos were checked by eye on 2026-12-03 and show only
  jerseys (some Fan Kit photos also show the matching shorts).

## Other assets

- Logo and favicon: supplied by the owner, used unchanged.
- Product images: only the real product photos above. The site shows no drawn or 3D-generated jerseys;
  products without a photo are hidden until one is added (`PRODUCTS` in `src/data/catalog.ts`).
- Fonts: Barlow Condensed, Manrope, Hind Siliguri (SIL Open Font License, via Fontsource).
