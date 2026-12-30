import { garden, embroidery } from './homestead';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { traveler } from './traveler';
import { farewell, gateZ } from './farewell';
import { Gender, Outfit } from '../game/types';
import { Lang } from '../data/districtsData';
import { createProceduralTextures } from './textures';

import { playSound } from '../game/sound';
import { triggerHaptic } from '../game/haptics';
import { disposeObject3D } from '../components/3d/disposal';

interface NursuxHomeIntro3DProps {
  displayName: string;
  gender: Gender;
  outfit: Outfit;
  muted: boolean;
  lang: Lang;
  onExitGate: () => void;
}

export const NursuxHomeIntro3D: React.FC<NursuxHomeIntro3DProps> = ({
  displayName,
  gender,
  outfit,
  muted,
  lang,
  onExitGate,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onExitRef = useRef(onExitGate);
  onExitRef.current = onExitGate;

  const [beat, setBeat] = useState(0);
  const skip = useRef(false);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const info = gl.getParameter(
      gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
    ) as string | null;
    const isSoftwareGl = Boolean(info && /SwiftShader|llvmpipe|Software/i.test(info));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 0.8 : 1.55));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x99cedf);
    scene.fog = new THREE.Fog(0x6da3c9, 36, 95);

    const camera = new THREE.PerspectiveCamera(width / height < 0.87 ? 76 : 50, width / height, 0.1, 100);

    // Balanced warm indoor + crisp natural outdoor daylight
    const hemi = new THREE.HemisphereLight(0xfff4dd, 0xcca98c, 1.8);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffefd6, 1.45);
    sun.position.set(10, 18, 12);
    sun.castShadow = !isSoftwareGl;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 12, bottom: -12, far: 50 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.018;
    scene.add(sun);
    const fill = new THREE.PointLight(0xffe6c7, 3, 6);
    fill.position.set(1, 2, 4.1);
    scene.add(fill);

    const roomLight = new THREE.PointLight(0xffd8aa, 8.5, 16);
    roomLight.position.set(0, 3.8, 3.5);
    scene.add(roomLight);

    const textures = createProceduralTextures(isSoftwareGl ? 1 : 4);
    const root = new THREE.Group();
    scene.add(root);

    // Materials
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.72 });
    const wallWarmMat = new THREE.MeshStandardMaterial({ color: 0xe3cf9d, roughness: 0.88 });
    const wallWhiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.78 });
    const carpetMat = new THREE.MeshStandardMaterial({ map: embroidery(), roughness: 0.85 });
    const kurpachaMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.86 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0b5f58, roughness: 0.82 });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.85,
      roughness: 0.28,
    });
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28 });
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
    const grassMat = new THREE.MeshStandardMaterial({
      map: textures.grass,
      color: 0x8ab36b,
      roughness: 0.94,
    });
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.3, metalness: 0.22 });

    // === 1. WARM TRADITIONAL UZBEK HOME INTERIOR ("UY ICHI", z = +8 to 0) ===
    const floorIndoor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 9.2), woodMat);
    floorIndoor.position.set(0, -0.1, 4.2);
    floorIndoor.receiveShadow = true;
    root.add(floorIndoor);

    // Colorful Gilam carpet
    const gilam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 6.4), carpetMat);
    gilam.position.set(0, 0.03, 4.0);
    root.add(gilam);

    // Cozy kurpacha floor mattresses & yostiq bolsters
    for (const sx of [-2.4, 2.4]) {
      const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 3.8), kurpachaMat);
      matMesh.position.set(sx, 0.1, 4.2);
      const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 10), cushionMat);
      bolster.rotation.x = Math.PI / 2;
      bolster.position.set(sx + (sx < 0 ? -0.45 : 0.45), 0.34, 4.2);
      root.add(matMesh, bolster);
    }

    // Low carved wooden table (xon-taxta) with tea, piyolas & golden patir bread
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 1.4), woodMat);
    table.position.set(-1.55, 0.24, 3.6);
    table.castShadow = true;
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), porcelainMat);
    teapot.position.set(-1.7, 0.62, 3.5);
    const patir = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.1, 14), breadMat);
    patir.position.set(-1.25, 0.54, 3.7);
    const piyola = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.09, 10), porcelainMat);
    piyola.position.set(-1.6, 0.53, 3.9);
    root.add(table, teapot, patir, piyola);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.019, 9, 24), porcelainMat);
    handle.position.set(-1.87, 0.65, 3.5);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.083, 0.24, 16), porcelainMat);
    spout.rotation.z = -0.91;
    spout.position.set(-1.51, 0.69, 3.5);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 10), porcelainMat);
    lid.scale.y = 0.42;
    lid.position.set(-1.7, 0.8, 3.5);
    root.add(handle, spout, lid);
    for (const o of [table, teapot, patir, piyola, handle, spout, lid]) o.position.x -= 0.35;

    // Hanging warm brass lantern
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), brassMat);
    lantern.position.set(0, 3.85, 3.5);
    root.add(lantern);

    // Side & back walls with doorway opening straight ahead at z = -0.2
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 9.2), wallWarmMat);
    leftWall.position.set(-5.0, 2.2, 4.2);
    const rightWall = leftWall.clone();
    rightWall.position.x = 5.0;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 4.4, 0.4), wallWarmMat);
    backWall.position.set(0, 2.2, 8.8);
    // Front wall with wide doorway opening (x: -1.6..+1.6)
    const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.4), wallWarmMat);
    frontLeft.position.set(-3.3, 2.2, -0.2);
    const frontRight = frontLeft.clone();
    frontRight.position.x = 3.3;
    const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.42), wallWarmMat);
    frontHeader.position.set(0, 3.75, -0.2);
    // Ceiling beam roof
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.35, 9.4), woodMat);
    ceiling.position.set(0, 4.4, 4.2);
    root.add(leftWall, rightWall, backWall, frontLeft, frontRight, frontHeader, ceiling);

    // Framed decorative Uzbek suzani panel on side wall
    const suzani = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 2.6), carpetMat);
    suzani.position.set(-4.76, 2.25, 4.2);
    root.add(suzani);

    // === 2. GRANDMOTHER ("BUVIJON") NEAR ROOM EXIT ===
    const grandma = traveler(textures, true);
    grandma.root.position.set(0.52, 0.06, 2.55);
    root.add(grandma.root);
    // === 3. SUNNY MODERN COURTYARD (z = -0.2 to -12) ===
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(42, 38), grassMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0, -14);
    yard.receiveShadow = true;
    root.add(yard);

    const path = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.08, 26),
      new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xe2e8f0, roughness: 0.85 }),
    );
    path.position.set(0, 0.02, -12.5);
    path.receiveShadow = gilam.receiveShadow = true;
    root.add(path);

    // Blooming garden flower beds flanking courtyard walkway
    garden(root);
    // === 4. AUTOMATIC SWINGING WOODEN "DARVOZA" (z = -9.6) ===

    // Modern white courtyard pillars (no mud paxsa walls)
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.1, 1.1), wallWhiteMat);
      pillar.position.set(side * 2.55, 2.05, gateZ);
      pillar.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.3, 1.35), turqMat);
      cap.position.set(side * 2.55, 4.2, gateZ);
      const wallExt = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.6, 0.5), wallWhiteMat);
      wallExt.position.set(side * 7.8, 1.3, gateZ);
      root.add(pillar, cap, wallExt);
    }

    // Gate lintel
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.46, 1.15), turqMat);
    headerBeam.position.set(0, 4.35, gateZ);
    root.add(headerBeam);
    // Only the left leaf moves when the traveler pushes the handle.
    const leftHinge = new THREE.Group();
    leftHinge.position.set(-2.0, 0, gateZ);
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 3.6, 0.16), woodMat);
    leftDoor.position.set(0.99, 1.8, 0);
    leftDoor.castShadow = true;
    const leftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.053, 16, 12), brassMat);
    leftKnob.position.set(1.75, 1.22, 0.14);
    leftHinge.add(leftDoor, leftKnob);
    root.add(leftHinge);

    const rightHinge = new THREE.Group();
    rightHinge.position.set(2.0, 0, gateZ);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 3.6, 0.16), woodMat);
    rightDoor.position.set(-0.99, 1.8, 0);
    rightDoor.castShadow = true;
    const rightKnob = new THREE.Mesh(new THREE.SphereGeometry(0.053, 16, 12), brassMat);
    rightKnob.position.set(-1.75, 1.22, 0.14);
    rightHinge.add(rightDoor, rightKnob);
    root.add(rightHinge);

    // Distant modern Nursux Mosque silhouette beyond the gate
    const mosqueBody = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 6.0), wallWhiteMat);
    mosqueBody.position.set(-6.5, 2.1, -21);
    const mDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      turqMat,
    );
    mDome.position.set(-6.5, 4.2, -21);
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 8.2, 12), wallWhiteMat);
    min.position.set(-1.8, 4.1, -20.5);
    const minCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), turqMat);
    minCap.position.set(-1.8, 8.3, -20.5);
    root.add(mosqueBody, mDome, min, minCap);

    // === 5. PLAYER HERO ===
    const hero = traveler(textures);
    hero.updateAppearance(gender, outfit, false, null);
    root.add(hero.root);
    for (const [hinge, sign] of [
      [leftHinge, 1],
      [rightHinge, -1],
    ] as const) {
      for (const y of [0.29, 1.77, 3.29]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.088, 0.044), woodMat);
        rail.position.set(sign * 0.99, y, 0.099);
        hinge.add(rail);
        for (let i = 0; i < 5; i++) {
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), brassMat);
          stud.position.set(sign * (0.21 + 0.39 * i), y, 0.13);
          hinge.add(stud);
        }
      }
      for (const x of [0.16, 0.99, 1.82]) {
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.064, 3.5, 0.035), woodMat);
        stile.position.set(sign * x, 1.8, 0.092);
        hinge.add(stile);
      }
    }
    const focus = new THREE.Vector3(),
      eye = new THREE.Vector3(),
      target = new THREE.Vector3();
    let t = 0,
      beatIndex = 0,
      opened = false;
    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 0.87 ? 76 : 50;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now(),
        dt = document.hidden ? 0 : Math.min(0.12, (now - prevTime) * 0.001);
      prevTime = now;
      // Give the courtyard walk time for a full weight transfer on each step.
      const old = farewell(t);
      const measured =
        THREE.MathUtils.smoothstep(t, 5.84, 6.65) * (1 - THREE.MathUtils.smoothstep(t, 11.52, 12.4));
      t += dt * (1 - 0.32 * measured);
      const f = farewell(t);
      const speed = Math.hypot(f.x - old.x, f.z - old.z) / Math.max(0.001, dt);
      hero.root.position.set(f.x, 0.061, f.z);
      hero.root.rotation.y = f.yaw;
      grandma.root.rotation.y = f.turn;
      const footfall = hero.pose(t, dt, speed, false, false, f.hug, 0, t > 4.85 && t < 5.76);
      if (speed > 0.2 && f.hug === 0 && f.reach === 0) hero.walk('home', speed, dt);
      if (footfall) playSound('step', mutedRef.current);
      grandma.pose(t, dt, 0, false, false, f.hug, THREE.MathUtils.smoothstep(t, 6.5, 7.2));
      // Offset the two shoulder lines so the heads pass side by side.
      for (const i of [0, 1]) {
        const side = i === 0 ? -1 : 1;
        hero.reach(i, target.set(0.52 - side * 0.124, 1.22, 2.448), f.hug);
        grandma.reach(i, target.set(0.33 + side * 0.126, 1.442, 2.947), f.hug);
      }
      leftHinge.rotation.y = f.angle;
      if (f.reach > 0) hero.reach(0, target.set(f.handleX, 1.22, f.handleZ + 0.025), f.reach);
      if (f.angle > 0 && !opened) {
        opened = true;
        playSound('creak', mutedRef.current);
        triggerHaptic('coin');
      }
      const beatNext = t < 2.5 ? 0 : t < 5.4 ? 1 : t < 12 ? 2 : 3;
      if (beatNext !== beatIndex) {
        beatIndex = beatNext;
        setBeat(beatNext);
      }
      const ease = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
      const narrow = camera.aspect < 0.87;
      if (narrow) {
        const wideShot = THREE.MathUtils.clamp(
          (2 * Math.atan(0.46 / camera.aspect) * 180) / Math.PI,
          76,
          98,
        );
        const fov = THREE.MathUtils.lerp(wideShot, 76, ease(0.5, 2.42));
        if (camera.fov !== fov) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
      }
      const pull = ease(4.4, 7.3),
        close = ease(1.25, 2.95) * (1 - ease(4.32, 6)),
        door = ease(10.4, 12.57) * (1 - ease(14.1, 15.86));
      const mid = (f.z + 2.55) * 0.5;
      const sideDistance = (narrow ? 4.18 : 3.05) - close * (narrow ? 2.75 : 1.62);
      eye.set(
        THREE.MathUtils.lerp(0.41 + sideDistance, f.x, pull) + door * (1.1 - 1.1 * ease(12.85, 13.85)),
        1.43 + 0.63 * pull - 0.32 * door,
        THREE.MathUtils.lerp(mid + 0.21, f.z + 3.1, pull) - door * 1.32,
      );
      focus.set(
        THREE.MathUtils.lerp(0.41, f.x, pull),
        1.0 + 0.36 * close + 0.13 * pull + 0.1 * door,
        THREE.MathUtils.lerp(mid, f.z - 0.82, pull),
      );
      camera.position.copy(eye);
      camera.lookAt(focus);
      renderer.render(scene, camera);
      if (t >= 16.15 || skip.current) {
        onExitRef.current();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      disposeObject3D(root);
      Object.values(textures).forEach((tx) => tx.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    };
  }, [gender, outfit]);
  const uz = lang === 'uz';
  return (
    <section className="fixed inset-0 z-[60] bg-stone-950 text-white overflow-hidden">
      <div ref={containerRef} className="absolute inset-0" />
      <div
        className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-5 pb-10"
        style={{ paddingTop: 'max(16px,env(safe-area-inset-top))' }}
      >
        <span className="tracking-[.24em] text-xs font-semibold">01　/　NURSUX</span>
        <button
          className="rounded-full bg-black/35 border border-white/30 text-sm py-3 px-4"
          onClick={() => {
            skip.current = true;
          }}
        >
          {uz ? 'O‘tkazib yuborish' : 'Skip'} →
        </button>
      </div>
      {beat < 2 && (
        <div
          aria-live="polite"
          className="absolute inset-x-0 bottom-0 text-center bg-gradient-to-t from-black/80 to-transparent pt-12 px-4 pb-[max(24px,env(safe-area-inset-bottom))]"
        >
          <p className="text-amber-200 text-sm font-semibold tracking-widest">
            {beat === 0 ? (uz ? 'BUVIJON' : 'GRANDMA') : displayName}
          </p>
          <p className="text-lg sm:text-2xl font-medium">
            {beat === 0
              ? uz
                ? 'Oq yo‘l, bolam. Ilohim, yo‘ling bexatar bo‘lsin.'
                : 'Safe travels, my dear. May you be protected.'
              : uz
                ? 'Rahmat, buvijon. Sizni yaxshi ko‘raman!'
                : 'Thank you, Grandma. I love you!'}
          </p>
        </div>
      )}
    </section>
  );
};
