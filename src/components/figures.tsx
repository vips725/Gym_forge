// 3D athlete (Three.js, web) + animated form figure (joint interpolation).
// Original code, no copied assets. Native falls back to the form figure.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import type { Pose } from '../data/exercises';
import * as THREE from 'three';

const ACCENT = '#FFFFFF';

export function Figure3D({ height = 240, intensity = 1 }: { height?: number; intensity?: number }) {
  const ref = useRef<any>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    let raf = 0; let renderer: any; let dead = false;
    (async () => {
      if (dead || !ref.current) return;
      const el = ref.current as HTMLElement;
      const w = el.clientWidth || 340;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(w, height); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true;
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / height, 0.1, 100);
      camera.position.set(0, 1.7, 6.4); camera.lookAt(0, 1.15, 0);
      scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); key.castShadow = true; scene.add(key);
      const rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(-4, 3, -3); scene.add(rim);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48),
        new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.9 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.6, 64),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; scene.add(ring);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.08 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.5 });
      const accentMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0x222226 });
      const athlete = new THREE.Group(); scene.add(athlete);
      const limb = (r: number, len: number, m: any) => {
        const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m);
        mesh.castShadow = true; return mesh; };
      const torso = limb(0.30, 0.62, mat); torso.position.y = 1.62; athlete.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 22), mat);
      head.position.y = 2.34; head.castShadow = true; athlete.add(head);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.035, 10, 32), accentMat);
      band.position.y = 2.42; band.rotation.x = Math.PI / 2.4; athlete.add(band);
      const mkArm = (side: number) => { const g = new THREE.Group(); g.position.set(0.36 * side, 1.92, 0);
        const upper = limb(0.105, 0.42, mat); upper.position.y = -0.28; g.add(upper);
        const fore = limb(0.09, 0.38, dark); fore.position.set(0, -0.72, 0.10); fore.rotation.x = -0.5; g.add(fore);
        athlete.add(g); return g; };
      const mkLeg = (side: number) => { const g = new THREE.Group(); g.position.set(0.17 * side, 1.18, 0);
        const thigh = limb(0.14, 0.46, dark); thigh.position.y = -0.32; g.add(thigh);
        const shin = limb(0.105, 0.44, mat); shin.position.set(0, -0.86, -0.04); g.add(shin);
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.34), accentMat);
        shoe.position.set(0, -1.14, 0.08); shoe.castShadow = true; g.add(shoe);
        athlete.add(g); return g; };
      const armL = mkArm(-1), armR = mkArm(1), legL = mkLeg(-1), legR = mkLeg(1);
      const clock = new THREE.Clock();
      const tick = () => { if (dead) return; raf = requestAnimationFrame(tick);
        const t = clock.getElapsedTime();
        const squat = (Math.sin(t * 1.7) * 0.5 + 0.5) * intensity;
        athlete.rotation.y = 0.7 + t * 0.55;
        athlete.position.y = -squat * 0.34;
        torso.rotation.x = squat * 0.38; head.position.y = 2.34 - squat * 0.10;
        legL.rotation.x = -squat * 0.85; legR.rotation.x = -squat * 0.85;
        armL.rotation.x = -squat * 1.25; armR.rotation.x = -squat * 1.25;
        renderer.render(scene, camera); };
      tick();
    })();
    return () => { dead = true; cancelAnimationFrame(raf); try { renderer?.dispose(); } catch {} };
  }, [height, intensity]);
  if (Platform.OS !== 'web') return null;
  return <View ref={ref} style={{ height, width: '100%' }} />;
}

function Limb({ a, b, w = 13, color = '#FFFFFF', scale = 1 }: any) {
  const dx = (b[0] - a[0]) * scale, dy = (b[1] - a[1]) * scale;
  const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  return <View style={{ position: 'absolute', left: a[0] * scale, top: a[1] * scale - w / 2,
    width: len, height: w, borderRadius: w / 2, backgroundColor: color,
    transform: [{ rotate: `${ang}deg` }], transformOrigin: '0% 50%' } as any} />;
}

