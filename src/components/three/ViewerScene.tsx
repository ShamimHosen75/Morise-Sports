/**
 * SB-03 360° viewer and SB-04 customizer stage. Drag to rotate, pinch/wheel to zoom.
 * Camera moves for view presets are GSAP tweens; OrbitControls owns user rotation.
 */
import { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import type { JerseyDesign, Sleeve } from '../../types';
import type { PrintSpec } from '../art/jerseyArt';
import { JerseyMesh } from './JerseyMesh';

export type ViewPreset = 'front' | 'back' | 'side';

const ANGLE: Record<ViewPreset, number> = { front: 0, back: Math.PI, side: Math.PI / 2 };

const CameraRig = ({ view, viewKey, zoom, autoRotate, still }: { view: ViewPreset; viewKey: number; zoom: number; autoRotate: boolean; still: boolean }) => {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  // Animate to a preset view whenever viewKey changes.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const dist = camera.position.distanceTo(c.target);
    const a = ANGLE[view];
    const to = { x: Math.sin(a) * dist, y: 0.15, z: Math.cos(a) * dist };
    if (still) { camera.position.set(to.x, to.y, to.z); c.update(); return; }
    // Tween the azimuth so the camera orbits instead of cutting through the jersey.
    const from = Math.atan2(camera.position.x, camera.position.z);
    let delta = a - from;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const st = { t: 0 };
    const tw = gsap.to(st, {
      t: 1, duration: 0.9, ease: 'power3.inOut',
      onUpdate: () => {
        const ang = from + delta * st.t;
        camera.position.set(Math.sin(ang) * dist, THREE.MathUtils.lerp(camera.position.y, 0.15, st.t), Math.cos(ang) * dist);
        c.update();
      },
    });
    return () => { tw.kill(); };
  }, [viewKey, view, camera, still]);

  // Zoom buttons
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const dir = camera.position.clone().sub(c.target).normalize();
    const dist = 4.4 / zoom;
    const target = c.target.clone().add(dir.multiplyScalar(dist));
    if (still) { camera.position.copy(target); c.update(); return; }
    const tw = gsap.to(camera.position, { x: target.x, y: target.y, z: target.z, duration: 0.4, ease: 'power2.out', onUpdate: () => c.update() });
    return () => { tw.kill(); };
  }, [zoom, camera, still]);

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      minDistance={2.4}
      maxDistance={6.5}
      minPolarAngle={Math.PI * 0.3}
      maxPolarAngle={Math.PI * 0.65}
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate && !still}
      autoRotateSpeed={2.2}
    />
  );
};

export interface ViewerSceneProps {
  design: JerseyDesign;
  sleeve: Sleeve;
  print?: PrintSpec;
  showPrintZone?: boolean;
  view: ViewPreset;
  viewKey: number;
  zoom: number;
  autoRotate: boolean;
  still: boolean;
  dark?: boolean;
}

export default function ViewerScene({ design, sleeve, print, showPrintZone, view, viewKey, zoom, autoRotate, still, dark = true }: ViewerSceneProps) {
  return (
    <Canvas
      frameloop="always"
      dpr={[1, 2]}
      camera={{ position: [0, 0.15, 4.4], fov: 35 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}
    >
      <ambientLight intensity={dark ? 0.6 : 0.9} />
      <directionalLight position={[2.5, 3, 4]} intensity={2} />
      <directionalLight position={[-2.5, 2, -4]} intensity={1.4} />
      <pointLight position={[-3, 1, -1]} intensity={10} color="#00CFEA" distance={8} />
      <pointLight position={[3, -1, 2]} intensity={4} color="#C6FF32" distance={8} />
      <JerseyMesh design={design} sleeve={sleeve} print={print} showPrintZone={showPrintZone} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.15, 0]}>
        <circleGeometry args={[0.8, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.12} />
      </mesh>
      <CameraRig view={view} viewKey={viewKey} zoom={zoom} autoRotate={autoRotate} still={still} />
    </Canvas>
  );
}
