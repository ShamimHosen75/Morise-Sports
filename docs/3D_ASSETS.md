# 3D asset manifest

| Asset | Source | Licence | Status |
|---|---|---|---|
| Jersey (half & full sleeve) | Procedural, written for this project (`src/components/three/JerseyMesh.tsx`) | Project code | **Placeholder.** Two subdivided panels bent into a body shape, cut to the shirt outline with an alpha-tested canvas texture |
| Jersey textures | Generated at runtime from each product's colours (`src/components/art/jerseyArt.ts`) | Project code | Placeholder art; no crests or sponsor marks |
| Stadium (pitch, floodlight beams, particles) | Procedural (`StadiumScene.tsx`) | Project code | Final style, can be kept |
| Accessories (ball, shorts, socks, bag…) | 2D procedural drawings | Project code | Placeholder; 3D podium (SB-07) waits for real models |
| Mannequin (SB-05), fabric explorer (SB-08) | — | — | Not built: they need licensed models and supplier close-ups |

## Swapping in real models
`JerseyMesh` takes `design`, `sleeve`, `print`, `showPrintZone`. A GLB version should keep those props, load with
`useGLTF` (Draco + KTX2), and apply the same canvas texture to the model's UV-mapped print zone so the customizer keeps working.
Budget from the storyboard: ≤ 1.2 MB GLB, ≤ 80k triangles, textures ≤ 1.5 MB.

## Performance notes
- Three.js, R3F and GSAP are lazy chunks; the hero shows a 2D poster first and starts 3D on idle.
- Hero 3D is skipped on Save-Data, devices under 4 GB memory, no WebGL, or "Simpler view".
- `prefers-reduced-motion`: no float, instant switches, showcase becomes static frames.
- Canvases pause when off screen; geometry, textures and materials are disposed on unmount.
- Not yet measured on real phones: LCP/INP/CLS targets need a check on a deployed preview.
