import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gender, Outfit } from '../game/types';
import { triggerHaptic } from '../game/haptics';
import { computeStereoSpatial, createSpatial8DAmbient, playSound } from '../game/sound';
import {
  createAnimatedWaterMaterial,
  createCinematicComposer,
  createSunbeamRig3D,
} from './cinemaFx';
import { SensoryOverlay7D } from './SensoryOverlay7D';
import { cloneRepeatedTexture, createProceduralTextures } from './textures';
import {
  animateHeroJoints,
  ChaserRig3D,
  createBush3D,
  createChaser3D,
  createChoyxonaTapchan3D,
  createClappingVillager3D,
  createGoldenArrow3D,
  createHero3D,
  createMulberryTree3D,
  createStreetLamp3D,
  createTandoor3D,
  createWeddingPavilion3D,
  createWoodenBridge3D,
  VillagerRig3D,
} from './models';
import { DirectionKey, Nursux3DControls } from './Nursux3DView';

export type Stage2Phase = 'road' | 'tea_break' | 'sochqi' | 'finished';

export interface SochqiCounts {
  coins: number;
  candies: number;
  walnuts: number;
  banknotes: number;
}

export interface Stage2Scoreboard {
  playerScore: number;
  rivalScores: [number, number, number];
  counts: SochqiCounts;
}

export interface Stage2Stats {
  stamina: number;
  maxStamina: number;
  level: number;
  roadCoins: number;
  teaBoostSec: number;
}

export type Stage2Target = 'road' | 'sochqi';

export interface Stage2Controls extends Nursux3DControls {
  drinkTea: () => void;
  toggleFrontView: () => void;
  jumpToSochqi: () => void;
  adminComplete: () => void;
}

interface OqmasjidStage2ViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
  muted: boolean;
  runKey: number;
  initialTarget?: Stage2Target;
  controlsRef: React.MutableRefObject<Stage2Controls | null>;
  onPhaseChange: (phase: Stage2Phase) => void;
  onTimeLeftChange: (sec: number) => void;
  onCoinsDelta: (delta: number) => void;
  onScoreboardChange: (board: Stage2Scoreboard) => void;
  onStatsChange: (stats: Stage2Stats) => void;
  onNearChoyxonaChange: (near: boolean) => void;
  onDashCooldownChange: (sec: number) => void;
  onToast: (msg: string) => void;
}

type SochqiKind = 'coin' | 'candy' | 'walnut' | 'banknote';

interface SochqiDrop {
  active: boolean;
  kind: SochqiKind;
  value: number;
  mesh: THREE.Group;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vy: number;
  rotSpeed: number;
  age: number;
  landed: boolean;
}

interface RoadCoin {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface RivalKid {
  id: number;
  name: string;
  rig: ChaserRig3D;
  x: number;
  z: number;
  yaw: number;
  runPhase: number;
  speed: number;
  score: number;
}

interface FloatingBadge {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface Particle3D {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const _vProj = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vLookTarget = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyColor = new THREE.Color();

const CHOYXONA_POS = { x: 7.4, z: -20 };
const PAVILION_HALF_X = 2.65;
const PAVILION_HALF_Z = 2.15;

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

function clampAroundPavilion(
  nx: number,
  nz: number,
  ox: number,
  oz: number,
  bound = 15.0
): [number, number] {
  let x = Math.max(-bound, Math.min(bound, nx));
  let z = Math.max(-bound, Math.min(bound, nz));
  if (Math.abs(x) < PAVILION_HALF_X && Math.abs(z) < PAVILION_HALF_Z) {
    if (Math.abs(ox) >= PAVILION_HALF_X) {
      x = ox >= 0 ? PAVILION_HALF_X : -PAVILION_HALF_X;
    } else {
      z = oz >= 0 ? PAVILION_HALF_Z : -PAVILION_HALF_Z;
    }
  }
  return [x, z];
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgTop: string,
  bgBot: string,
  borderCol: string,
  textCol: string,
  anisotropy: number,
  w = 1024,
  h = 384
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  ctx.fillStyle = borderCol;
  for (const [cx, cy] of [
    [32, 32],
    [w - 32, 32],
    [32, h - 32],
    [w - 32, h - 32],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${subtitle ? 64 : 58}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(title, w / 2, subtitle ? h * 0.43 : h * 0.5);

  if (subtitle) {
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeCarpetTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 476, 476);
  ctx.strokeStyle = '#0D9488';
  ctx.lineWidth = 8;
  ctx.strokeRect(38, 38, 436, 436);

  ctx.fillStyle = '#991B1B';
  ctx.fillRect(64, 64, 384, 384);
  for (let gx = 128; gx <= 384; gx += 128) {
    for (let gy = 128; gy <= 384; gy += 128) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(gx, gy - 42);
      ctx.lineTo(gx + 42, gy);
      ctx.lineTo(gx, gy + 42);
      ctx.lineTo(gx - 42, gy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.arc(gx, gy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export const OqmasjidStage2View: React.FC<OqmasjidStage2ViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
  muted,
  runKey,
  initialTarget = 'road',
  controlsRef,
  onPhaseChange,
  onTimeLeftChange,
  onCoinsDelta,
  onScoreboardChange,
  onStatsChange,
  onNearChoyxonaChange,
  onDashCooldownChange,
  onToast,
}) => {
  const initialTargetRef = useRef<Stage2Target>(initialTarget);
  initialTargetRef.current = initialTarget;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phaseLocal, setPhaseLocal] = useState<Stage2Phase>('road');
  const [roadHint, setRoadHint] = useState('Chorrahadan chapga burilib Oqmasjidga yuring');
  const [flashAlpha, setFlashAlpha] = useState(0);
  const [badges, setBadges] = useState<FloatingBadge[]>([]);
  const [dashFx, setDashFx] = useState(0);
  const [splashFx, setSplashFx] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    onPhaseChange,
    onTimeLeftChange,
    onCoinsDelta,
    onScoreboardChange,
    onStatsChange,
    onNearChoyxonaChange,
    onDashCooldownChange,
    onToast,
  });
  propsRef.current = {
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    onPhaseChange,
    onTimeLeftChange,
    onCoinsDelta,
    onScoreboardChange,
    onStatsChange,
    onNearChoyxonaChange,
    onDashCooldownChange,
    onToast,
  };

  const appearanceSyncRef = useRef<(() => void) | null>(null);
  const restartRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    appearanceSyncRef.current?.();
  }, [gender, outfit, speedBoosted, avatarUrl]);

  useEffect(() => {
    restartRef.current?.();
  }, [runKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(240, container.clientHeight);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 120, 320);

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.2, 290);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.42);
    sunLight.position.set(16, 26, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.radius = 3;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -24;
    sunLight.shadow.camera.right = 24;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(maxAnisotropy);
    textures.grass.repeat.set(44, 44);
    textures.road.repeat.set(6, 20);
    textures.roadBump.repeat.set(6, 20);
    textures.paxsaBump.repeat.set(2, 1);

    const extraTextures: THREE.Texture[] = [];
    const registerTex = (t: THREE.CanvasTexture) => {
      extraTextures.push(t);
      return t;
    };

    const islomSignTex = registerTex(
      makeSignTexture(
        'ISLOM QISHLOG‘I',
        'Farg‘ona viloyati · O‘zbekiston tumani',
        '#0369A1',
        '#0C4A6E',
        '#F8FAFC',
        '#FFFFFF',
        maxAnisotropy,
        1024,
        360
      )
    );
    const oqmasjidArchTex = registerTex(
      makeSignTexture(
        'OQMASJID QISHLOG‘IGA XUSH KELIBSIZ!',
        '2-BOSQICH · TO‘YDA SOCHQI TERISH',
        '#0F766E',
        '#115E59',
        '#FBBF24',
        '#FEF3C7',
        maxAnisotropy,
        1536,
        340
      )
    );
    const crossSignTex = registerTex(
      makeSignTexture(
        '← ISLOM / OQMASJID',
        '',
        '#0F766E',
        '#065F46',
        '#FBBF24',
        '#FFFFFF',
        maxAnisotropy,
        512,
        160
      )
    );
    const shiyponSignTex = registerTex(
      makeSignTexture(
        'TO‘Y MUBORAK · SOCHQI TERISH!',
        '',
        '#991B1B',
        '#7F1D1D',
        '#FBBF24',
        '#FEF3C7',
        maxAnisotropy,
        1024,
        180
      )
    );
    const carpetTex = registerTex(makeCarpetTexture(maxAnisotropy));

    // =========================================================================
    // WORLD A: PLAYER-CONTROLLED OPEN ROAD (NURSUX -> CHOYXONA -> LEFT TURN -> ISLOM -> OQMASJID ARCH)
    // =========================================================================
    const roadGroup = new THREE.Group();
    scene.add(roadGroup);

    const rGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(380, 380),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    rGrass.rotation.x = -Math.PI / 2;
    rGrass.position.set(-40, 0, -40);
    rGrass.receiveShadow = true;
    roadGroup.add(rGrass);

    // Distant Fergana foothill ridges on the horizon
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
    for (let i = 0; i < 12; i++) {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(28 + (i % 3) * 12, 22 + (i % 4) * 7, 7),
        hillMat
      );
      const ang = (i / 12) * Math.PI * 2;
      hill.position.set(-40 + Math.cos(ang) * 155, 10, -40 + Math.sin(ang) * 155);
      roadGroup.add(hill);
    }

