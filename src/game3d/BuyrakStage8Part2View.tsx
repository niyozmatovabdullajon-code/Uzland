import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Flag,
  MapPin,
  Users,
} from 'lucide-react';
import { Gender, Outfit } from '../game/types';
import { Lang } from '../data/districtsData';
import { createProceduralTextures } from './textures';
import { animateHeroJoints, createHero3D } from './models';
import { playSound } from '../game/sound';
import { triggerHaptic } from '../game/haptics';
import { disposeObject3D } from '../components/3d/disposal';
import { HUD } from '../components/ui/HUD';
import { OshiqGameModal } from '../components/minigames/OshiqGameModal';

interface BuyrakStage8Part2ViewProps {
  displayName: string;
  gender: Gender;
  outfit: Outfit;
  avatarUrl: string | null;
  coins: number;
  muted: boolean;
  lang: Lang;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenPassport: () => void;
  onOpenMap: () => void;
  onOpenAdmin: () => void;
  onCoinsDelta: (delta: number) => void;
  onComplete: () => void;
  onToast: (msg: string) => void;
}

function makeBannerTex(
  l1: string,
  l2: string,
  bg: string,
  border: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 16;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = '#fef08a';
    ctx.font = l1.length > 20 ? 'bold 48px sans-serif' : 'bold 60px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(l1, c.width / 2, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(l2, c.width / 2, 188);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const BuyrakStage8Part2View: React.FC<BuyrakStage8Part2ViewProps> = ({
  displayName,
  gender,
  outfit,
  avatarUrl,
  coins,
  muted,
  lang,
  onToggleMute,
  onToggleLang,
  onOpenPassport,
  onOpenMap,
  onOpenAdmin,
  onCoinsDelta,
  onComplete,
  onToast,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef({ fwd: false, back: false, left: false, right: false });
  const cbRef = useRef({ onCoinsDelta, onComplete, onToast, muted, lang });
  cbRef.current = { onCoinsDelta, onComplete, onToast, muted, lang };

  const [distanceLeft, setDistanceLeft] = useState(112);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [landmarkLabel, setLandmarkLabel] = useState(
    "BUYRAK QISHLOG'I — CHOYXONALAR MARKAZI"
  );
  const [showReunion, setShowReunion] = useState(false);
  const [showOshiq, setShowOshiq] = useState(false);
  const [oshiqMode, setOshiqMode] = useState<'solo' | 'two_player'>('solo');
  const [gameDone, setGameDone] = useState(false);

  const pausedRef = useRef(false);
  const reunionShownRef = useRef(false);
  const gameDoneRef = useRef(false);
  pausedRef.current = showReunion || showOshiq;
  gameDoneRef.current = gameDone;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.fwd = true;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysRef.current.back = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.fwd = false;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysRef.current.back = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const info = gl.getParameter(gl.RENDERER) as string | null;
    const isSoftwareGl = Boolean(info && /SwiftShader|llvmpipe|Software/i.test(info));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 70, 200);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 180);
    scene.add(new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.45);
    sun.position.set(18, 30, 22);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    const textures = createProceduralTextures(isSoftwareGl ? 1 : 4);
    const signTextures: THREE.CanvasTexture[] = [];
    const world = new THREE.Group();
    scene.add(world);

    // Materials
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, color: 0x86b064, roughness: 0.94 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x242b35, roughness: 0.9 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.8 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xdcd0b2, roughness: 0.78 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.74 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.25 });
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x0b5f58, roughness: 0.48 });
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x523c2a, roughness: 0.94 });
    const chinorLeafMat = new THREE.MeshStandardMaterial({ color: 0x165e2d, roughness: 0.88 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b16d, roughness: 0.65 });

    // Terrain & Scenic Shaded Road to Buyrak Choyxona Courtyard
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 210), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, -65);
    ground.receiveShadow = true;
    world.add(ground);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(12, 130), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -52);
    road.receiveShadow = true;
    world.add(road);

    // Choyxona courtyard plaza at z = -112
    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(36, 0.14, 30),
      new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xe7e5e4, roughness: 0.85 })
    );
    courtyard.position.set(0, 0.02, -112);
    courtyard.receiveShadow = true;
    world.add(courtyard);

    // Prominent Buyrak Village Entrance Arch: "BUYRAK QISHLOG'I — CHOYXONALAR MARKAZI"
    const entryTex = makeBannerTex(
      "BUYRAK QISHLOG'I",
      'CHOYXONALAR MARKAZI',
      '#064e3b',
      '#fde047'
    );
    signTextures.push(entryTex);
    for (const ax of [-6.8, 6.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 7.6, 12), whiteMat);
      col.position.set(ax, 3.8, -16);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), turqMat);
      cap.position.set(ax, 7.9, -16);
      world.add(col, cap);
    }
    const entrySign = new THREE.Mesh(
      new THREE.BoxGeometry(14.2, 3.4, 0.36),
      new THREE.MeshStandardMaterial({
        map: entryTex,
        emissiveMap: entryTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    entrySign.position.set(0, 7.2, -16);
    world.add(entrySign);

    // Traditional wooden Teahouses ("Choyxonalar") with tapchans & steaming brass samovars
    const steamOrigins: Array<[number, number]> = [];
    const buildChoyxona = (x: number, z: number, rotY: number) => {
      const cg = new THREE.Group();
      cg.position.set(x, 0, z);
      cg.rotation.y = rotY;
      // Raised carved wooden floor
      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.55, 7.2), woodMat);
      deck.position.y = 0.275;
      // Corner carved columns
      for (const [cx, cz] of [
        [-4.6, -3.0],
        [4.6, -3.0],
        [-4.6, 3.0],
        [4.6, 3.0],
      ]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.2, 8), woodMat);
        p.position.set(cx, 2.5, cz);
        cg.add(p);
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.65, 8.2), turqMat);
      roof.position.y = 4.65;
      // Back wall
      const wall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.8, 0.4), creamMat);
      wall.position.set(0, 2.4, -3.2);
      // Tapchan platform with crimson carpet
      const tapchan = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 2.8), woodMat);
      tapchan.position.set(-2.0, 0.85, 0.4);
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.12, 2.4), rugMat);
      carpet.position.set(-2.0, 1.22, 0.4);
      // Steaming brass samovar table
      const samTable = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 1.6), woodMat);
      samTable.position.set(2.6, 0.95, 1.0);
      const samBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.88, 12), brassMat);
      samBody.position.set(2.6, 1.82, 1.0);
      const samChimney = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 8), brassMat);
      samChimney.position.set(2.6, 2.42, 1.0);
      cg.add(deck, roof, wall, tapchan, carpet, samTable, samBody, samChimney);
      world.add(cg);

      const worldX = x + Math.cos(rotY) * 2.6 + Math.sin(rotY) * 1.0;
      const worldZ = z - Math.sin(rotY) * 2.6 + Math.cos(rotY) * 1.0;
      steamOrigins.push([worldX, worldZ]);
    };

    buildChoyxona(-14, -40, Math.PI / 2);
    buildChoyxona(14, -52, -Math.PI / 2);
    buildChoyxona(-14, -76, Math.PI / 2);
    buildChoyxona(14, -88, -Math.PI / 2);
    buildChoyxona(0, -124, 0);

    // Rising gentle steam plumes from all brass samovars
    const steamCount = steamOrigins.length * 14;
    const steamArr = new Float32Array(steamCount * 3);
    for (let s = 0; s < steamOrigins.length; s++) {
      const [ox, oz] = steamOrigins[s];
      for (let j = 0; j < 14; j++) {
        const idx = (s * 14 + j) * 3;
        steamArr[idx] = ox + (Math.random() - 0.5) * 0.6;
        steamArr[idx + 1] = 2.6 + Math.random() * 4.2;
        steamArr[idx + 2] = oz + (Math.random() - 0.5) * 0.6;
      }
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamArr, 3));
    const steamPts = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({ color: 0xfefce8, size: 0.55, transparent: true, opacity: 0.72, depthWrite: false })
    );
    world.add(steamPts);

    // Towering ancient plane trees ("Chinorlar") lining Buyrak road
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tz = -10 - Math.floor(i / 2) * 18;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 5.2, 8), barkMat);
      trunk.position.set(side * 9.0, 2.6, tz);
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 1), chinorLeafMat);
      crown.position.set(side * 9.0, 6.8, tz);
      world.add(trunk, crown);
    }

    // Chalk Oshiq circle drawn in the Choyxona courtyard (z = -108)
    const chalkRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.85, 32),
      lineMat
    );
    chalkRing.rotation.x = -Math.PI / 2;
    chalkRing.position.set(0, 0.12, -108);
    world.add(chalkRing);

    // 6 small golden oshiq tokens resting inside the chalk circle
    const oshiqGeo = new THREE.BoxGeometry(0.32, 0.2, 0.26);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tok = new THREE.Mesh(oshiqGeo, brassMat);
      tok.position.set(Math.cos(a) * 1.15, 0.22, -108 + Math.sin(a) * 1.15);
      world.add(tok);
    }

    // Collectible gold coins leading to Buyrak courtyard
    const coinGeo = new THREE.CylinderGeometry(0.58, 0.58, 0.15, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinsList: Array<{ mesh: THREE.Mesh; collected: boolean; x: number; z: number }> = [];
    for (let i = 0; i < 8; i++) {
      const cz = -20 - i * 10.5;
      const cx = i % 2 === 0 ? -1.8 : 1.8;
      const cm = new THREE.Mesh(coinGeo, brassMat);
      cm.position.set(cx, 1.3, cz);
      world.add(cm);
      coinsList.push({ mesh: cm, collected: false, x: cx, z: cz });
    }

    // Friend "Elyor" waving warmly right beside the chalk circle!
    const elyor = new THREE.Group();
    elyor.position.set(0, 0.1, -112.5);
    const eLegs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.3), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    eLegs.position.y = 0.425;
    const eTorso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.92, 0.4), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
    eTorso.position.y = 1.3;
    const eHead = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), skinMat);
    eHead.position.y = 2.05;
    const eDoppi = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    eDoppi.position.y = 2.3;
    const eWaveArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.72, 0.2), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
    eWaveArm.position.set(0.48, 1.9, 0);
    const eBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), brassMat);
    eBeacon.position.y = 3.2;
    elyor.add(eLegs, eTorso, eHead, eDoppi, eWaveArm, eBeacon);
    world.add(elyor);

    // Player Hero
    const hero = createHero3D(textures);
    hero.root.rotation.y = Math.PI;
    world.add(hero.root);

    let px = 0;
    let pz = 0;
    let vel = 0;
    let yaw = Math.PI;
    let walkPhase = 0;
    let lastHud = 0;

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    let prev = performance.now();
    const start = prev;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001));
      const t = (now - start) * 0.001;
      prev = now;

      const k = keysRef.current;
      if (pausedRef.current) {
        vel = 0;
      } else if (k.fwd) {
        vel = Math.min(9.5, vel + dt * 16);
      } else if (k.back) {
        vel = Math.max(-5.5, vel - dt * 18); // brake & reverse
      } else {
        vel *= Math.pow(0.08, dt);
      }

      const steer = pausedRef.current ? 0 : (k.right ? 1 : 0) - (k.left ? 1 : 0);
      pz -= vel * dt;
      px += steer * dt * 6.0;
      px = Math.max(-4.8, Math.min(4.8, px));
      pz = Math.max(-105.5, Math.min(6, pz));
      yaw = vel < -0.5 ? 0 : Math.PI - steer * 0.25;

      hero.root.position.set(px, 0, pz);
      hero.root.rotation.y = yaw;
      const moveMag = Math.abs(vel) + Math.abs(steer * 2);
      walkPhase += dt * Math.abs(vel || steer * 4) * 1.9;
      const swing = moveMag > 0.25 ? Math.sin(walkPhase) * Math.min(0.6, moveMag * 0.09) : 0;
      hero.leftLegPivot.rotation.x = swing;
      hero.rightLegPivot.rotation.x = -swing;
      hero.leftArmPivot.rotation.x = -swing * 0.8;
      hero.rightArmPivot.rotation.x = swing * 0.8;
      animateHeroJoints(hero, moveMag > 5 ? 'run' : moveMag > 0.25 ? 'walk' : 'idle', walkPhase);

      // Elyor waves joyfully & beacon spins
      eWaveArm.rotation.z = -2.2 + Math.sin(t * 5.2) * 0.45;
      eBeacon.rotation.y = t * 2.5;
      eBeacon.position.y = 3.2 + Math.sin(t * 3.0) * 0.16;

      // Steam plumes rise gently from samovars
      const sp = steamGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = sp.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        arr[i * 3 + 1] += dt * 1.4;
        if (arr[i * 3 + 1] > 6.8) arr[i * 3 + 1] = 2.6;
      }
      sp.needsUpdate = true;

      // Coins
      for (const c of coinsList) {
        if (c.collected) continue;
        c.mesh.rotation.y = t * 2.8;
        if (Math.hypot(px - c.x, pz - c.z) < 2.0) {
          c.collected = true;
          c.mesh.visible = false;
          cbRef.current.onCoinsDelta(15);
          playSound('coin', cbRef.current.muted);
          triggerHaptic('coin');
        }
      }

      // Trigger Reunion with Elyor!
      if (pz < -98 && !reunionShownRef.current && !gameDoneRef.current) {
        reunionShownRef.current = true;
        vel = 0;
        pausedRef.current = true;
        keysRef.current = { fwd: false, back: false, left: false, right: false };
        playSound('duo', cbRef.current.muted);
        setShowReunion(true);
      }

      // Camera
      camera.position.lerp(new THREE.Vector3(px * 0.5, 4.9, pz + 11.2), dt * 5.0);
      camera.lookAt(px * 0.35, 2.2, pz - 12);
      renderer.render(scene, camera);

      if (now - lastHud > 120) {
        lastHud = now;
        setDistanceLeft(Math.max(0, Math.round(105 + pz)));
        setSpeedKmh(Math.round(Math.abs(vel) * 3.6));
        if (pz < -92) {
          setLandmarkLabel('🤝 Elyor bilan uchrashuv · Oshiq o‘yini maydoni');
        } else if (pz < -24) {
          setLandmarkLabel('🍵 Choyxonalar va Chinorlar xiyoboni');
        } else {
          setLandmarkLabel("BUYRAK QISHLOG'I — CHOYXONALAR MARKAZI");
        }
      }

      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, 55);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      disposeObject3D(world);
      signTextures.forEach((tx) => tx.dispose());
      Object.values(textures).forEach((tx) => tx.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [gender, outfit]);

  return (
    <div className="w-full max-w-6xl flex flex-col gap-3">
      <HUD
        displayName={displayName}
        gender={gender}
        avatarUrl={avatarUrl}
        stageNumber={8}
        districtName={lang === 'uz' ? "Buyrak qishlog'i (Elyor)" : 'Buyrak Village (Elyor)'}
        season="autumn"
        coins={coins}
        muted={muted}
        lang={lang}
        onToggleMute={onToggleMute}
        onToggleLang={onToggleLang}
        onOpenPassport={onOpenPassport}
        onOpenMap={onOpenMap}
        onOpenAdmin={onOpenAdmin}
      />

      <div className="rounded-3xl overflow-hidden border-2 border-emerald-400/60 bg-slate-950 shadow-2xl">
        <div className="relative h-[440px] sm:h-[520px] w-full">
          <div ref={containerRef} className="w-full h-full" />

          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
            className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-emerald-400/60 text-white"
          >
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-amber-300">
              <MapPin className="w-5 h-5 shrink-0" />
              <span>{landmarkLabel}</span>
            </div>
            <div className="flex items-center gap-4 text-sm sm:text-base font-extrabold tabular-nums">
              <span className="text-sky-300">{speedKmh} km/h</span>
              <span className="text-emerald-300">{distanceLeft} m</span>
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-4 bg-slate-900 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onPointerDown={() => (keysRef.current.left = true)}
              onPointerUp={() => (keysRef.current.left = false)}
              onPointerLeave={() => (keysRef.current.left = false)}
              className="px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              {lang === 'uz' ? 'Chap (A)' : 'Left (A)'}
            </button>
            <button
              type="button"
              onPointerDown={() => (keysRef.current.fwd = true)}
              onPointerUp={() => (keysRef.current.fwd = false)}
              onPointerLeave={() => (keysRef.current.fwd = false)}
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
              {lang === 'uz' ? 'Oldinga (W)' : 'Forward (W)'}
            </button>
            <button
              type="button"
              onPointerDown={() => (keysRef.current.back = true)}
              onPointerUp={() => (keysRef.current.back = false)}
              onPointerLeave={() => (keysRef.current.back = false)}
              className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
              {lang === 'uz' ? 'Orqaga / Tormoz (S)' : 'Reverse / Brake (S)'}
            </button>
            <button
              type="button"
              onPointerDown={() => (keysRef.current.right = true)}
              onPointerUp={() => (keysRef.current.right = false)}
              onPointerLeave={() => (keysRef.current.right = false)}
              className="px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
            >
              {lang === 'uz' ? 'O‘ng (D)' : 'Right (D)'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOshiq(true)}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            {lang === 'uz' ? "Oshiq o'yini →" : 'Play Oshiq →'}
          </button>
        </div>
      </div>

      {/* Reunion Greeting Modal with Friend Elyor */}
      {showReunion && (
        <div
          className="fixed inset-0 z-[126] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#064e3b] via-[#0f172a] to-[#020617] text-white shadow-2xl overflow-hidden">
            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border-2 border-sky-400 flex items-center justify-center text-4xl shrink-0">
                  🤗
                </div>
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                    Buyrak Choyxonasi · Uchrashuv!
                  </div>
                  <h2 className="text-2xl font-black text-white">
                    Do&apos;stingiz Elyor bilan diydor!
                  </h2>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-2xl bg-slate-900/80 border border-amber-400/50 p-4">
                  <div className="text-xs font-black uppercase text-amber-300 mb-1">Elyor</div>
                  <p className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                    &ldquo;Ey do&apos;stim {displayName}! Buyrakka xush kelibsan! Seni ko&apos;rganimdan juda xursandman! Kel, choyxonada milliy <span className="text-amber-300">Oshiq o&apos;yini</span> o&apos;ynaymiz!&rdquo;
                  </p>
                </div>
                <div className="rounded-2xl bg-sky-950/60 border border-sky-400/45 p-4">
                  <div className="text-xs font-black uppercase text-sky-300 mb-1">{displayName}</div>
                  <p className="text-base sm:text-lg font-extrabold text-sky-100 leading-snug">
                    &ldquo;Assalomu alaykum, Elyor! Uchko&apos;prikdan hammadan so&apos;rab keldim. Qani, boshladik!&rdquo;
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setOshiqMode('solo');
                    setShowReunion(false);
                    setShowOshiq(true);
                  }}
                  className="py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base cursor-pointer shadow-lg"
                >
                  🎯 Elyor bilan o&apos;ynash
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOshiqMode('two_player');
                    setShowReunion(false);
                    setShowOshiq(true);
                  }}
                  className="py-3.5 px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-base inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Users className="w-5 h-5" /> 2-kishilik (Do&apos;st bilan)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showOshiq && (
        <OshiqGameModal
          displayName={displayName}
          initialMode={oshiqMode}
          lang={lang}
          muted={muted}
          onComplete={() => {
            setGameDone(true);
            gameDoneRef.current = true;
            onCoinsDelta(300);
            onToast(
              lang === 'uz'
                ? '🏆 +300 tanga, "Uchko‘prik Mastavasi" va "Ko‘k choy" qo‘lga kiritildi! 9-bosqich (Buvayda) ochildi!'
                : '🏆 +300 coins, "Uchkuprik Mastava", and "Ko‘k choy" awarded! Stage 9 (Buvayda) unlocked!'
            );
          }}
          onClose={() => {
            setShowOshiq(false);
            if (gameDoneRef.current) {
              onComplete();
            }
          }}
        />
      )}
    </div>
  );
};
