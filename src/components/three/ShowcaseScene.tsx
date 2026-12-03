/** SB-02 scroll showcase: GSAP ScrollTrigger scrubs the jersey rotation and camera (reversible). */
import { useEffect, useRef, type RefObject } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { JerseyDesign } from '../../types';
import type { PrintSpec } from '../art/jerseyArt';
import { JerseyMesh } from './JerseyMesh';

gsap.registerPlugin(ScrollTrigger);

const Rig = ({ trigger, design, print }: { trigger: RefObject<HTMLElement>; design: JerseyDesign; print: PrintSpec }) => {
  const group = useRef<THREE.Group>(null);
  const { camera, invalidate } = useThree();
  useEffect(() => {
    const g = group.current;
    const el = trigger.current;
    if (!g || !el) return;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6, onUpdate: () => invalidate() },
    });
    // 0 → 20%: orbit to the side; → 40%: close to collar; → 60%: back; → 75% hold; → 100% hero angle
    tl.to(g.rotation, { y: 1.2, duration: 0.2 })
      .to(camera.position, { z: 2.6, y: 0.7, duration: 0.2 }, 0.2)
      .to(g.rotation, { y: 0.4, duration: 0.2 }, 0.2)
      .to(camera.position, { z: 4.2, y: 0.2, duration: 0.2 }, 0.4)
      .to(g.rotation, { y: Math.PI, duration: 0.2 }, 0.4)
      .to(g.rotation, { y: Math.PI + 0.35, duration: 0.4 }, 0.6);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); };
  }, [trigger, camera, invalidate]);
  return (
    <group ref={group}>
      <JerseyMesh design={design} sleeve="half" print={print} />
    </group>
  );
};

export default function ShowcaseScene({ trigger, design, print }: { trigger: RefObject<HTMLElement>; design: JerseyDesign; print: PrintSpec }) {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} camera={{ position: [0, 0.2, 4.2], fov: 35 }} gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; }} aria-hidden="true">
      <ambientLight intensity={0.6} />
      <directionalLight position={[2.5, 3, 4]} intensity={2.2} />
      <directionalLight position={[-2, 2, -4]} intensity={1.6} />
      <pointLight position={[-3, 1, -1]} intensity={12} color="#00CFEA" distance={8} />
      <pointLight position={[3, 0, 2]} intensity={5} color="#C6FF32" distance={8} />
      <Rig trigger={trigger} design={design} print={print} />
    </Canvas>
  );
}