    const roadAsphaltTex = registerTex(cloneRepeatedTexture(textures.asphalt, 2, 16));
    const roadAsphaltBump = registerTex(cloneRepeatedTexture(textures.asphaltBump, 2, 16));
    const westAsphaltTex = registerTex(cloneRepeatedTexture(textures.asphalt, 24, 2));
    const westAsphaltBump = registerTex(cloneRepeatedTexture(textures.asphaltBump, 24, 2));
    const curbTex = registerTex(cloneRepeatedTexture(textures.concrete, 2, 22));
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadAsphaltTex,
      bumpMap: roadAsphaltBump,
      bumpScale: 0.03,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const westRoadMat = new THREE.MeshStandardMaterial({
      map: westAsphaltTex,
      bumpMap: westAsphaltBump,
      bumpScale: 0.03,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const curbStoneMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.86,
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: textures.road,
      bumpMap: textures.roadBump,
      bumpScale: 0.045,
      roughness: 0.9,
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Northbound Segment (z: +16..-54)
    const northShoulder = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 76), shoulderMat);
    northShoulder.rotation.x = -Math.PI / 2;
    northShoulder.position.set(0, 0.015, -22);
    northShoulder.receiveShadow = true;
    roadGroup.add(northShoulder);

    const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 74), roadMat);
    northRoad.rotation.x = -Math.PI / 2;
    northRoad.position.set(0, 0.03, -21);
    northRoad.receiveShadow = true;
    roadGroup.add(northRoad);

    // Concrete curbs along Northbound road (gapped cleanly at West intersection & bridge)
    for (const cx of [-4.45, 4.45]) {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 43), curbStoneMat);
      c1.position.set(cx, 0.07, -6.5);
      c1.receiveShadow = true;
      roadGroup.add(c1);
    }

    // Westbound Segment after Left Turn (x: +6..-108 at z = -46)
    const westShoulder = new THREE.Mesh(new THREE.PlaneGeometry(120, 12.5), shoulderMat);
    westShoulder.rotation.x = -Math.PI / 2;
    westShoulder.position.set(-48, 0.016, -46);
    westShoulder.receiveShadow = true;
    roadGroup.add(westShoulder);

    const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(116, 8.6), westRoadMat);
    westRoad.rotation.x = -Math.PI / 2;
    westRoad.position.set(-48, 0.032, -46);
    westRoad.receiveShadow = true;
    roadGroup.add(westRoad);

    for (const cz of [-41.55, -50.45]) {
      const wc = new THREE.Mesh(new THREE.BoxGeometry(96, 0.14, 0.32), curbStoneMat);
      wc.position.set(-54, 0.07, cz);
      wc.receiveShadow = true;
      roadGroup.add(wc);
    }

    for (let z = 10; z >= -38; z -= 4.5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.2), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.048, z);
      roadGroup.add(dash);
    }
    for (let x = -8; x >= -96; x -= 4.5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.22), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.048, -46);
      roadGroup.add(dash);
    }

    // Streetlamps & organic roadside bushes
    for (let z = 6; z >= -34; z -= 18) {
      const lampL = createStreetLamp3D(false);
      lampL.position.set(-5.3, 0, z);
      roadGroup.add(lampL);
      if (Math.abs(z - CHOYXONA_POS.z) > 6) {
        const lampR = createStreetLamp3D(false);
        lampR.position.set(5.3, 0, z);
        lampR.rotation.y = Math.PI;
        roadGroup.add(lampR);
      }
    }
    for (let x = -14; x >= -88; x -= 20) {
      const lampW = createStreetLamp3D(false);
      lampW.position.set(x, 0, -40.7);
      lampW.rotation.y = -Math.PI / 2;
      roadGroup.add(lampW);
    }
    for (const [bx, bz, bs] of [
      [-5.6, 1, 0.95],
      [5.8, -8, 1.05],
      [-5.8, -24, 1.0],
      [-18, -52.5, 1.1],
      [-42, -52.5, 0.95],
      [-62, -40.2, 1.05],
    ] as [number, number, number][]) {
      const b = createBush3D(bs);
      b.position.set(bx, 0, bz);
      roadGroup.add(b);
    }

    // Instanced Poplar Trees (Terak) lining both segments (skipping Choyxona bay!)
    const poplarPositions: [number, number][] = [];
    for (let z = 12; z >= -36; z -= 5.5) {
      poplarPositions.push([-7.2, z]);
      if (Math.abs(z - CHOYXONA_POS.z) > 6.5) {
        poplarPositions.push([7.2, z]);
      }
    }
    for (let x = -12; x >= -96; x -= 5.8) {
      poplarPositions.push([x, -38.8], [x, -53.2]);
    }
    const poplarTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.3, 3.6, 8),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x9ca3af, roughness: 0.85 }),
      poplarPositions.length
    );
    const poplarCrownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.15, 6.2, 9),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
      poplarPositions.length
    );
    poplarPositions.forEach(([px, pz], i) => {
      const sc = 0.86 + (i % 4) * 0.09;
      _dummyPos.set(px, 1.8 * sc, pz);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc, sc);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      poplarTrunkInst.setMatrixAt(i, _dummyMat);

      _dummyPos.set(px, 5.1 * sc, pz);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      poplarCrownInst.setMatrixAt(i, _dummyMat);

      _dummyColor.setHex(i % 2 === 0 ? 0x15803d : 0x22c55e);
      poplarCrownInst.setColorAt(i, _dummyColor);
    });
    poplarTrunkInst.instanceMatrix.needsUpdate = true;
    poplarCrownInst.instanceMatrix.needsUpdate = true;
    if (poplarCrownInst.instanceColor) poplarCrownInst.instanceColor.needsUpdate = true;
    poplarTrunkInst.computeBoundingSphere();
    poplarCrownInst.computeBoundingSphere();
    poplarTrunkInst.castShadow = true;
    poplarCrownInst.castShadow = true;
    roadGroup.add(poplarTrunkInst, poplarCrownInst);

    // Traditional Roadside Choyxona / Tapchan
    const choyxona = createChoyxonaTapchan3D(textures, maxAnisotropy);
    extraTextures.push(choyxona.signTexture);
    choyxona.group.position.set(CHOYXONA_POS.x, 0, CHOYXONA_POS.z);
    choyxona.group.rotation.y = -Math.PI / 2;
    roadGroup.add(choyxona.group);

    // Animated Reflective Roadside Ariq Stream & Wooden Bridge at z = -31
    const animatedWater = createAnimatedWaterMaterial(textures.water);
    const roadAriq = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 2.2, 24, 5),
      animatedWater.material
    );
    roadAriq.rotation.x = -Math.PI / 2;
    roadAriq.position.set(0, 0.055, -31);
    roadAriq.receiveShadow = true;
    roadGroup.add(roadAriq);
    const roadBridge = createWoodenBridge3D(textures, 9.4, 3.1);
    roadBridge.position.set(0, 0, -31);
    roadGroup.add(roadBridge);

    // Subtle glowing turquoise ring on road shoulder in front of Choyxona showing stop spot
    const choyRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.38, 28),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      })
    );
    choyRing.rotation.x = -Math.PI / 2;
    choyRing.position.set(CHOYXONA_POS.x - 3.3, 0.05, CHOYXONA_POS.z);
    roadGroup.add(choyRing);

    // Crossroads Signpost pointing LEFT ("← ISLOM / OQMASJID")
    const crossTurnSign = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 });
    const ctPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10), postMat);
    ctPost.position.y = 1.6;
    const ctBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.9, 0.12),
      new THREE.MeshStandardMaterial({ map: crossSignTex, roughness: 0.4 })
    );
    ctBoard.position.set(0, 2.75, 0);
    crossTurnSign.add(ctPost, ctBoard);
    crossTurnSign.position.set(5.4, 0, -52.5);
    crossTurnSign.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    roadGroup.add(crossTurnSign);

    // Realistic Roadside Village Sign: "ISLOM QISHLOG'I" at x = -28, z = -39.8
    const islomSignGroup = new THREE.Group();
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
    const sPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 0.9), concreteMat);
    sPlinth.position.y = 0.175;
    const sPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 10), postMat);
    sPostL.position.set(-1.35, 1.65, 0);
    const sPostR = sPostL.clone();
    sPostR.position.x = 1.35;
    const sFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 1.45, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
    );
    sFrame.position.set(0, 2.65, 0);
    const sFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.7, 1.3),
      new THREE.MeshStandardMaterial({ map: islomSignTex, roughness: 0.35 })
    );
    sFace.position.set(0, 2.65, 0.08);
    islomSignGroup.add(sPlinth, sPostL, sPostR, sFrame, sFace);
    islomSignGroup.position.set(-28, 0, -39.8);
    islomSignGroup.rotation.y = Math.PI / 3.4;
    islomSignGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    roadGroup.add(islomSignGroup);

    // Grand Ornamented Uzbek Welcome Arch: "OQMASJID QISHLOG'IGA XUSH KELIBSIZ!" at x = -72, z = -46
    const archGroup = new THREE.Group();
    const tealTileMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.28,
      metalness: 0.25,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.85,
      roughness: 0.22,
    });
    const creamMarbleMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

    for (const sideZ of [-5.2, 5.2]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 2.0), creamMarbleMat);
      base.position.set(0, 0.55, sideZ);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 1.5), tealTileMat);
      col.position.set(0, 3.7, sideZ);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.35, 1.68), goldMat);
      trim.position.set(0, 6.2, sideZ);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), tealTileMat);
      dome.position.set(0, 6.95, sideZ);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8), goldMat);
      spire.position.set(0, 7.95, sideZ);
      archGroup.add(base, col, trim, dome, spire);
    }

    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 12.2), tealTileMat);
    archBeam.position.set(0, 5.8, 0);
    const archTopCrown = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.4, 12.6), goldMat);
    archTopCrown.position.set(0, 7.05, 0);
    const archBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 1.95),
      new THREE.MeshStandardMaterial({ map: oqmasjidArchTex, roughness: 0.3 })
    );
    archBanner.rotation.y = Math.PI / 2;
    archBanner.position.set(0.84, 5.8, 0);
    archGroup.add(archBeam, archTopCrown, archBanner);
    archGroup.position.set(-72, 0, -46);
    archGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    roadGroup.add(archGroup);

    // Collectible 3D Gold Coins scattered along the open road!
    const roadCoinGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16);
    const goldCoinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const roadCoins: RoadCoin[] = [];
    const roadCoinCoords: [number, number][] = [];
    for (let z = 4; z >= -42; z -= 4.2) {
      const xOff = z % 8 === 0 ? -1.4 : 1.4;
      roadCoinCoords.push([xOff, z]);
    }
    // Bonus cluster near Choyxona
    roadCoinCoords.push([3.6, -18.5], [3.6, -21.5]);
    // Curve & Westbound road through Islom to Oqmasjid Arch
    roadCoinCoords.push([-2.5, -45.5], [-6.5, -46.5]);
    for (let x = -11; x >= -67; x -= 4.6) {
      const zOff = Math.round(x) % 2 === 0 ? -44.6 : -47.4;
      roadCoinCoords.push([x, zOff]);
    }
    roadCoinCoords.forEach(([cx, cz], idx) => {
      const m = new THREE.Mesh(roadCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(cx, 0.95, cz);
      m.castShadow = true;
      roadGroup.add(m);
      roadCoins.push({ mesh: m, x: cx, z: cz, collected: false, phase: idx * 0.5 });
    });

    // =========================================================================
    // WORLD B: LIVELY OQMASJID WEDDING COURTYARD WITH KELIN-KUYOV AYVONCHA & CROWD
    // =========================================================================
    const courtyardGroup = new THREE.Group();
    courtyardGroup.visible = false;
    scene.add(courtyardGroup);

    const COURTYARD_HALF = 16.5;
    const cGround = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 })
    );
    cGround.rotation.x = -Math.PI / 2;
    cGround.receiveShadow = true;
    courtyardGroup.add(cGround);

    const cFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(COURTYARD_HALF * 2 + 2, COURTYARD_HALF * 2 + 2),
      new THREE.MeshStandardMaterial({
        map: textures.road,
        bumpMap: textures.roadBump,
        bumpScale: 0.04,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    cFloor.rotation.x = -Math.PI / 2;
    cFloor.position.y = 0.02;
    cFloor.receiveShadow = true;
    courtyardGroup.add(cFloor);

    // Decorative Wedding Courtyard Marble Basin with Animated Reflective Water
    const cBasinRim = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.9, 0.36, 18),
      creamMarbleMat
    );
    cBasinRim.position.set(0, 0.18, 13.6);
    cBasinRim.receiveShadow = true;
    const cBasinWater = new THREE.Mesh(
      new THREE.CircleGeometry(1.52, 20),
      animatedWater.material
    );
    cBasinWater.rotation.x = -Math.PI / 2;
    cBasinWater.position.set(0, 0.37, 13.6);
    courtyardGroup.add(cBasinRim, cBasinWater);

    // Grand Central Uzbek Wedding Gilam (Carpet)
    const carpetMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshStandardMaterial({
        map: carpetTex,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    carpetMesh.rotation.x = -Math.PI / 2;
    carpetMesh.position.y = 0.04;
    carpetMesh.receiveShadow = true;
    courtyardGroup.add(carpetMesh);

    // Natural perimeter: carved wooden posts + low paxsa garden border + dense outer mulberry/poplar grove
    const woodPostMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });
    for (let s = -COURTYARD_HALF; s <= COURTYARD_HALF; s += 5.5) {
      for (const [px, pz] of [
        [s, -COURTYARD_HALF],
        [s, COURTYARD_HALF],
        [-COURTYARD_HALF, s],
        [COURTYARD_HALF, s],
      ]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.2, 8), woodPostMat);
        post.position.set(px, 1.1, pz);
        post.castShadow = true;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), goldMat);
        cap.position.set(px, 2.28, pz);
        courtyardGroup.add(post, cap);
      }
    }
    const fenceRailH = new THREE.BoxGeometry(COURTYARD_HALF * 2, 0.16, 0.16);
    const fenceRailV = new THREE.BoxGeometry(0.16, 0.16, COURTYARD_HALF * 2);
    for (const [rx, rz, g] of [
      [0, -COURTYARD_HALF, fenceRailH],
      [0, COURTYARD_HALF, fenceRailH],
      [-COURTYARD_HALF, 0, fenceRailV],
      [COURTYARD_HALF, 0, fenceRailV],
    ] as [number, number, THREE.BoxGeometry][]) {
      const r = new THREE.Mesh(g, railMat);
      r.position.set(rx, 1.15, rz);
      courtyardGroup.add(r);
    }

    // North Wedding Banner Awning
    const northBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 1.6),
      new THREE.MeshStandardMaterial({ map: shiyponSignTex, roughness: 0.35 })
    );
    northBanner.position.set(0, 3.6, -COURTYARD_HALF);
    courtyardGroup.add(northBanner);

    // Central Decorated Raised Pavilion ("Ayvoncha") with Bride ("Kelin") & Groom ("Kuyov")!
    const pavilion = createWeddingPavilion3D(textures, maxAnisotropy);
    extraTextures.push(pavilion.signTexture);
    pavilion.group.position.set(0, 0, 0);
    courtyardGroup.add(pavilion.group);

    // Animated Clapping & Cheering Crowd (14 Villagers surrounding the wedding!)
    const villagers: VillagerRig3D[] = [];
    const crowdColors = [0x0f766e, 0x7c3aed, 0xb45309, 0x1d4ed8, 0xbe123c, 0x047857];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.18;
      const rad = 13.4 + (i % 2) * 1.3;
      const vx = Math.cos(ang) * rad;
      const vz = Math.sin(ang) * rad;
      const isWoman = i % 2 === 1;
      const vRig = createClappingVillager3D(
        textures,
        crowdColors[i % crowdColors.length],
        isWoman,
        i * 0.7
      );
      vRig.root.position.set(vx, 0, vz);
      vRig.root.rotation.y = Math.atan2(-vx, -vz);
      courtyardGroup.add(vRig.root);
      villagers.push(vRig);
    }

    // Courtyard Corner Mulberry Trees & Festive Tandoor + Outer Orchard Grove
    for (const [tx, tz] of [
      [-14.5, -14.5],
      [14.5, -14.5],
      [-14.5, 14.5],
      [-22, -8],
      [22, -6],
      [-20, 12],
      [21, 13],
      [0, -23],
      [-10, -22],
      [11, -22],
    ]) {
      const tr = createMulberryTree3D(textures, false);
      tr.position.set(tx, 0, tz);
      courtyardGroup.add(tr);
    }
    const cTandoor = createTandoor3D(textures);
    cTandoor.position.set(13.8, 0, 13.8);
    cTandoor.rotation.y = -Math.PI * 0.75;
    courtyardGroup.add(cTandoor);

    // Overhead Festive Atlas String Banners
    const bannerColors = [0xf59e0b, 0x0ea5e9, 0xec4899, 0x10b981, 0xf43f5e];
    const flagGeo = new THREE.ConeGeometry(0.32, 0.55, 3);
    for (const zLine of [-10, -4.5, 4.5, 10]) {
      for (let fx = -14; fx <= 14; fx += 2.3) {
        const flag = new THREE.Mesh(
          flagGeo,
          new THREE.MeshStandardMaterial({
            color: bannerColors[Math.abs(Math.round(fx + zLine)) % bannerColors.length],
            roughness: 0.55,
          })
        );
        const sag = Math.cos((fx / 15) * (Math.PI / 2)) * 0.85;
        flag.position.set(fx, 5.2 - sag, zLine);
        flag.rotation.x = Math.PI;
        courtyardGroup.add(flag);
      }
    }

    // =========================================================================
    // SHARED HERO, GOLDEN GUIDANCE ARROW, RIVAL KIDS, SOCHQI POOL & PARTICLES
    // =========================================================================
    const hero = createHero3D(textures);
    hero.root.position.set(0, 0, 10);
    hero.root.rotation.y = Math.PI;
    scene.add(hero.root);

    const goldenArrow = createGoldenArrow3D();
    goldenArrow.position.set(0, 2.55, 10);
    scene.add(goldenArrow);

    const sunbeams = createSunbeamRig3D();
    scene.add(sunbeams.group);

    const composer = createCinematicComposer(
      renderer,
      scene,
      camera,
      initW,
      initH,
      isSoftwareGl
    );
    const ambient8D = createSpatial8DAmbient();

    const rivalSpecs = [
      { id: 1, name: 'Aziz', shirt: 0xef4444, vest: 0x991b1b, x: -7.5, z: 7.5, speed: 6.15 },
      { id: 2, name: 'Bobur', shirt: 0xf97316, vest: 0x9a3412, x: 7.5, z: 7.5, speed: 5.95 },
      { id: 3, name: 'Sardor', shirt: 0x0ea5e9, vest: 0x075985, x: 0, z: 10.5, speed: 6.3 },
    ];
    const rivals: RivalKid[] = rivalSpecs.map((rs) => {
      const rig = createChaser3D(textures, rs.shirt, rs.vest);
      rig.root.position.set(rs.x, 0, rs.z);
      rig.root.visible = false;
      scene.add(rig.root);
      return {
        id: rs.id,
        name: rs.name,
        rig,
        x: rs.x,
        z: rs.z,
        yaw: Math.PI,
        runPhase: rs.id,
        speed: rs.speed,
        score: 0,
      };
    });

    // Pool of 28 Raining Sochqi Drops
    const sochqiPool: SochqiDrop[] = [];
    const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.09, 14);
    const candyBodyGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.44, 10);
    const candyBowGeo = new THREE.ConeGeometry(0.16, 0.2, 6);
    const candyMatPink = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.25, metalness: 0.2 });
    const candyMatCyan = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.25, metalness: 0.2 });
    const walnutGeo = new THREE.DodecahedronGeometry(0.24, 1);
    const walnutMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const banknoteGeo = new THREE.BoxGeometry(0.68, 0.04, 0.34);
    const banknoteMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    const ringGeo = new THREE.RingGeometry(0.26, 0.4, 18);

    const buildDropMesh = (kind: SochqiKind): THREE.Group => {
      const g = new THREE.Group();
      if (kind === 'coin') {
        const m = new THREE.Mesh(coinGeo, goldCoinMat);
        m.rotation.z = Math.PI / 2;
        m.castShadow = true;
        g.add(m);
      } else if (kind === 'candy') {
        const body = new THREE.Mesh(candyBodyGeo, candyMatPink);
        body.rotation.z = Math.PI / 2;
        const bowL = new THREE.Mesh(candyBowGeo, candyMatCyan);
        bowL.rotation.z = -Math.PI / 2;
        bowL.position.x = -0.3;
        const bowR = new THREE.Mesh(candyBowGeo, candyMatCyan);
        bowR.rotation.z = Math.PI / 2;
        bowR.position.x = 0.3;
        g.add(body, bowL, bowR);
      } else if (kind === 'walnut') {
        const wMesh = new THREE.Mesh(walnutGeo, walnutMat);
        wMesh.scale.set(1.15, 0.95, 0.95);
        wMesh.castShadow = true;
        g.add(wMesh);
      } else {
        const bill = new THREE.Mesh(banknoteGeo, banknoteMat);
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.35), goldCoinMat);
        bill.castShadow = true;
        g.add(bill, band);
      }
      return g;
    };

    const kindsCycle: SochqiKind[] = [
      'coin',
      'candy',
      'walnut',
      'coin',
      'banknote',
      'candy',
      'walnut',
    ];
    for (let i = 0; i < 28; i++) {
      const kind = kindsCycle[i % kindsCycle.length];
      const value =
        kind === 'banknote' ? 25 : kind === 'coin' ? 15 : kind === 'candy' ? 10 : 5;
      const mesh = buildDropMesh(kind);
      mesh.visible = false;
      scene.add(mesh);

      const ringColor =
        kind === 'banknote'
          ? 0x10b981
          : kind === 'coin'
          ? 0xfbbf24
          : kind === 'candy'
          ? 0xec4899
          : 0xd97706;
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.visible = false;
      scene.add(ring);

      sochqiPool.push({
        active: false,
        kind,
        value,
        mesh,
        ring,
        x: 0,
        y: 0,
        z: 0,
        vy: 0,
        rotSpeed: 2 + (i % 4),
        age: 0,
        landed: false,
      });
    }

    // 3D Sparkle & Tea Steam Particle Pool
    const particles: Particle3D[] = [];
    const particleGeo = new THREE.SphereGeometry(0.09, 6, 6);
    for (let i = 0; i < 60; i++) {
      const mesh = new THREE.Mesh(
        particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
      );
      mesh.visible = false;
      scene.add(mesh);
      particles.push({ active: false, mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    const spawnParticle = (
      x: number,
      y: number,
      z: number,
      colorHex: number,
      gravity = true
    ) => {
      for (const p of particles) {
        if (!p.active) {
          p.active = true;
          p.life = 0;
          p.maxLife = gravity ? 0.52 : 0.9;
          p.vx = (Math.random() - 0.5) * (gravity ? 4.5 : 0.6);
          p.vy = gravity ? 2.0 + Math.random() * 3.2 : 0.9 + Math.random() * 0.7;
          p.vz = (Math.random() - 0.5) * (gravity ? 4.5 : 0.6);
          p.mesh.position.set(x, y, z);
          const m = p.mesh.material as THREE.MeshBasicMaterial;
          m.color.setHex(colorHex);
          m.opacity = 1;
          p.mesh.visible = true;
          return;
        }
      }
    };

    // Selfie Texture & Appearance Sync
    let loadedAvatarTex: THREE.Texture | null = null;
    let lastAvatarUrl: string | null = null;
    const syncAppearance = () => {
      const { gender: g, outfit: o, speedBoosted: sb, avatarUrl: url } = propsRef.current;
      if (url !== lastAvatarUrl) {
        lastAvatarUrl = url;
        if (loadedAvatarTex) {
          loadedAvatarTex.dispose();
          loadedAvatarTex = null;
        }
        if (url) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const tex = new THREE.Texture(img);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            loadedAvatarTex = tex;
            hero.updateAppearance(g, o, sb, loadedAvatarTex);
          };
          img.src = url;
        } else {
          hero.updateAppearance(g, o, sb, null);
        }
      } else {
        hero.updateAppearance(g, o, sb, loadedAvatarTex);
      }
    };
    appearanceSyncRef.current = syncAppearance;
    syncAppearance();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // =========================================================================
    // RUNTIME STATE MACHINE (ROAD -> TEA BREAK -> SOCHQI -> FINISHED)
    // =========================================================================
    const state = {
      phase: 'road' as Stage2Phase,
      px: 0,
      pz: 10,
      py: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      playerYaw: Math.PI,
      camYaw: 0,
      camDragCooldown: 0,
      camDist: 5.2,
      frontView: false,
      camPos: new THREE.Vector3(0, 2.7, 15.2),
      camLook: new THREE.Vector3(0, 1.35, 10),
      runPhase: 0,
      stepDist: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashCdTimer: 0,
      stamina: 100,
      maxStamina: 100,
      level: 1,
      roadCoins: 0,
      teaVisited: false,
      teaBoostSec: 0,
      teaT: 0,
      nearChoyxona: false,
      islomNotified: false,
      timeLeft: 90,
      lastTimeSec: 90,
      dropTimer: 0,
      playerScore: 0,
      counts: { coins: 0, candies: 0, walnuts: 0, banknotes: 0 },
      dpad: { up: false, down: false, left: false, right: false },
      flashVal: 0,
      statsPushTimer: 0,
      splashFx: 0,
      lastDashFx: 0,
      lastSplashFx: 0,
      ariqSplashCool: 0,
    };

    const activeBadges: (FloatingBadge & {
      worldX: number;
      worldY: number;
      worldZ: number;
      life: number;
    })[] = [];
    let badgeSeq = 1;
    const pushBadge = (x: number, y: number, z: number, text: string, color: string) => {
      activeBadges.push({
        id: badgeSeq++,
        x: 0,
        y: 0,
        worldX: x,
        worldY: y,
        worldZ: z,
        text,
        color,
        life: 0.95,
      });
    };

    const pushStatsNow = () => {
      propsRef.current.onStatsChange({
        stamina: Math.round(state.stamina),
        maxStamina: state.maxStamina,
        level: state.level,
        roadCoins: state.roadCoins,
        teaBoostSec: Math.ceil(state.teaBoostSec),
      });
    };

    const spawnSochqiWave = (count: number) => {
      let spawned = 0;
      for (const drop of sochqiPool) {
        if (drop.active) continue;
        drop.active = true;
        drop.landed = false;
        drop.age = 0;
        // Spawn safely outside central Kelin-Kuyov pavilion footprint
        let sx = 0;
        let sz = 0;
        for (let tries = 0; tries < 8; tries++) {
          sx = (Math.random() - 0.5) * 26;
          sz = (Math.random() - 0.5) * 25;
          if (Math.abs(sx) > 3.2 || Math.abs(sz) > 2.7) break;
        }
        drop.x = sx;
        drop.z = sz;
        drop.y = 7.5 + Math.random() * 4.0;
        drop.vy = -(2.4 + Math.random() * 1.4);
        drop.mesh.position.set(drop.x, drop.y, drop.z);
        drop.mesh.visible = true;
        drop.ring.position.set(drop.x, 0.06, drop.z);
        drop.ring.visible = true;
        spawned++;
        if (spawned >= count) break;
      }
    };

    const enterSochqiStage = () => {
      state.phase = 'sochqi';
      setPhaseLocal('sochqi');
      propsRef.current.onPhaseChange('sochqi');
      if (state.nearChoyxona) {
        state.nearChoyxona = false;
        propsRef.current.onNearChoyxonaChange(false);
      }
      roadGroup.visible = false;
      courtyardGroup.visible = true;
      goldenArrow.visible = false;
      hero.piyolaGroup.visible = false;

      state.px = 0;
      state.pz = 6.2;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDist = 6.4;
      state.frontView = false;
      state.camPos.set(0, 4.0, 12.8);
      state.camLook.set(0, 1.3, 0);
      state.timeLeft = 90;
      state.lastTimeSec = 90;
      state.playerScore = 0;
      state.counts = { coins: 0, candies: 0, walnuts: 0, banknotes: 0 };
      state.dropTimer = 0.25;
      state.flashVal = 0.9;
      setFlashAlpha(0.9);

      rivals.forEach((rv, idx) => {
        rv.x = rivalSpecs[idx].x;
        rv.z = rivalSpecs[idx].z;
        rv.score = 0;
        rv.rig.root.position.set(rv.x, 0, rv.z);
        rv.rig.root.visible = true;
      });
      sochqiPool.forEach((d) => {
        d.active = false;
        d.mesh.visible = false;
        d.ring.visible = false;
      });
      spawnSochqiWave(7);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onTimeLeftChange(90);
      propsRef.current.onScoreboardChange({
        playerScore: 0,
        rivalScores: [0, 0, 0],
        counts: { ...state.counts },
      });
      propsRef.current.onToast(
        'Oqmasjid to‘yiga xush kelibsiz! Kelin-Kuyov ayvonchasi atrofida 90s sochqi tering!'
      );
    };

    const startTeaBreak = () => {
      if (state.phase !== 'road' || !state.nearChoyxona) return;
      state.phase = 'tea_break';
      state.teaT = 0;
      state.vx = 0;
      state.vz = 0;
      state.py = 0;
      state.vy = 0;
      state.dpad = { up: false, down: false, left: false, right: false };
      setPhaseLocal('tea_break');
      propsRef.current.onPhaseChange('tea_break');

      // Stand beside tapchan facing the road camera so user sees face + cotton-flower piyola!
      state.px = CHOYXONA_POS.x - 3.35;
      state.pz = CHOYXONA_POS.z;
      state.playerYaw = -Math.PI / 2;
      hero.piyolaGroup.visible = true;
      hero.leftLegPivot.rotation.x = 0;
      hero.rightLegPivot.rotation.x = 0;
      hero.leftArmPivot.rotation.x = 0;
      triggerHaptic('coin');
      playSound('tea', propsRef.current.muted);
    };

    const toggleFrontView = () => {
      if (state.phase !== 'road' && state.phase !== 'sochqi') return;
      state.frontView = !state.frontView;
      if (state.frontView) {
        // Swing camera right in front of character's face!
        state.camYaw = state.playerYaw;
        state.camDist = 3.1;
      } else {
        // Swing back behind character's back
        state.camYaw = state.playerYaw + Math.PI;
        state.camDist = state.phase === 'road' ? 5.2 : 6.4;
      }
    };

    const restartAll = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.dashCdTimer = 0;
      state.stamina = 100;
      state.maxStamina = 100;
      state.level = 1;
      state.roadCoins = 0;
      state.teaVisited = false;
      state.teaBoostSec = 0;
      state.nearChoyxona = false;
      state.islomNotified = false;
      state.frontView = false;
      state.camDist = 5.2;
      state.splashFx = 0;
      state.lastDashFx = 0;
      state.lastSplashFx = 0;
      state.ariqSplashCool = 0;
      setDashFx(0);
      setSplashFx(0);
      propsRef.current.onDashCooldownChange(0);
      propsRef.current.onNearChoyxonaChange(false);
      activeBadges.length = 0;
      setBadges([]);

      state.phase = 'road';
      setPhaseLocal('road');
      propsRef.current.onPhaseChange('road');
      setRoadHint('Chorrahadan chapga burilib Oqmasjidga yuring · Yo‘lda tanga va Choyxona bor!');
      roadGroup.visible = true;
      courtyardGroup.visible = false;
      goldenArrow.visible = true;
      hero.piyolaGroup.visible = false;

      rivals.forEach((rv) => {
        rv.rig.root.visible = false;
      });
      sochqiPool.forEach((d) => {
        d.active = false;
        d.mesh.visible = false;
        d.ring.visible = false;
      });
      roadCoins.forEach((rc) => {
        rc.collected = false;
        rc.mesh.visible = true;
      });

      state.px = 0;
      state.pz = 10;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.camPos.set(0, 2.7, 15.2);
      state.camLook.set(0, 1.35, 8.0);
      pushStatsNow();
      if (initialTargetRef.current === 'sochqi') {
        enterSochqiStage();
      }
    };
    restartRef.current = restartAll;
    if (initialTargetRef.current === 'sochqi') {
      enterSochqiStage();
    }

    // Controls
    const clearDirections = () => {
      state.dpad.up = false;
      state.dpad.down = false;
      state.dpad.left = false;
      state.dpad.right = false;
    };

    const doJump = () => {
      if (state.phase !== 'road' && state.phase !== 'sochqi') return;
      if (state.py <= 0.06) {
        state.vy = 9.0;
        state.py = 0.08;
        triggerHaptic('jump');
        playSound('jump', propsRef.current.muted);
      }
    };

    const doDash = () => {
      if ((state.phase !== 'road' && state.phase !== 'sochqi') || state.dashCooldown > 0) return;
      if (state.stamina < 18) {
        propsRef.current.onToast('Quvvat kam! Choyxonada ko‘k choy iching yoki biroz nafas rostlang.');
        return;
      }
      state.stamina = Math.max(0, state.stamina - 22);
      state.dashTimer = 0.8;
      state.dashCooldown = 3;
      state.dashCdTimer = 1.0;
      propsRef.current.onDashCooldownChange(3);
      triggerHaptic('dash');
      playSound('dash', propsRef.current.muted);
      pushStatsNow();
      for (let i = 0; i < 8; i++) {
        spawnParticle(state.px, 0.9, state.pz, i % 2 === 0 ? 0xfbbf24 : 0x38bdf8);
      }
    };

    const adminComplete = () => {
      if (state.phase === 'finished') return;
      roadGroup.visible = false;
      courtyardGroup.visible = true;
      goldenArrow.visible = false;
      hero.piyolaGroup.visible = false;
      state.timeLeft = 0;
      state.lastTimeSec = 0;
      const topRival = Math.max(rivals[0].score, rivals[1].score, rivals[2].score);
      if (state.playerScore <= topRival) {
        state.playerScore = topRival + 50;
      }
      state.phase = 'finished';
      setPhaseLocal('finished');
      propsRef.current.onPhaseChange('finished');
      propsRef.current.onTimeLeftChange(0);
      propsRef.current.onScoreboardChange({
        playerScore: state.playerScore,
        rivalScores: [rivals[0].score, rivals[1].score, rivals[2].score],
        counts: { ...state.counts },
      });
      propsRef.current.onCoinsDelta(100);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('⚡ Admin: 2-bosqich (Oqmasjid) yakunlandi (+100 🪙)!');
    };

    controlsRef.current = {
      jump: doJump,
      dash: doDash,
      toggleHide: startTeaBreak,
      drinkTea: startTeaBreak,
      toggleFrontView,
      jumpToSochqi: enterSochqiStage,
      adminComplete,
      setDirection: (dir: DirectionKey, active: boolean) => {
        state.dpad[dir] = active;
      },
      clearDirections,
      rotateCamera: (dyaw: number) => {
        state.camYaw += dyaw;
        state.camDragCooldown = 2.0;
        state.frontView = false;
      },
    };

    const keys: Record<string, boolean> = {};
    let dragging = false;
    let lastPointerX = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (e.code === 'Space') doJump();
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doDash();
      else if (k === 'f') startTeaBreak();
      else if (k === 'c') toggleFrontView();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPointerX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      state.camYaw -= dx * 0.0075;
      state.camDragCooldown = 2.0;
      state.frontView = false;
    };
    const onPointerUp = () => {
      dragging = false;
      clearDirections();
    };
    const onWheel = (e: WheelEvent) => {
      if (state.phase === 'road' || state.phase === 'sochqi') {
        e.preventDefault();
        state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.003, 2.3, 7.6);
      }
    };
    const onBlur = () => {
      dragging = false;
      clearDirections();
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onBlur);

    const onResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // =========================================================================
    // RENDER & SIMULATION LOOP
    // =========================================================================
    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;
    let badgeTick = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      const {
        muted: isMuted,
        speedBoosted: hasTurbo,
        onPhaseChange: notifyPhase,
        onTimeLeftChange: notifyTimeLeft,
        onCoinsDelta: addCoins,
        onScoreboardChange: notifyBoard,
        onNearChoyxonaChange: notifyNearChoy,
        onDashCooldownChange: notifyDashCd,
        onToast: toast,
      } = propsRef.current;

      textures.water.offset.x = (elapsed * 0.42) % 1;
      animatedWater.update(elapsed);
      sunbeams.update(elapsed, state.px, state.pz);
      if (state.splashFx > 0) state.splashFx = Math.max(0, state.splashFx - dt * 1.15);
      if (state.ariqSplashCool > 0) state.ariqSplashCool = Math.max(0, state.ariqSplashCool - dt);

      if (state.flashVal > 0) {
        state.flashVal = Math.max(0, state.flashVal - dt * 1.4);
        setFlashAlpha(state.flashVal);
      }

      if (state.teaBoostSec > 0) {
        state.teaBoostSec = Math.max(0, state.teaBoostSec - dt);
      }

      if (state.dashCooldown > 0) {
        state.dashCdTimer -= dt;
        if (state.dashCdTimer <= 0) {
          state.dashCdTimer += 1.0;
          state.dashCooldown = Math.max(0, state.dashCooldown - 1);
          notifyDashCd(state.dashCooldown);
        }
      }
      if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);

      // Animate Choyxona rising samovar steam
      choyxona.steamPuffs.forEach((sm, idx) => {
        const cyc = (elapsed * 0.65 + idx * 0.25) % 1;
        sm.position.y = 1.7 + cyc * 1.1;
        sm.scale.setScalar(0.8 + cyc * 0.9);
        (sm.material as THREE.MeshBasicMaterial).opacity = (1 - cyc) * 0.45;
      });
      choyRing.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.08);

      if (state.camDragCooldown > 0) {
        state.camDragCooldown = Math.max(0, state.camDragCooldown - dt);
      }

      if (state.phase === 'road') {
        if (keys['q']) {
          state.camYaw += 2.1 * dt;
          state.camDragCooldown = 2.0;
          state.frontView = false;
        }
        if (keys['e']) {
          state.camYaw -= 2.1 * dt;
          state.camDragCooldown = 2.0;
          state.frontView = false;
        }

        const moveFwd =
          (keys['w'] || keys['arrowup'] || state.dpad.up ? 1 : 0) -
          (keys['s'] || keys['arrowdown'] || state.dpad.down ? 1 : 0);
        const moveStrafe =
          (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
          (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);

        const sinY = Math.sin(state.camYaw);
        const cosY = Math.cos(state.camYaw);
        let dirX = -sinY * moveFwd + cosY * moveStrafe;
        let dirZ = -cosY * moveFwd - sinY * moveStrafe;
        const dirLen = Math.hypot(dirX, dirZ);
        if (dirLen > 0.01) {
          dirX /= dirLen;
          dirZ /= dirLen;
        } else {
          dirX = 0;
          dirZ = 0;
        }

        const levelSpeedBonus = (state.level - 1) * 0.4;
        const teaBonusMult = state.teaBoostSec > 0 ? 1.28 : 1.0;
        const baseSpeed = ((hasTurbo ? 7.3 : 6.4) + levelSpeedBonus) * teaBonusMult;
        const dashMult = state.dashTimer > 0 ? 1.65 : 1.0;

        state.vx = THREE.MathUtils.damp(state.vx, dirX * baseSpeed * dashMult, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * baseSpeed * dashMult, 12, dt);

        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.2) {
          state.stamina = Math.max(0, state.stamina - (state.dashTimer > 0 ? 12 : 2.5) * dt);
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 11 * dt));

          let nx = state.px + state.vx * dt;
          let nz = state.pz + state.vz * dt;

          // Keep hero inside the L-shaped road corridor (Northbound -> Crossroads -> Westbound)
          if (nz > -40.2) {
            nx = Math.max(-5.2, Math.min(5.2, nx));
            nz = Math.min(13.5, nz);
          } else {
            nx = Math.max(-76, Math.min(5.2, nx));
            nz = Math.max(-51.6, Math.min(-40.2, nz));
          }
          // Soft collision against Choyxona tapchan deck
          if (nx > CHOYXONA_POS.x - 2.9 && Math.abs(nz - CHOYXONA_POS.z) < 2.9) {
            nx = CHOYXONA_POS.x - 2.9;
          }

          state.px = nx;
          state.pz = nz;
          state.runPhase += speed * 1.9 * dt;
          if (state.py <= 0.06) {
            state.stepDist += speed * dt;
            if (state.stepDist > 1.9) {
              state.stepDist = 0;
              playSound('step', isMuted);
            }
          }
        } else {
          state.stamina = Math.min(state.maxStamina, state.stamina + 20 * dt);
          state.runPhase = 0;
        }

        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 24 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
          }
        }

        hero.root.position.set(state.px, state.py, state.pz);
        hero.root.rotation.y = state.playerYaw;
        const swing = speed > 0.35 ? Math.sin(state.runPhase) * 0.72 : 0;
        hero.leftLegPivot.rotation.x = swing;
        hero.rightLegPivot.rotation.x = -swing;
        hero.leftArmPivot.rotation.x = -swing * 0.85;
        hero.rightArmPivot.rotation.x = swing * 0.85;
        hero.bodyPivot.position.y =
          0.88 + (speed > 0.35 ? Math.abs(Math.sin(state.runPhase)) * 0.05 : Math.sin(elapsed * 2.5) * 0.012);
        animateHeroJoints(
          hero,
          state.py > 0.12 ? 'jump' : speed > 0.35 ? (state.dashTimer > 0 ? 'run' : 'walk') : 'idle',
          state.runPhase
        );
        hero.contactShadow.position.y = -state.py + 0.025;

        if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.2) {
          const followRate = moveFwd !== 0 ? 2.8 : 1.15;
          state.camYaw = lerpAngle(
            state.camYaw,
            state.playerYaw + Math.PI,
            Math.min(1, followRate * dt)
          );
        }

        // Roadside Ariq splash droplets when running/dashing across z = -31
        if (
          Math.abs(state.pz + 31) < 1.35 &&
          (Math.abs(state.px) > 4.5 || state.dashTimer > 0) &&
          state.ariqSplashCool <= 0
        ) {
          state.ariqSplashCool = 0.85;
          state.splashFx = 0.9;
          triggerHaptic('splash');
          const sp = computeStereoSpatial(
            state.camPos.x,
            state.camPos.z,
            state.camLook.x,
            state.camLook.z,
            state.px,
            -31
          );
          playSound('splash', isMuted, sp.pan, sp.distance);
        }

        // Collect 3D gold coins along the road & level up stamina/stats!
        for (const rc of roadCoins) {
          if (rc.collected) continue;
          rc.mesh.rotation.y = elapsed * 2.8 + rc.phase;
          rc.mesh.position.y = 0.9 + Math.sin(elapsed * 3.5 + rc.phase) * 0.12;
          if (Math.hypot(state.px - rc.x, state.pz - rc.z) < 1.25) {
            rc.collected = true;
            rc.mesh.visible = false;
            state.roadCoins++;
            addCoins(10);
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              rc.x,
              rc.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            spawnParticle(rc.x, 1.0, rc.z, 0xfbbf24);
            pushBadge(rc.x, 1.8, rc.z, '+10 🪙', '#FBBF24');

            const newLevel = 1 + Math.floor(state.roadCoins / 5);
            if (newLevel > state.level) {
              state.level = newLevel;
              state.maxStamina = 100 + (newLevel - 1) * 20;
              state.stamina = state.maxStamina;
              triggerHaptic('win');
              playSound('levelup', isMuted);
              pushBadge(state.px, 2.3, state.pz, `⭐ DARAJA ${newLevel}!`, '#34D399');
              toast(`⭐ Daraja ${newLevel}! Tezlik va quvvat (Stamina: ${state.maxStamina}) oshdi!`);
            }
            pushStatsNow();
          }
        }

        // Check proximity to Choyxona tapchan
        const distChoy = Math.hypot(state.px - (CHOYXONA_POS.x - 3.3), state.pz - CHOYXONA_POS.z);
        const nearChoy = distChoy < 3.4;
        if (nearChoy !== state.nearChoyxona) {
          state.nearChoyxona = nearChoy;
          notifyNearChoy(nearChoy);
        }

        // Update helpful hint & golden guidance arrow
        let guideX = 0;
        let guideZ = -46;
        if (state.pz > -39) {
          guideX = 0;
          guideZ = -46;
          if (nearChoy) {
            setRoadHint('🍵 Choyxona yonidasiz! Quvvat tiklash uchun «Choy ichish (F)» ni bosing');
          } else if (state.pz > -16) {
            setRoadHint('Yo‘l bo‘ylab oldinga yuring · O‘ng tomonda Choyxona bor');
          } else {
            setRoadHint('Chorraha yaqinlashmoqda — CHAPGA buriling!');
          }
        } else {
          guideX = -73;
          guideZ = -46;
          if (state.px > -42) {
            setRoadHint('«ISLOM QISHLOG‘I» belgisi yonidan Oqmasjid darvozasiga yuring');
            if (state.px < -24 && !state.islomNotified) {
              state.islomNotified = true;
              pushBadge(-28, 3.8, -40, 'ISLOM QISHLOG‘I', '#38BDF8');
            }
          } else {
            setRoadHint('Oldinda «OQMASJID QISHLOG‘IGA XUSH KELIBSIZ!» darvozasi!');
          }
        }

        goldenArrow.visible = true;
        goldenArrow.position.set(
          state.px,
          state.py + 2.55 + Math.sin(elapsed * 4.5) * 0.14,
          state.pz
        );
        goldenArrow.rotation.y = Math.atan2(guideX - state.px, guideZ - state.pz);

        // GTA-style 3rd-person orbit camera (lets user orbit 360° or view face cleanly)
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const shoulder = state.frontView ? 0 : 0.48;
        const targetCamH = state.frontView ? 1.65 : 2.55;
        _vCamTarget.set(
          state.px + sinCam * state.camDist + cosCam * shoulder,
          state.py + targetCamH,
          state.pz + cosCam * state.camDist - sinCam * shoulder
        );
        _vLookTarget.set(
          state.px - sinCam * (state.frontView ? 0 : 1.4),
          state.py + (state.frontView ? 1.38 : 1.32),
          state.pz - cosCam * (state.frontView ? 0 : 1.4)
        );
        camera.fov = THREE.MathUtils.damp(
          camera.fov,
          state.dashTimer > 0 ? 66 : state.frontView ? 48 : 58,
          8,
          dt
        );
        camera.updateProjectionMatrix();
        state.camPos.x = THREE.MathUtils.damp(state.camPos.x, _vCamTarget.x, 10, dt);
        state.camPos.y = THREE.MathUtils.damp(state.camPos.y, _vCamTarget.y, 10, dt);
        state.camPos.z = THREE.MathUtils.damp(state.camPos.z, _vCamTarget.z, 10, dt);
        state.camLook.x = THREE.MathUtils.damp(state.camLook.x, _vLookTarget.x, 12, dt);
        state.camLook.y = THREE.MathUtils.damp(state.camLook.y, _vLookTarget.y, 12, dt);
        state.camLook.z = THREE.MathUtils.damp(state.camLook.z, _vLookTarget.z, 12, dt);
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        sunLight.position.set(state.px + 14, 24, state.pz + 16);
        sunLight.target.position.set(state.px, 0, state.pz);
        sunLight.target.updateMatrixWorld();

        state.statsPushTimer += dt;
        if (state.statsPushTimer >= 0.15) {
          state.statsPushTimer = 0;
          pushStatsNow();
        }

        // Player manually reaches/passes under Oqmasjid Welcome Arch -> Enter Wedding Courtyard!
        if (state.px <= -71.5 && Math.abs(state.pz + 46) < 6.5) {
          enterSochqiStage();
        }
      } else if (state.phase === 'tea_break') {
        // Close-up Choyxona Tea Break Cutscene: Hero drinks green tea from cotton-flower piyola!
        state.teaT += dt;
        goldenArrow.visible = false;
        hero.root.position.set(state.px, 0, state.pz);
        hero.root.rotation.y = state.playerYaw;
        hero.bodyPivot.position.y = 0.88 + Math.sin(elapsed * 2.5) * 0.01;

        // Smoothly raise right arm holding cotton-flower piyola up to mouth & sip twice
        const lift = Math.min(1, state.teaT / 0.65);
        const sip = state.teaT > 0.7 && state.teaT < 2.8 ? Math.sin((state.teaT - 0.7) * Math.PI * 2) * 0.16 : 0;
        const lower = state.teaT > 2.8 ? Math.min(1, (state.teaT - 2.8) / 0.6) : 0;
        const armAmt = lift * (1 - lower);
        hero.rightArmPivot.rotation.x = -armAmt * (1.85 + sip);
        hero.rightArmPivot.rotation.z = armAmt * 0.42;
        hero.leftArmPivot.rotation.x = 0.12;
        hero.headPivot.rotation.x = -armAmt * (0.14 + sip * 0.4);

        if (Math.random() < 0.18 && state.teaT < 2.8) {
          spawnParticle(state.px - 0.35, 1.48, state.pz + 0.1, 0xf8fafc, false);
        }

        // Zoom camera directly onto hero's face + uploaded selfie + cotton-flower piyola!
        _vCamTarget.set(state.px - 1.75, 1.56, state.pz + 0.38);
        _vLookTarget.set(state.px - 0.05, 1.45, state.pz);
        camera.fov = THREE.MathUtils.damp(camera.fov, 42, 7, dt);
        camera.updateProjectionMatrix();
        state.camPos.x = THREE.MathUtils.damp(state.camPos.x, _vCamTarget.x, 6, dt);
        state.camPos.y = THREE.MathUtils.damp(state.camPos.y, _vCamTarget.y, 6, dt);
        state.camPos.z = THREE.MathUtils.damp(state.camPos.z, _vCamTarget.z, 6, dt);
        state.camLook.x = THREE.MathUtils.damp(state.camLook.x, _vLookTarget.x, 7, dt);
        state.camLook.y = THREE.MathUtils.damp(state.camLook.y, _vLookTarget.y, 7, dt);
        state.camLook.z = THREE.MathUtils.damp(state.camLook.z, _vLookTarget.z, 7, dt);
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        if (state.teaT >= 3.4) {
          hero.piyolaGroup.visible = false;
          hero.rightArmPivot.rotation.set(0, 0, 0);
          hero.leftArmPivot.rotation.set(0, 0, 0);
          hero.headPivot.rotation.set(0, 0, 0);
          state.stamina = state.maxStamina;
          state.teaBoostSec = 18;
          if (!state.teaVisited) {
            state.teaVisited = true;
            addCoins(20);
            pushBadge(state.px, 2.0, state.pz, '+20 🪙 CHOY QUAVVATI!', '#34D399');
          } else {
            pushBadge(state.px, 2.0, state.pz, 'QUVVAT 100%!', '#34D399');
          }
          pushStatsNow();
          state.phase = 'road';
          setPhaseLocal('road');
          notifyPhase('road');
          toast('🍵 Piyolada ko‘k choy ichildi! Quvvat 100% tiklandi va 18s tezlik bonusi berildi!');
        }
      } else if (state.phase === 'sochqi') {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        const secNow = Math.ceil(state.timeLeft);
        if (secNow !== state.lastTimeSec) {
          state.lastTimeSec = secNow;
          notifyTimeLeft(secNow);
        }

        if (keys['q']) {
          state.camYaw += 2.1 * dt;
          state.camDragCooldown = 2.0;
          state.frontView = false;
        }
        if (keys['e']) {
          state.camYaw -= 2.1 * dt;
          state.camDragCooldown = 2.0;
          state.frontView = false;
        }

        // Animate Kelin & Kuyov in central Ayvoncha + 14 Clapping Villagers!
        pavilion.kuyovLeftArm.rotation.x = -0.7 - Math.sin(elapsed * 4.5) * 0.35;
        pavilion.kuyovRightArm.rotation.x = -0.7 + Math.sin(elapsed * 4.5) * 0.35;
        pavilion.kelinLeftArm.rotation.x = -0.6 - Math.cos(elapsed * 4.2) * 0.3;
        pavilion.kelinRightArm.rotation.x = -0.6 + Math.cos(elapsed * 4.2) * 0.3;

        for (const v of villagers) {
          const t = elapsed * 10 + v.phase;
          v.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4.2 + v.phase)) * 0.08;
          // Joyful clapping motion
          v.leftArmPivot.rotation.x = -1.05;
          v.rightArmPivot.rotation.x = -1.05;
          v.leftArmPivot.rotation.y = 0.35 + Math.sin(t) * 0.32;
          v.rightArmPivot.rotation.y = -0.35 - Math.sin(t) * 0.32;
        }

        const moveFwd =
          (keys['w'] || keys['arrowup'] || state.dpad.up ? 1 : 0) -
          (keys['s'] || keys['arrowdown'] || state.dpad.down ? 1 : 0);
        const moveStrafe =
          (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
          (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);

        const sinY = Math.sin(state.camYaw);
        const cosY = Math.cos(state.camYaw);
        let dirX = -sinY * moveFwd + cosY * moveStrafe;
        let dirZ = -cosY * moveFwd - sinY * moveStrafe;
        const dirLen = Math.hypot(dirX, dirZ);
        if (dirLen > 0.01) {
          dirX /= dirLen;
          dirZ /= dirLen;
        } else {
          dirX = 0;
          dirZ = 0;
        }

        const levelSpeedBonus = (state.level - 1) * 0.35;
        const teaBonusMult = state.teaBoostSec > 0 ? 1.2 : 1.0;
        const baseSpeed = ((hasTurbo ? 7.6 : 6.7) + levelSpeedBonus) * teaBonusMult;
        const mult = state.dashTimer > 0 ? 1.8 : 1.0;
        state.vx = THREE.MathUtils.damp(state.vx, dirX * baseSpeed * mult, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * baseSpeed * mult, 12, dt);

        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.25) {
          state.stamina = Math.max(0, state.stamina - (state.dashTimer > 0 ? 10 : 1.5) * dt);
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 12 * dt));
          const [cx, cz] = clampAroundPavilion(
            state.px + state.vx * dt,
            state.pz + state.vz * dt,
            state.px,
            state.pz,
            15.2
          );
          state.px = cx;
          state.pz = cz;
          state.runPhase += speed * 1.95 * dt;
          if (state.py <= 0.06) {
            state.stepDist += speed * dt;
            if (state.stepDist > 1.8) {
              state.stepDist = 0;
              playSound('step', isMuted);
            }
          }
        } else {
          state.stamina = Math.min(state.maxStamina, state.stamina + 22 * dt);
          state.runPhase = 0;
        }

        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 24 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
          }
        }

        hero.root.position.set(state.px, state.py, state.pz);
        hero.root.rotation.y = state.playerYaw;
        const swing = speed > 0.35 ? Math.sin(state.runPhase) * 0.72 : 0;
        hero.leftLegPivot.rotation.x = swing;
        hero.rightLegPivot.rotation.x = -swing;
        hero.leftArmPivot.rotation.x = -swing * 0.85;
        hero.rightArmPivot.rotation.x = swing * 0.85;
        hero.bodyPivot.position.y =
          0.88 + (speed > 0.35 ? Math.abs(Math.sin(state.runPhase)) * 0.05 : Math.sin(elapsed * 2.5) * 0.012);
        animateHeroJoints(
          hero,
          state.py > 0.12 ? 'jump' : speed > 0.35 ? (state.dashTimer > 0 ? 'run' : 'walk') : 'idle',
          state.runPhase
        );
        hero.contactShadow.position.y = -state.py + 0.025;

        if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.25) {
          const followRate = moveFwd !== 0 ? 2.4 : 0.95;
          state.camYaw = lerpAngle(
            state.camYaw,
            state.playerYaw + Math.PI,
            Math.min(1, followRate * dt)
          );
        }

        state.dropTimer -= dt;
        if (state.dropTimer <= 0) {
          state.dropTimer = 0.68;
          spawnSochqiWave(2);
        }

        let boardDirty = false;
        for (const drop of sochqiPool) {
          if (!drop.active) continue;
          drop.age += dt;
          if (!drop.landed) {
            drop.y += drop.vy * dt;
            drop.mesh.rotation.y += drop.rotSpeed * dt;
            if (drop.kind === 'banknote') {
              drop.mesh.position.x = drop.x + Math.sin(elapsed * 4 + drop.age * 3) * 0.35;
              drop.mesh.rotation.z = Math.sin(elapsed * 5 + drop.age) * 0.25;
            }
            if (drop.y <= 0.42) {
              drop.y = 0.42;
              drop.landed = true;
              drop.mesh.rotation.z = 0;
            }
            drop.mesh.position.y = drop.y;
          } else {
            drop.mesh.rotation.y += drop.rotSpeed * 0.7 * dt;
            drop.mesh.position.y = 0.42 + Math.sin(elapsed * 4 + drop.x) * 0.08;
            if (drop.age > 8.5) {
              drop.active = false;
              drop.mesh.visible = false;
              drop.ring.visible = false;
              continue;
            }
          }

          const distP = Math.hypot(state.px - drop.x, state.pz - drop.z);
          if (distP < 1.35 && Math.abs(state.py + 0.85 - drop.y) < 1.45) {
            drop.active = false;
            drop.mesh.visible = false;
            drop.ring.visible = false;
            state.playerScore += drop.value;
            if (drop.kind === 'coin') state.counts.coins++;
            else if (drop.kind === 'candy') state.counts.candies++;
            else if (drop.kind === 'walnut') state.counts.walnuts++;
            else state.counts.banknotes++;

            addCoins(drop.value);
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              drop.x,
              drop.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            spawnParticle(drop.x, drop.y + 0.3, drop.z, 0xfbbf24);
            pushBadge(
              drop.x,
              drop.y + 1.2,
              drop.z,
              `+${drop.value}`,
              drop.kind === 'banknote' ? '#34D399' : '#FBBF24'
            );
            boardDirty = true;
          }
        }

        // 3 Competing Rival Kids AI (navigating around central Kelin-Kuyov pavilion)
        for (const rv of rivals) {
          let bestDrop: SochqiDrop | null = null;
          let bestScore = -Infinity;
          for (const drop of sochqiPool) {
            if (!drop.active || drop.y > 4.2) continue;
            const d = Math.hypot(rv.x - drop.x, rv.z - drop.z);
            const utility = drop.value * 1.2 - d * 1.4;
            if (utility > bestScore) {
              bestScore = utility;
              bestDrop = drop;
            }
          }

          if (bestDrop) {
            let dx = bestDrop.x - rv.x;
            let dz = bestDrop.z - rv.z;
            const d = Math.hypot(dx, dz);
            if (d > 0.25) {
              // Steer around central pavilion if straight segment touches it
              let stepX = (dx / d) * rv.speed * dt;
              let stepZ = (dz / d) * rv.speed * dt;
              if (
                Math.abs(rv.x + stepX) < PAVILION_HALF_X + 0.25 &&
                Math.abs(rv.z + stepZ) < PAVILION_HALF_Z + 0.25
              ) {
                const tangentX = -dz / d;
                const tangentZ = dx / d;
                stepX = tangentX * rv.speed * dt;
                stepZ = tangentZ * rv.speed * dt;
                dx = tangentX;
                dz = tangentZ;
              }
              const [rx, rz] = clampAroundPavilion(rv.x + stepX, rv.z + stepZ, rv.x, rv.z, 15.0);
              rv.x = rx;
              rv.z = rz;
              rv.yaw = lerpAngle(rv.yaw, Math.atan2(dx, dz), Math.min(1, 10 * dt));
              rv.runPhase += rv.speed * 1.9 * dt;
            }
            if (d < 1.08 && bestDrop.y < 1.35) {
              bestDrop.active = false;
              bestDrop.mesh.visible = false;
              bestDrop.ring.visible = false;
              rv.score += bestDrop.value;
              spawnParticle(bestDrop.x, bestDrop.y + 0.2, bestDrop.z, 0xf97316);
              pushBadge(rv.x, 1.9, rv.z, `${rv.name}: +${bestDrop.value}`, '#FB923C');
              boardDirty = true;
            }
          } else {
            rv.runPhase = 0;
          }

          rv.rig.root.position.set(rv.x, 0, rv.z);
          rv.rig.root.rotation.y = rv.yaw;
          const rSwing = rv.runPhase > 0 ? Math.sin(rv.runPhase) * 0.65 : 0;
          rv.rig.leftLegPivot.rotation.x = rSwing;
          rv.rig.rightLegPivot.rotation.x = -rSwing;
          rv.rig.leftArmPivot.rotation.x = -rSwing * 0.85;
          rv.rig.rightArmPivot.rotation.x = rSwing * 0.85;
        }

        if (boardDirty) {
          notifyBoard({
            playerScore: state.playerScore,
            rivalScores: [rivals[0].score, rivals[1].score, rivals[2].score],
            counts: { ...state.counts },
          });
        }

        state.statsPushTimer += dt;
        if (state.statsPushTimer >= 0.2) {
          state.statsPushTimer = 0;
          pushStatsNow();
        }

        // GTA-style Orbit Camera in Courtyard
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const shoulder = state.frontView ? 0 : 0.65;
        const camH = state.frontView ? 1.75 : 3.25;
        _vCamTarget.set(
          Math.max(-15.5, Math.min(15.5, state.px + sinCam * state.camDist + cosCam * shoulder)),
          state.py + camH,
          Math.max(-15.5, Math.min(15.5, state.pz + cosCam * state.camDist - sinCam * shoulder))
        );
        _vLookTarget.set(
          state.px - sinCam * (state.frontView ? 0 : 2.0),
          state.py + (state.frontView ? 1.38 : 1.3),
          state.pz - cosCam * (state.frontView ? 0 : 2.0)
        );
        camera.fov = THREE.MathUtils.damp(
          camera.fov,
          state.dashTimer > 0 ? 66 : state.frontView ? 48 : 58,
          8,
          dt
        );
        camera.updateProjectionMatrix();
        state.camPos.x = THREE.MathUtils.damp(state.camPos.x, _vCamTarget.x, 9, dt);
        state.camPos.y = THREE.MathUtils.damp(state.camPos.y, _vCamTarget.y, 9, dt);
        state.camPos.z = THREE.MathUtils.damp(state.camPos.z, _vCamTarget.z, 9, dt);
        state.camLook.x = THREE.MathUtils.damp(state.camLook.x, _vLookTarget.x, 11, dt);
        state.camLook.y = THREE.MathUtils.damp(state.camLook.y, _vLookTarget.y, 11, dt);
        state.camLook.z = THREE.MathUtils.damp(state.camLook.z, _vLookTarget.z, 11, dt);
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        sunLight.position.set(14, 26, 14);
        sunLight.target.position.set(0, 0, 0);
        sunLight.target.updateMatrixWorld();

        if (state.timeLeft <= 0) {
          state.phase = 'finished';
          setPhaseLocal('finished');
          notifyPhase('finished');
          triggerHaptic('win');
          playSound('win', isMuted);
          const maxRival = Math.max(rivals[0].score, rivals[1].score, rivals[2].score);
          if (state.playerScore >= maxRival) {
            addCoins(100);
            toast('G‘ALABA! To‘y sochqi bellashuvida 1-o‘rin (+100 🪙 bonus)!');
          } else {
            toast('To‘y sochqi bellashuvi yakunlandi!');
          }
        }
      }

      // Update Particles & Floating Badges
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        if (p.maxLife < 0.7) p.vy -= 7.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - p.life / p.maxLife;
      }

      badgeTick += dt;
      for (let i = activeBadges.length - 1; i >= 0; i--) {
        activeBadges[i].life -= dt;
        activeBadges[i].worldY += 1.4 * dt;
        if (activeBadges[i].life <= 0) activeBadges.splice(i, 1);
      }
      if (badgeTick > 0.05) {
        badgeTick = 0;
        if (activeBadges.length > 0) {
          const vw = container.clientWidth;
          const vh = container.clientHeight;
          const projected: FloatingBadge[] = [];
          for (const b of activeBadges) {
            _vProj.set(b.worldX, b.worldY, b.worldZ).project(camera);
            if (_vProj.z > 0 && _vProj.z < 1) {
              projected.push({
                id: b.id,
                x: (_vProj.x * 0.5 + 0.5) * vw,
                y: (-_vProj.y * 0.5 + 0.5) * vh,
                text: b.text,
                color: b.color,
              });
            }
          }
          setBadges(projected);
        } else {
          setBadges((prev) => (prev.length > 0 ? [] : prev));
        }
      }

      // 8D Spatial Audio Bed + 7D Sensory Overlay + Cinematic Post-Processing Render
      const dashAmt = state.dashTimer > 0 ? Math.min(1, state.dashTimer / 0.8) : 0;
      if (
        Math.abs(dashAmt - state.lastDashFx) > 0.05 ||
        (dashAmt === 0 && state.lastDashFx !== 0)
      ) {
        state.lastDashFx = dashAmt;
        setDashFx(dashAmt);
      }
      if (
        Math.abs(state.splashFx - state.lastSplashFx) > 0.05 ||
        (state.splashFx === 0 && state.lastSplashFx !== 0)
      ) {
        state.lastSplashFx = state.splashFx;
        setSplashFx(state.splashFx);
      }

      const heroSpeed = Math.hypot(state.vx, state.vz);
      const windGain = state.dashTimer > 0 ? 0.13 : heroSpeed > 6.2 ? 0.045 : 0;

      if (state.phase === 'road' || state.phase === 'tea_break') {
        const waterSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          state.px + 6,
          -31
        );
        const waterDist = Math.abs(state.pz + 31);
        const waterGain = Math.max(0, 0.11 * (1 - waterDist / 26));
        const musicSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          -72,
          -46
        );
        const musicGain = Math.max(0.008, 0.036 / (1 + musicSp.distance * 0.03));
        ambient8D.update({
          muted: isMuted,
          waterPan: waterSp.pan,
          waterGain,
          windGain,
          windPan: 0,
          musicPan: musicSp.pan,
          musicGain,
        });
      } else {
        // Courtyard fountain splash droplets if dashing near marble basin (0, 13.6)
        if (Math.hypot(state.px, state.pz - 13.6) < 2.8 && state.ariqSplashCool <= 0) {
          state.ariqSplashCool = 1.0;
          state.splashFx = 0.78;
          triggerHaptic('splash');
          playSound('splash', isMuted, 0, 1.5);
        }
        const waterSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          0,
          13.6
        );
        const waterGain = Math.max(0.015, 0.095 / (1 + waterSp.distance * 0.12));
        const musicSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          0,
          0
        );
        ambient8D.update({
          muted: isMuted,
          waterPan: waterSp.pan,
          waterGain,
          windGain,
          windPan: 0,
          musicPan: musicSp.pan,
          musicGain: state.phase === 'sochqi' ? 0.038 : 0.02,
        });
      }

      composer.setEffects(dashAmt, 0);
      composer.render();
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      controlsRef.current = null;
      appearanceSyncRef.current = null;
      restartRef.current = null;

      ambient8D.dispose();
      sunbeams.dispose();
      composer.dispose();

      if (loadedAvatarTex) loadedAvatarTex.dispose();
      extraTextures.forEach((t) => t.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      envRT.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else if (mesh.material) mesh.material.dispose();
        }
      });

      renderer.dispose();
      if (canvasEl.parentNode === container) container.removeChild(canvasEl);
    };
  }, [controlsRef]);

  return (
    <div className="relative w-full h-full min-h-[360px] overflow-hidden bg-amber-950/40 select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <SensoryOverlay7D dashIntensity={dashFx} splashIntensity={splashFx} />

      {/* Road Hint Banner (Non-blocking top badge) */}
      {phaseLocal === 'road' && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          className="pointer-events-none absolute top-3 inset-x-0 mx-auto w-fit max-w-[92%] z-10 rounded-xl border border-amber-400/60 px-4 py-1.5 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-amber-300">{roadHint}</div>
        </div>
      )}

      {phaseLocal === 'tea_break' && (
        <div
          style={{ backgroundColor: 'rgba(6, 78, 59, 0.92)' }}
          className="pointer-events-none absolute bottom-4 inset-x-0 mx-auto w-fit max-w-[90%] z-10 rounded-xl border border-emerald-400/70 px-5 py-2 text-center shadow-xl"
        >
          <div className="text-xs md:text-sm font-extrabold text-emerald-100">
            🍵 Paxta gulli piyolada ko‘k choy ichilmoqda... Quvvat tiklanmoqda!
          </div>
        </div>
      )}

      {badges.map((b) => (
        <div
          key={b.id}
          style={{
            left: `${b.x}px`,
            top: `${b.y}px`,
            transform: 'translate(-50%, -100%)',
            color: b.color,
            backgroundColor: 'rgba(15, 23, 42, 0.86)',
          }}
          className="pointer-events-none absolute z-10 px-2 py-0.5 rounded-lg border border-white/15 text-xs font-black shadow-md"
        >
          {b.text}
        </div>
      ))}

      {phaseLocal === 'sochqi' && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
          className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-amber-400/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
        >
          🪙 +15 · 🍬 +10 · 🌰 +5 · 💵 +25
        </div>
      )}

      {flashAlpha > 0.02 && (
        <div
          style={{ backgroundColor: `rgba(254, 243, 199, ${flashAlpha})` }}
          className="pointer-events-none absolute inset-0 z-20"
        />
      )}

      {contextLost && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.92)' }}
          className="absolute inset-0 z-30 flex items-center justify-center text-sm font-bold text-amber-300"
        >
          3D WebGL konteksti tiklanmoqda...
        </div>
      )}
    </div>
  );
};
