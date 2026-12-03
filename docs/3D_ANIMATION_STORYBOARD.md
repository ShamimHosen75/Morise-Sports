# 3D & Motion Storyboards

Status: PENDING APPROVAL. Visual frames: `design/previews/index.html#storyboards`.
These are plans for Stage B. Nothing here is implemented, and no frame in the previews is a WebGL render.

Shared rules: one renderer and one canvas per page; GSAP owns camera and scroll timelines, React Three Fiber owns per-frame idle motion (never both on the same transform); every scene has a static image fallback and an HTML text layer; `prefers-reduced-motion` → final frame, cross-fades only; mobile caps DPR at 1.5, particles ×0.3, shadows baked.

## SB-01 · Stadium hero (`StadiumHeroAnimation`, `JerseySwitchAnimation`)
| Stage | Time | Camera | Object | UI / HTML | Easing |
|---|---|---|---|---|---|
| 0 First paint | 0 ms | — | Poster image of the hero (LCP element) | Headline, CTAs, nav already interactive | — |
| 1 Stadium arrival | 0–900 ms after canvas ready | Fixed, FOV 35, pos (0,1.2,6) | Floodlight cones fade 0→1, ghost "MORISE" type 0→4% | — | power2.out |
| 2 Jersey entrance | 300–1500 ms | Dolly 6→5 | Jersey from y −0.6, rotY −35° → 0°, scale .92→1; rim light cyan up | — | power3.out |
| 3 Presentation | 1500 ms → | Still | Idle float ±0.04 y, ±1.5° z, 6 s loop; particles drift | Bottom bar fades in | sine.inOut |
| 4 Product switch (on thumbnail click/arrow keys) | 0–800 ms | Reframe ±0.2 x | Current jersey exits x +1.2, rotY +60°, fade; new texture swaps; enters from x −1.2 | Title, price, link cross-fade at 400 ms; `aria-live=polite` announces name | power3.inOut |
| 5 Scroll exit | scrubbed over 100 vh | Dolly to 3.2, tilt down 8° | rotY 0→25° | Hero copy translateY −40, opacity 0 | scrub 0.6 |
Trigger: canvas loads after LCP via `requestIdleCallback`; on mobile only if device memory ≥4 GB and not Save-Data. Fallback: poster image + CSS float. Never blocks the Shop button.

## SB-02 · "More than just a jersey" scroll showcase (`ScrollProductAnimation`)
Pinned 150 vh max, skippable with a "Skip to shop" link.
| Scroll % | Camera | Jersey | Overlay copy |
|---|---|---|---|
| 0 | Front, dist 5 | Front, floating | "More than just a jersey." |
| 20 | Orbit 70° to side | rotY 70° | "Cut for movement" (verified fit text) |
| 40 | Close to collar, dist 1.6 | — | Collar & fabric callout (supplier data only) |
| 60 | Pull back to 3 | rotY 180° (back) | "Your name here" |
| 75 | Hold | Name/number zone pulses lime outline | Number placeholder |
| 90 | Return to full view | rotY 200° | CTA "Customize your jersey" appears |
Reverse scroll plays backwards (scrub). Mobile: 4 static frames in a horizontal snap scroller (as in the prototype).

## SB-03 · 360° viewer (`JerseyViewer`)
Triggered from PDP "360° view" → fullscreen dialog. Drag/touch rotate (inertia 0.92), pinch/wheel zoom 0.7–1.8, buttons Front/Back/Side/Reset/Auto-rotate/Pause, keyboard arrows rotate 15°, +/− zoom, Esc closes. Load: GLB (Draco) + KTX2 textures; progress shown in bytes. Fallback when no model: photo gallery with "3D not available for this product" (never fake 360 from one image).

## SB-04 · Customizer live render (`JerseyCustomizerAnimation`)
| Event | Response | Duration |
|---|---|---|
| Typing name | CanvasTexture redraw on next frame (debounced 60 ms); camera eases to back view if on front | 400 ms camera |
| Invalid char | Input error state, texture unchanged | — |
| Number change | Redraw; number scale-in 0.9→1 | 200 ms |
| Colour / font | Redraw, no camera move | — |
| Badge toggle | Camera to sleeve, badge decal fades in, return | 900 ms |
| Add to bag | Snapshot canvas → cart thumbnail; bag icon count bumps | 300 ms |
2D fallback: SVG/canvas front & back (exactly as in the prototype) with the same validation and price.

## SB-05 · Mannequin dressing room (`MannequinAnimation`) — *Could*
Generic mannequin turntable (rotY 0→360 on drag), poses: neutral / match-ready (pre-baked, cross-fade 500 ms). Garments are pre-fitted meshes per sleeve type; size selection changes only the label, not the mesh (no fit prediction claim). Fallback: front/back product photos on flat mannequin.

## SB-06 · Matchday kit builder (`KitBuilderAnimation`)
| Event | Object | Camera | Duration |
|---|---|---|---|
| Open | Jersey centre, 6 empty slots shown as faint rings | Slight orbit idle | 600 ms |
| Add item | Item flies from its option row position to its slot, scale .4→1, settles with small bounce | — | 450 ms back.out(1.4) |
| Remove item | Item scales to .4, fades | — | 300 ms |
| Totals | Number tween to new total | — | 250 ms |
| Reset | All items out, staggered 60 ms | — | 400 ms |
2D fallback: the same slots as an image grid (prototype shows CSS version).

## SB-07 · Accessories podium (`AccessoriesShowcaseAnimation`)
Shared viewer: one turntable, product swaps (exit down 0.3 + fade 300 ms, enter up 400 ms). Auto-rotate 12 s/rev, pauses on hover/focus. Zoom on click to 1.4. Studio lighting with cyan floor glow. Mobile: static photos in snap carousel.

## SB-08 · Fabric explorer (`FabricExplorerAnimation`) — *Could*
Hotspots (collar, sleeve, badge, back print, seam, fabric, ventilation) only where supplier close-ups exist. Select → camera flies 900 ms to hotspot, highlight ring, info card (verified text only); Reset view returns 700 ms.

## UI micro-motion
| Module | Trigger | Motion | Duration |
|---|---|---|---|
| ProductCardAnimation | hover/focus | image scale 1.05, swap to back image | 300 ms |
| Grid entrance | in viewport | fade + 12px rise, stagger 40 ms, once | 250 ms |
| CartAnimation | add | drawer slides from right; count badge pop | 250 ms |
| NavigationAnimation | mega open | panel fade + 8px drop | 150 ms |
| TeamCollectionAnimation | league chip | rail cross-fade + horizontal reset scroll | 250 ms |

## Performance budget for 3D
Hero GLB ≤ 1.2 MB (Draco), textures KTX2 ≤ 1.5 MB total, ≤ 80k triangles per jersey, 1 directional + 1 rim + env map, 60 fps target on mid-range laptops, 30 fps floor on mid-range Android before fallback.