export function PoseFigure({ pose, scale = 1 }: { pose: Pose; scale?: number }) {
  const col = '#FFFFFF', dark = '#3A3A41';
  return <View style={{ width: 200 * scale, height: 220 * scale }}>
    <View style={{ position: 'absolute', bottom: 4 * scale, left: 30 * scale, width: 140 * scale,
      height: 14 * scale, borderRadius: 7 * scale, backgroundColor: 'rgba(255,255,255,0.10)' }} />
    <Limb a={pose.hip} b={pose.kneeB} w={15 * scale} color={dark} scale={scale} />
    <Limb a={pose.kneeB} b={pose.ankleB} w={12 * scale} color={dark} scale={scale} />
    <Limb a={pose.neck} b={pose.hip} w={19 * scale} color={col} scale={scale} />
    <Limb a={pose.hip} b={pose.kneeF} w={16 * scale} color={col} scale={scale} />
    <Limb a={pose.kneeF} b={pose.ankleF} w={13 * scale} color={col} scale={scale} />
    <Limb a={pose.shoulder} b={pose.elbow} w={12 * scale} color={col} scale={scale} />
    <Limb a={pose.elbow} b={pose.hand} w={10 * scale} color={dark} scale={scale} />
    <View style={{ position: 'absolute', left: (pose.head[0] - 15) * scale, top: (pose.head[1] - 15) * scale,
      width: 30 * scale, height: 30 * scale, borderRadius: 15 * scale, backgroundColor: col }} />
    {[pose.shoulder, pose.elbow, pose.hip, pose.kneeF].map((j, i) => (
      <View key={i} style={{ position: 'absolute', left: (j[0] - 4) * scale, top: (j[1] - 4) * scale,
        width: 8 * scale, height: 8 * scale, borderRadius: 4 * scale, backgroundColor: ACCENT }} />))}
  </View>;
}

export function AnimatedForm({ poses }: { poses: [Pose, Pose, Pose] }) {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((v) => (v + 0.02) % 2), 40); return () => clearInterval(id); }, []);
  const phase = t < 1 ? t : 2 - t;
  const seg = phase < 0.5 ? 0 : 1, local = phase < 0.5 ? phase * 2 : (phase - 0.5) * 2;
  const ease = local * local * (3 - 2 * local);
  const pose = Object.fromEntries(Object.keys(poses[0]).map((k) => {
    const a = (poses[seg] as any)[k], b = (poses[seg + 1] as any)[k];
    return [k, [a[0] + (b[0] - a[0]) * ease, a[1] + (b[1] - a[1]) * ease]];
  })) as unknown as Pose;
  return <View style={{ alignItems: 'center' }}>
    <PoseFigure pose={pose} scale={1.15} />
    <View style={{ flexDirection: 'row', gap: 26, marginTop: 2 }}>
      {['START', 'MID', 'END'].map((l, i) => (
        <Text key={l} style={{ color: Math.round(phase * 2) === i ? ACCENT : '#9B9BA1',
          fontSize: 10, fontWeight: '800', letterSpacing: 2.2 }}>{l}</Text>))}
    </View>
  </View>;
}

// Landing hero: rotating 3D dumbbell + orbit rings + particles (Three.js).
export function Hero3D({ height = 230 }: { height?: number }) {
  const ref = useRef<any>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    let raf = 0; let renderer: any; let dead = false;
    const el = ref.current as HTMLElement;
    const w = el.clientWidth || 340;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, height); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / height, 0.1, 100);
    camera.position.set(0, 1.5, 7); camera.lookAt(0, 1.1, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 4); key.castShadow = true; scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.8); rim.position.set(-4, 3, -3); scene.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x101013, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.85, 72), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.012, 8, 90),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 }));
    orbit.position.y = 1.35; orbit.rotation.x = Math.PI / 2.6; scene.add(orbit);
    const orbit2 = orbit.clone(); orbit2.scale.setScalar(0.82); orbit2.rotation.x = Math.PI / 1.9; scene.add(orbit2);
    // Dumbbell: bar + plates
    const steel = new THREE.MeshStandardMaterial({ color: 0xd8d8de, roughness: 0.3, metalness: 0.75 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x232328, roughness: 0.45, metalness: 0.35 });
    const plateEdge = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2 });
    const bell = new THREE.Group(); bell.position.y = 1.35; scene.add(bell);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 20), steel);
    bar.rotation.z = Math.PI / 2; bar.castShadow = true; bell.add(bar);
    [-1, 1].forEach((side) => {
      [[1.12, 0.62], [1.34, 0.5], [1.52, 0.38]].forEach(([x, r], i) => {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 36), i === 0 ? plateEdge : plateMat);
        plate.rotation.z = Math.PI / 2; plate.position.x = side * x; plate.castShadow = true; bell.add(plate);
      });
    });
    // Particles
    const N = 140; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 1.8;
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 2.8; pos[i * 3 + 2] = Math.sin(a) * r; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.65 }));
    scene.add(points);
    const clock = new THREE.Clock();
    const tick = () => { if (dead) return; raf = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      bell.rotation.y = t * 0.7; bell.rotation.z = Math.sin(t * 0.9) * 0.16;
      bell.position.y = 1.35 + Math.sin(t * 1.6) * 0.09;
      orbit.rotation.z = t * 0.35; orbit2.rotation.z = -t * 0.5;
      points.rotation.y = t * 0.08;
      renderer.render(scene, camera); };
    tick();
    return () => { dead = true; cancelAnimationFrame(raf); try { renderer?.dispose(); } catch {} };
  }, [height]);
  if (Platform.OS !== 'web') return null;
  return <View ref={ref} style={{ height, width: '100%' }} />;
}
