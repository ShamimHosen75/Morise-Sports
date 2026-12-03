/**
 * SB-01 Stadium hero (StadiumHeroAnimation + JerseySwitchAnimation).
 * Transform ownership: scrollGroup ← GSAP ScrollTrigger, switchGroup ← GSAP timelines,
 * floatGroup ← R3F useFrame idle motion. No two engines touch the same transform.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { JerseyDesign, Sleeve } from '../../types';
import { JerseyMesh } from './JerseyMesh';

gsap.registerPlugin(ScrollTrigger);

const gradientTexture = (stops: Array<[number, string]>, vertical = true) => {
  const c = document.createElement('canvas');
  c.width = vertical ? 4 : 256;
  c.height = vertical ? 256 : 4;
  const ctx = c.getContext('2d')!;
  const g = vertical ? ctx.createLinearGradient(0, 0, 0, 256) : ctx.createLinearGradient(0, 0, 256, 0);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  return t;
};

const Beam = ({ position, rotation, color }: { position: [number, number, number]; rotation: [number, number, number]; color: string }) => {
  const mat = useMemo(() => {
    const alpha = gradientTexture([[0, '#ffffff'], [1, '#000000']]);
    return new THREE.MeshBasicMaterial({ color, alphaMap: alpha, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  }, [color]);
  useEffect(() => () => { mat.alphaMap?.dispose(); mat.dispose(); }, [mat]);
  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <coneGeometry args={[1.6, 9, 32, 1, true]} />
    </mesh>
  );
};

const Pitch = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(512, 512, 60, 512, 512, 560);
    g.addColorStop(0, '#0f3b2a'); g.addColorStop(1, '#071526');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = 'rgba(198,255,50,0.18)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 512); ctx.lineTo(1024, 512); ctx.stroke();
    ctx.beginPath(); ctx.arc(512, 512, 150, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(312, 0, 400, 180); ctx.strokeRect(312, 844, 400, 180);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.35, -1]} receiveShadow>
      <planeGeometry args={[16, 16]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
};

const Particles = ({ count, still }: { count: number; still: boolean }) => {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const lime = new THREE.Color('#C6FF32'), cyan = new THREE.Color('#00CFEA');
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 10;
      p[i * 3 + 1] = Math.random() * 5 - 1;
      p[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
      const c = Math.random() > 0.5 ? lime : cyan;
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((_, dt) => {
    if (still || !ref.current) return;
    ref.current.rotation.y += dt * 0.02;
    ref.current.position.y = Math.sin(performance.now() / 4000) * 0.08;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial size={0.035} vertexColors transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

interface HeroJerseyProps {
  design: JerseyDesign;
  sleeve: Sleeve;
  index: number;
  still: boolean;
  offsetX: number;
  scrollTrigger?: RefObject<HTMLElement>;
  onReady?: () => void;
}

const HeroJersey = ({ design, sleeve, index, still, offsetX, scrollTrigger, onReady }: HeroJerseyProps) => {
  const scrollGroup = useRef<THREE.Group>(null);
  const switchGroup = useRef<THREE.Group>(null);
  const floatGroup = useRef<THREE.Group>(null);
  const [shown, setShown] = useState({ design, sleeve });
  const first = useRef(true);
  const { camera } = useThree();

  // Entrance (Stage 2)
  useEffect(() => {
    const g = switchGroup.current;
    if (!g) return;
    onReady?.();
    if (still) return;
    const tl = gsap.timeline();
    tl.from(g.position, { y: -0.6, duration: 1.2, ease: 'power3.out' }, 0.3)
      .from(g.rotation, { y: -0.6, duration: 1.2, ease: 'power3.out' }, 0.3)
      .from(g.scale, { x: 0.92, y: 0.92, z: 0.92, duration: 1.2, ease: 'power3.out' }, 0.3)
      .from(camera.position, { z: 7, duration: 1.2, ease: 'power3.out' }, 0.3);
    return () => { tl.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Product switch (Stage 4)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const g = switchGroup.current;
    if (!g || still) { setShown({ design, sleeve }); return; }
    const tl = gsap.timeline();
    tl.to(g.position, { x: 1.6, duration: 0.4, ease: 'power3.in' })
      .to(g.rotation, { y: 1.05, duration: 0.4, ease: 'power3.in' }, 0)
      .add(() => setShown({ design, sleeve }))
      .set(g.position, { x: -1.6 })
      .set(g.rotation, { y: -1.05 })
      .to(g.position, { x: 0, duration: 0.5, ease: 'power3.out' })
      .to(g.rotation, { y: 0, duration: 0.5, ease: 'power3.out' }, '<');
    return () => { tl.kill(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Scroll exit (Stage 5)
  useEffect(() => {
    const g = scrollGroup.current;
    const el = scrollTrigger?.current;
    if (!g || !el || still) return;
    const tw = gsap.to(g.rotation, { y: 0.45, x: 0.12, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 } });
    const tw2 = gsap.to(g.position, { z: 1.4, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.6 } });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); tw2.scrollTrigger?.kill(); tw2.kill(); };
  }, [scrollTrigger, still]);

  // Idle float (Stage 3)
  useFrame(({ clock }) => {
    const f = floatGroup.current;
    if (!f || still) return;
    const t = clock.getElapsedTime();
    f.position.y = Math.sin((t / 6) * Math.PI * 2) * 0.05;
    f.rotation.z = Math.sin((t / 6) * Math.PI * 2) * 0.026;
    f.rotation.y = Math.sin((t / 9) * Math.PI * 2) * 0.12;
  });

  return (
    <group position={[offsetX, 0.15, 0]}>
      <group ref={scrollGroup}>
        <group ref={switchGroup}>
          <group ref={floatGroup}>
            <JerseyMesh design={shown.design} sleeve={shown.sleeve} />
          </group>
        </group>
      </group>
    </group>
  );
};

export interface StadiumSceneProps {
  design: JerseyDesign;
  sleeve: Sleeve;
  index: number;
  active: boolean;
  still: boolean;
  mobile: boolean;
  offsetX?: number;
  scrollTrigger?: RefObject<HTMLElement>;
  onReady?: () => void;
}

export default function StadiumScene({ design, sleeve, index, active, still, mobile, offsetX = 0, scrollTrigger, onReady }: StadiumSceneProps) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, mobile ? 1.5 : 2]}
      camera={{ position: [0, 0.3, 5], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }}
      aria-hidden="true"
    >
      <fog attach="fog" args={['#071526', 6, 14]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[2.5, 4, 5]} intensity={2.2} />
      <pointLight position={[-3, 2, -2]} intensity={18} color="#00CFEA" distance={9} />
      <pointLight position={[3, 1.5, -2]} intensity={10} color="#C6FF32" distance={8} />
      <spotLight position={[0, 6, 3]} angle={0.45} penumbra={0.8} intensity={30} color="#ffffff" />
      <Beam position={[offsetX - 2.6, 3.1, -2.5]} rotation={[0, 0, -0.42]} color="#00CFEA" />
      <Beam position={[offsetX + 2.8, 3.1, -2.5]} rotation={[0, 0, 0.42]} color="#C6FF32" />
      <Pitch />
      <Particles count={mobile ? 90 : 300} still={still} />
      <HeroJersey design={design} sleeve={sleeve} index={index} still={still} offsetX={offsetX} scrollTrigger={scrollTrigger} onReady={onReady} />
    </Canvas>
  );
}
