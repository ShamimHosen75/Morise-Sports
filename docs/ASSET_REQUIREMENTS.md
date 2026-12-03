# Asset Requirements

Every asset needs an entry in `docs/ASSET_LICENSES.md` (Stage B) with: source, creator, licence, commercial use, modification, redistribution, attribution. No competitor images, crests, logos or models are reused.

## Supplied (in repo)
| Asset | Path | Status |
|---|---|---|
| Full logo PNG 2172×724 transparent | `design/assets/brand/morise-logo-full.png` | ✅ Supplied. Needs vector master + reversed (white wordmark) version — owner decision |
| Favicon mark PNG 1254×1254 transparent | `design/assets/brand/morise-favicon-mark.png` | ✅ Supplied. Export 16/32/48/180/192/512 and SVG in Stage B |
| 3D feature inspiration (2 images) | `references/inspiration/` | Reference only, not for production |

## 3D models (GLB/glTF, Blender-compatible)
| # | Model | Spec | Priority | Suggested source |
|---|---|---|---|---|
| 1 | Half-sleeve football jersey | Clean quad topology, ≤80k tris, single UV set with front/back/sleeve islands, separate collar & cuff material slots, baked fold normal map | Must | Commission original (Blender/Marvelous Designer) |
| 2 | Full-sleeve football jersey | Same UV layout as #1 so textures are shared | Must | Commission |
| 3 | Cricket jersey (polo collar) | Same rules | Should | Commission |
| 4 | Sports shorts | ≤30k tris | Should | Commission |
| 5 | Generic mannequin | Neutral, no likeness, 2 poses | Could | Licensed stock (verify commercial licence) |
| 6 | Football | ≤10k tris | Should | Procedural or CC0 |
| 7 | Cricket bat | ≤10k | Could | Commission / licensed |
| 8 | Badminton racket | ≤10k | Could | Licensed |
| 9 | Sports bag, bottle, shin guards, socks | ≤10k each | Should (kit builder) | Commission / procedural |
| 10 | Stadium environment | Stylised tunnel/pitch, light cards, ≤50k, baked lighting | Must | Commission original |
| 11 | HDRI studio/stadium env map | 1k–2k, KTX2/RGBE | Must | Poly Haven CC0 |

## Textures
- Per jersey product: base colour (2048²), front/back/sleeve print layout on the shared UV template, optional normal/roughness. Produced from **authorised** design files from the supplier/brand owner.
- Fabric detail normals: mesh knit, interlock, piqué (tileable 1024²).
- Print fonts for names/numbers: licensed block/varsity font(s) with web + texture embedding rights.

## Photography (per product)
Front, back, side, fabric close-up, collar/badge close-up, on-model (optional). 2000px+ on light grey background (`#EEF2F6`), consistent lighting, WebP/AVIF exports. Category and team tiles need authorised imagery; until then, kit-colour illustrations (as in prototype).

## Content & data the owner must supply
Product catalogue (names, teams, seasons, editions, sleeve, sizes, SKUs, stock, prices, regular prices), size charts per supplier (cm), fabric/fit facts per product, customization rules and fees, delivery zones/fees/estimates, return & exchange policy, business contact details and trade licence, WhatsApp number, brand story, genuine reviews (if any), promotion rules with dates.

## Missing today (blockers for realism, not for design approval)
All 3D models, all product photography, licensed print font, team imagery rights, vector logo.
