/**
 * Procedural 3D jersey.
 *
 * PLACEHOLDER GEOMETRY (documented in docs/3D_ASSETS.md): there is no licensed jersey GLB yet,
 * so the shirt is two subdivided panels (front and back) bent into a lens-shaped body,
 * cut to the shirt silhouette with an alpha-tested canvas texture. The texture comes from
 * the same drawJersey() used for 2D images, so prints and colours always match.
 * Swap this component for a GLB loader when real models arrive; the props stay the same.
 */
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { JerseyDesign, Sleeve } from '../../types';
import { drawJersey, type PrintSpec } from '../art/jerseyArt';

const SEG = 72;
const TEX = 1024;

/** Silhouette half-width of the torso in plane units (art 232..768 of 1000 → ±0.536). */
const W = 0.54;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const buildPanelGeometry = (sleeve: Sleeve, depth = 0.2) => {
  const g = new THREE.PlaneGeometry(2, 2, SEG, SEG);
  const pos = g.attributes.position as THREE.BufferAttribute;
  // armpit line in plane units (art y ≈ 360–400 → v ≈ 0.62)
  const armpitY = sleeve === 'full' ? 0.2 : 0.26;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ax = Math.abs(x);
    const lens = ax < W ? Math.sqrt(1 - (ax / W) ** 2) : 0;
    // Sleeves: thin tube-ish plates that taper toward the cuff, only above the armpit.
    const sleeveZone = smoothstep(armpitY - 0.12, armpitY + 0.06, y) * (sleeve === 'full' ? 1 : 1);
    const sleeveZ = ax >= W * 0.85 ? 0.32 * (1 - smoothstep(W, 1, ax)) + 0.1 : 0.42;
    let z = Math.max(lens, sleeveZ * sleeveZone);
    // Shoulder slope near the top edge and slight chest volume
    z *= 1 - smoothstep(0.7, 0.95, y) * 0.55;
    z += 0.04 * Math.exp(-((y - 0.25) ** 2) / 0.08) * lens;
    // Soft cloth wrinkles
    z += 0.012 * Math.sin(x * 11 + y * 3.1) * Math.cos(y * 7.3) * lens;
    pos.setZ(i, z * depth * 4.2 * 0.25);
  }
  g.computeVertexNormals();
  return g;
};

const makeTexture = () => {
  const c = document.createElement('canvas');
  c.width = TEX;
  c.height = TEX;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return { canvas: c, texture: t };
};

interface Props {
  design: JerseyDesign;
  sleeve?: Sleeve;
  print?: PrintSpec;
  showPrintZone?: boolean;
}

export const JerseyMesh = ({ design, sleeve = 'half', print, showPrintZone }: Props) => {
  const geo = useMemo(() => buildPanelGeometry(sleeve), [sleeve]);
  const badge = !!print?.badge;
  const front = useMemo(makeTexture, []);
  const back = useMemo(makeTexture, []);
  const materials = useMemo(() => {
    const mk = (map: THREE.Texture) =>
      new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.78, metalness: 0.02 });
    return { front: mk(front.texture), back: mk(back.texture) };
  }, [front, back]);

  useEffect(() => {
    drawJersey(front.canvas, design, { side: 'front', sleeve, print: badge ? { name: '', number: '', fontFamily: '', fontWeight: 400, color: '', badge } : undefined });
    front.texture.needsUpdate = true;
  }, [design, sleeve, front, badge]);

  useEffect(() => {
    drawJersey(back.canvas, design, { side: 'back', sleeve, print, showPrintZone });
    back.texture.needsUpdate = true;
    // Redraw once web fonts are ready so the print uses the real typeface.
    let live = true;
    document.fonts?.ready.then(() => {
      if (!live) return;
      drawJersey(back.canvas, design, { side: 'back', sleeve, print, showPrintZone });
      back.texture.needsUpdate = true;
    });
    return () => { live = false; };
  }, [design, sleeve, print, showPrintZone, back]);

  // GPU cleanup
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(
    () => () => {
      front.texture.dispose();
      back.texture.dispose();
      materials.front.dispose();
      materials.back.dispose();
    },
    [front, back, materials],
  );

  return (
    <group>
      <mesh geometry={geo} material={materials.front} castShadow />
      <mesh geometry={geo} material={materials.back} rotation={[0, Math.PI, 0]} castShadow />
    </group>
  );
};
