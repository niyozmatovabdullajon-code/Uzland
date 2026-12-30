import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChaserAIState, Gender, MissionPhase, Outfit } from '../game/types';
import { triggerHaptic } from '../game/haptics';
import { computeStereoSpatial, createSpatial8DAmbient, playSound } from '../game/sound';
import {
  createAnimatedWaterMaterial,
  createCinematicComposer,
  createSunbeamRig3D,
} from './cinemaFx';
import { SensoryOverlay7D } from './SensoryOverlay7D';
import { createProceduralTextures } from './textures';
import {
  CANALS_3D,
  CHEST_POS,
  Collectible3D,
  createInitialCollectibles3D,
  HIDING_SPOTS_3D,
  HidingSpot3D,
  LANDMARKS_3D,
  OBSTACLES_3D,
  OQSOQOL_POS,
  PLAYER_START,
  resolveWallCollisions,
  VILLAGE_HALF_W,
  WALL_SEGMENTS,
} from './worldLayout';
import {
  animateHeroJoints,
  ChaserRig3D,
  createBush3D,
  createCarvedGate3D,
  createChaser3D,
  createGoldenArrow3D,
  createHaystack3D,
  createHero3D,
  createMulberryTree3D,
  createOqsoqol3D,
  createStreetLamp3D,
  createTandoor3D,
  createTreasureChest3D,
  createWaterPump3D,
  createWoodenBridge3D,
} from './models';

export type DirectionKey = 'up' | 'down' | 'left' | 'right';

export interface Nursux3DControls {
  jump: () => void;
  dash: () => void;
  toggleHide: () => void;
  setDirection: (dir: DirectionKey, active: boolean) => void;
  clearDirections: () => void;
  rotateCamera: (deltaYaw: number) => void;
  adminComplete?: () => void;
}

interface Nursux3DViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
  muted: boolean;
  missionPhase: MissionPhase;
  runKey: number;
  controlsRef: React.MutableRefObject<Nursux3DControls | null>;
  onPhaseChange: (phase: MissionPhase) => void;
  onWhisperReady: (ready: boolean) => void;
  onCoinsDelta: (delta: number) => void;
  onToast: (msg: string) => void;
  onDistanceChange: (meters: number) => void;
  onEscapeTimeChange: (seconds: number) => void;
  onPasswordStolen: () => void;
  onHideStateChange: (hidden: boolean) => void;
  onNearHideChange: (spot: HidingSpot3D | null) => void;
  onDashCooldownChange: (sec: number) => void;
  onVictory: () => void;
}

interface ChaserBubbleOverlay {
  id: number;
  x: number;
  y: number;
  visible: boolean;
  aiState: ChaserAIState;
  text: string;
}

interface WhisperBubbleOverlay {
  x: number;
  y: number;
  visible: boolean;
  text: string;
}

interface Particle3D {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface ActiveChaser3D {
  id: number;
  rig: ChaserRig3D;
  x: number;
  z: number;
  facingYaw: number;
  runPhase: number;
  aiState: ChaserAIState;
  stateTimer: number;
  patrolX: number;
  patrolZ: number;
  lookDir: number;
  shoutText: string;
}

const WHISPER_FULL_TEXT =
  '«Bolam, qulog‘ingga aytaman... Parol: «OLTIN O‘RIK»! Endi tez yugur!»';

// Pre-allocated math helpers (zero per-frame GC allocations)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vLookTarget = new THREE.Vector3();
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyColor = new THREE.Color();

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export const Nursux3DView: React.FC<Nursux3DViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
  muted,
  missionPhase,
  runKey,
  controlsRef,
  onPhaseChange,
  onWhisperReady,
  onCoinsDelta,
  onToast,
  onDistanceChange,
  onEscapeTimeChange,
  onPasswordStolen,
  onHideStateChange,
  onNearHideChange,
  onDashCooldownChange,
  onVictory,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [chaserOverlays, setChaserOverlays] = useState<ChaserBubbleOverlay[]>([]);
  const [whisperOverlay, setWhisperOverlay] = useState<WhisperBubbleOverlay>({
    x: 0,
    y: 0,
    visible: false,
    text: '',
  });
  const [dashFx, setDashFx] = useState(0);
  const [splashFx, setSplashFx] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    missionPhase,
    onPhaseChange,
    onWhisperReady,
    onCoinsDelta,
    onToast,
    onDistanceChange,
    onEscapeTimeChange,
    onPasswordStolen,
    onHideStateChange,
    onNearHideChange,
    onDashCooldownChange,
    onVictory,
  });
  propsRef.current = {
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    missionPhase,
    onPhaseChange,
    onWhisperReady,
    onCoinsDelta,
    onToast,
    onDistanceChange,
    onEscapeTimeChange,
    onPasswordStolen,
    onHideStateChange,
    onNearHideChange,
    onDashCooldownChange,
    onVictory,
  };

  const appearanceSyncRef = useRef<(() => void) | null>(null);
  const resetWorldRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    appearanceSyncRef.current?.();
  }, [gender, outfit, speedBoosted, avatarUrl]);

  useEffect(() => {
    resetWorldRef.current?.();
  }, [runKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Probe
    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer Setup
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

    // 3. Scene, Camera, Horizon Fog & Studio Environment Reflection
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 130, 340);

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.2, 320);
    camera.position.set(PLAYER_START.x, 3.0, PLAYER_START.z + 6.5);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmremGenerator.dispose();

    // 4. Balanced Natural Daylight Sky/Earth Hemisphere & Warm Sun Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.42);
    sunLight.position.set(16, 28, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.radius = 3;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22;
    sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // 5. Procedural PBR Textures + Linear Bump Maps scaled for the wide 4-way 450m village
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(maxAnisotropy);
    textures.grass.repeat.set(54, 76);
    textures.road.repeat.set(28, 78);
    textures.roadBump.repeat.set(28, 78);
    textures.paxsaBump.repeat.set(2, 1);

    // 6. Extended Outdoor World, Ground & Distant Mountains
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const grassGround = new THREE.Mesh(
      new THREE.PlaneGeometry(560, 680),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    grassGround.rotation.x = -Math.PI / 2;
    grassGround.position.set(0, 0, -204);
    grassGround.receiveShadow = true;
    worldGroup.add(grassGround);

    const villageRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(VILLAGE_HALF_W * 2 + 2, 448),
      new THREE.MeshStandardMaterial({
        map: textures.road,
        bumpMap: textures.roadBump,
        bumpScale: 0.045,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    villageRoad.rotation.x = -Math.PI / 2;
    villageRoad.position.set(0, 0.02, -204);
    villageRoad.receiveShadow = true;
    worldGroup.add(villageRoad);

    // Distant Fergana Mountain Ring + Snow Caps around the full 4-way valley
    const mountainRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.94 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xd8e2ec, roughness: 0.72 });
    const mountainCount = 36;
    for (let i = 0; i < mountainCount; i++) {
      const ang = (i / mountainCount) * Math.PI * 2;
      const distX = 185 + (i % 3) * 20;
      const distZ = 285 + (i % 3) * 22;
      const h = 36 + (i % 4) * 12;
      const r = 28 + (i % 3) * 8;
      const mGroup = new THREE.Group();
      mGroup.position.set(Math.cos(ang) * distX, 0, -204 + Math.sin(ang) * distZ);

      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mountainRockMat);
      peak.position.y = h / 2 - 0.5;
      mGroup.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), snowCapMat);
      cap.position.y = h * 0.81;
      mGroup.add(cap);
      worldGroup.add(mGroup);
    }

    // Outer Orchard Poplar/Mulberry Grove using InstancedMesh outside village walls
    const outerTreeCount = 160;
    const outerTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.45, 3.2, 7),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x7c4d25, roughness: 0.9 }),
      outerTreeCount
    );
    const outerCanopyInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.85, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      outerTreeCount
    );
    for (let i = 0; i < outerTreeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const tx = side * (VILLAGE_HALF_W + 6 + ((i * 7) % 28));
      const tz = 18 - row * 5.6 + ((i % 3) - 1) * 1.4;
      const sc = 0.85 + ((i * 13) % 30) / 100;

      _dummyPos.set(tx, 1.6 * sc, tz);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc, sc);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      outerTrunkInst.setMatrixAt(i, _dummyMatrix);

      _dummyPos.set(tx, 3.7 * sc, tz);
      _dummyScale.set(sc, sc * 1.15, sc);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      outerCanopyInst.setMatrixAt(i, _dummyMatrix);

      _dummyColor.setHex(i % 3 === 0 ? 0x14532d : i % 3 === 1 ? 0x166534 : 0x1e6b35);
      outerCanopyInst.setColorAt(i, _dummyColor);
    }
    outerTrunkInst.instanceMatrix.needsUpdate = true;
    outerCanopyInst.instanceMatrix.needsUpdate = true;
    if (outerCanopyInst.instanceColor) outerCanopyInst.instanceColor.needsUpdate = true;
    outerTrunkInst.computeBoundingSphere();
    outerCanopyInst.computeBoundingSphere();
    worldGroup.add(outerTrunkInst, outerCanopyInst);

    // 7. Modern Welcoming Nursux Houses, Blooming Gardens, Mosques & Xo'ja Pista Bobo Shrine
    const wallMat = new THREE.MeshStandardMaterial({
      map: textures.modernFacade,
      bumpMap: textures.concreteBump,
      bumpScale: 0.025,
      color: 0xdcd3bc,
      roughness: 0.78,
    });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x0b5f58, roughness: 0.5 });
    const mosqueWhiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.72 });
    const mosqueTurqMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.3, metalness: 0.22 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 });

    for (const seg of WALL_SEGMENTS) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(seg.w, seg.h, seg.d), wallMat);
      wall.position.set(seg.x, seg.h / 2, seg.z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      worldGroup.add(wall);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(seg.w + 0.24, 0.26, seg.d + 0.24),
        wallCapMat
      );
      cap.position.set(seg.x, seg.h + 0.13, seg.z);
      cap.castShadow = true;
      cap.receiveShadow = true;
      worldGroup.add(cap);

      if (seg.hasGate) {
        const gate = createCarvedGate3D(textures);
        if (seg.w > 40) {
          gate.position.set(0, 0, seg.z);
        } else {
          const gx = seg.x < 0 ? seg.x + seg.w / 2 : seg.x - seg.w / 2;
          gate.position.set(gx, 0, seg.z);
          gate.rotation.y = seg.x < 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        worldGroup.add(gate);
      }
    }

    // Xo'ja Pista Bobo Ziyoratgohi shrine landmark & welcoming Nursux Mosques
    const addNursuxMosque = (mx: number, mz: number) => {
      const mg = new THREE.Group();
      mg.position.set(mx, 0, mz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.8, 7.2), mosqueWhiteMat);
      body.position.y = 2.4;
      body.castShadow = true;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        mosqueTurqMat
      );
      dome.position.y = 4.8;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.3, 8), goldMat);
      spire.position.y = 7.8;
      mg.add(body, dome, spire);
      for (const sx of [-5.2, 5.2]) {
        const min = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 8.6, 12), mosqueWhiteMat);
        min.position.set(sx, 4.3, 2.8);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), mosqueTurqMat);
        cap.position.set(sx, 8.8, 2.8);
        mg.add(min, cap);
      }
      worldGroup.add(mg);
    };
    addNursuxMosque(-19, -56);
    addNursuxMosque(19, -142);

    // Grand Welcome Sign right outside the starting gate: "NURSUX QISHLOG'IGA XUSH KELIBSIZ!"
    const nursuxSignTextures: THREE.CanvasTexture[] = [];
    const makeNursuxSignTex = (
      line1: string,
      line2: string,
      bg: string,
      border: string,
      titleColor = '#fef08a',
      w = 768,
      h = 192
    ): THREE.CanvasTexture => {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      const c2 = cv.getContext('2d');
      if (c2) {
        c2.fillStyle = bg;
        c2.fillRect(0, 0, w, h);
        c2.strokeStyle = border;
        c2.lineWidth = 12;
        c2.strokeRect(8, 8, w - 16, h - 16);
        c2.fillStyle = titleColor;
        c2.font = line1.length > 20 ? 'bold 38px sans-serif' : 'bold 48px sans-serif';
        c2.textAlign = 'center';
        c2.fillText(line1, w / 2, line2 ? Math.round(h * 0.44) : Math.round(h * 0.58));
        if (line2) {
          c2.fillStyle = '#ffffff';
          c2.font = 'bold 34px sans-serif';
          c2.fillText(line2, w / 2, Math.round(h * 0.78));
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      nursuxSignTextures.push(tex);
      return tex;
    };

    const shrineSignTex = makeNursuxSignTex(
      "NURSUX QISHLOG'IGA",
      'XUSH KELIBSIZ!',
      '#082f49',
      '#fde047',
      '#fef08a',
      1024,
      240
    );
    const welcomeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 2.75, 0.34),
      new THREE.MeshStandardMaterial({
        map: shrineSignTex,
        emissiveMap: shrineSignTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.24,
        roughness: 0.3,
      })
    );
    welcomeBoard.position.set(0, 6.4, -14);
    for (const px of [-5.6, 5.6]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.6, 10), mosqueWhiteMat);
      col.position.set(px, 3.3, -14);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.1), mosqueTurqMat);
      cap.position.set(px, 6.7, -14);
      worldGroup.add(col, cap);
    }
    worldGroup.add(welcomeBoard);

    // === REPOSITIONED "XO'JA PISTA BOBO ZIYORATGOHI" AT THE SIDE STREET ENTRANCE (west side, x = -23, z = -4.5) ===
    const sideShrine = new THREE.Group();
    sideShrine.position.set(-23, 0, -4.5);
    sideShrine.rotation.y = Math.PI / 2;
    for (const sx of [-4.2, 4.2]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.4, 1.0), mosqueWhiteMat);
      sp.position.set(sx, 2.7, 0);
      sp.castShadow = true;
      const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mosqueTurqMat);
      sCap.position.set(sx, 5.6, 0);
      sideShrine.add(sp, sCap);
    }
    const sideShrineTex = makeNursuxSignTex("XO'JA PISTA BOBO", 'ZIYORATGOHI', '#064e3b', '#fbbf24');
    const sideShrineBoard = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.1, 0.28),
      new THREE.MeshStandardMaterial({ map: sideShrineTex, roughness: 0.28 })
    );
    sideShrineBoard.position.set(0, 5.4, 0);
    sideShrine.add(sideShrineBoard);

    // Ancient pistachio trees flanking the shrine gate
    const trunkDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    const pistaLeafMat = new THREE.MeshStandardMaterial({ color: 0x365d14, roughness: 0.88 });
    for (const tx of [-6.4, 6.4]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.55, 3.6, 8), trunkDarkMat);
      tr.position.set(tx, 1.8, -1.6);
      tr.rotation.z = tx < 0 ? 0.14 : -0.14;
      const cr1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), pistaLeafMat);
      cr1.position.set(tx, 4.2, -1.6);
      const cr2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 1), pistaLeafMat);
      cr2.position.set(tx + (tx < 0 ? -1.1 : 1.1), 3.6, -1.2);
      sideShrine.add(tr, cr1, cr2);
    }
    worldGroup.add(sideShrine);

    // === CLEAR STREET SIGNS: "Sho'rqishloq mahallasi" & "Kenagas mahallasi" ===
    const addStreetSign = (x: number, z: number, l1: string, l2: string, bg: string, border: string, rotY = 0) => {
      const sTex = makeNursuxSignTex(l1, l2, bg, border);
      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 1.75, 0.22),
        new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.28 })
      );
      signMesh.position.set(x, 4.3, z);
      signMesh.rotation.y = rotY;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.1, 8), mosqueWhiteMat);
      post.position.set(x, 2.05, z);
      worldGroup.add(post, signMesh);
    };
    addStreetSign(-45, -10, "SHO'RQISHLOQ", 'mahallasi', '#065f46', '#fde047', 0);
    addStreetSign(-45, -62, "SHO'RQISHLOQ", 'mahallasi', '#065f46', '#fde047', 0);
    addStreetSign(-14, -53, "← SHO'RQISHLOQ", 'mahallasi', '#065f46', '#fde047', 0.25);

    addStreetSign(45, -10, 'KENAGAS', 'mahallasi', '#1e3a8a', '#fde047', 0);
    addStreetSign(45, -62, 'KENAGAS', 'mahallasi', '#1e3a8a', '#fde047', 0);
    addStreetSign(14, -53, 'KENAGAS →', 'mahallasi', '#1e3a8a', '#fde047', -0.25);

    // === NEAT MODERN NURSUX STOREFRONTS, MARKETS, EATERIES & WEDDING HALLS ===
    const shopWallMat = new THREE.MeshStandardMaterial({ color: 0xd2d8e0, roughness: 0.74 });
    const shopGlassMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.2, metalness: 0.68 });
    const addStorefront = (
      x: number,
      z: number,
      rotY: number,
      title: string,
      subtitle: string,
      awningHex: number,
      signBg: string,
      signBorder: string,
      width = 7.2,
      height = 4.1
    ) => {
      const sg = new THREE.Group();
      sg.position.set(x, 0, z);
      sg.rotation.y = rotY;
      const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, 3.6), shopWallMat);
      body.position.y = height / 2;
      body.castShadow = true;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, height * 0.52, 0.14), shopGlassMat);
      glass.position.set(0, height * 0.34, 1.82);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.5, 0.34, 1.25),
        new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.55 })
      );
      awning.position.set(0, height * 0.68, 2.25);
      const sTex = makeNursuxSignTex(title, subtitle, signBg, signBorder);
      const sBoard = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.96, 1.45, 0.2),
        new THREE.MeshStandardMaterial({
          map: sTex,
          emissiveMap: sTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.22,
          roughness: 0.28,
        })
      );
      sBoard.position.set(0, height + 0.85, 1.72);
      sg.add(body, glass, awning, sBoard);
      worldGroup.add(sg);
    };

    // Main Avenue & Sho'rqishloq / Kenagas storefronts (clear of all canals & walkways)
    // Markets — Tojmahal market stands directly in the same row alongside Real market
    addStorefront(-12.6, -18, Math.PI / 2, 'Real market', 'Oziq-ovqat do‘koni', 0x0369a1, '#0f172a', '#38bdf8');
    addStorefront(-12.6, -10.0, Math.PI / 2, 'Tojmahal market', 'Zamonaviy market', 0xb45309, '#451a03', '#fde047');
    addStorefront(34.6, -34, -Math.PI / 2, 'Bek market', 'Market', 0x047857, '#064e3b', '#fde047');
    // Eateries — Ali somsalari takes Maza oshxonasi's former spot; Maza oshxonasi moved far down the street
    addStorefront(12.6, -20, -Math.PI / 2, 'Polvon shashlik', 'Kabob va taomlar', 0x991b1b, '#450a0a', '#fbbf24');
    addStorefront(12.6, -40, -Math.PI / 2, 'Ali somsalari', 'Issiq tandir somsasi', 0xc2410c, '#431407', '#fde047');
    addStorefront(12.6, -126, -Math.PI / 2, 'Maza oshxonasi', 'Milliy taomlar', 0x0f766e, '#042f2e', '#fde047');
    // Shops & Wedding Halls
    addStorefront(-34.6, -78, Math.PI / 2, 'Mustafo qurilish buyumlari', 'Qurilish mollari', 0x1d4ed8, '#172554', '#fbbf24', 8.4, 4.3);
    addStorefront(34.6, -78, -Math.PI / 2, 'Tarona', 'Do‘kon', 0xbe185d, '#500724', '#fde68a');
    addStorefront(-12.6, -98, Math.PI / 2, 'Baxt koshonasi', "To'yxona va majmua", 0x6d28d9, '#2e1065', '#fde047', 9.2, 5.4);
    addStorefront(12.6, -98, -Math.PI / 2, "Vercal to'yxonasi", "To'yxona va restoran", 0x92400e, '#451a03', '#fef08a', 9.2, 5.4);

    // 8. Animated Reflective 3D Ariq Water Canals & 3 Wooden Bridges (West, Center, East)
    const animatedWater = createAnimatedWaterMaterial(textures.water);
    const bankMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 });
    for (const c of CANALS_3D) {
      const canalSpanW = VILLAGE_HALF_W * 2;
      const waterMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(canalSpanW, c.depth, 40, 6),
        animatedWater.material
      );
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(0, 0.05, c.z);
      waterMesh.receiveShadow = true;
      worldGroup.add(waterMesh);

      for (const sideZ of [c.z - c.depth / 2 - 0.12, c.z + c.depth / 2 + 0.12]) {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(canalSpanW, 0.16, 0.26), bankMat);
        bank.position.set(0, 0.08, sideZ);
        bank.receiveShadow = true;
        worldGroup.add(bank);
      }

      for (const bx of c.bridges) {
        const bridge = createWoodenBridge3D(textures, c.bridgeWidth, c.depth + 1.1);
        bridge.position.set(bx, 0, c.z);
        worldGroup.add(bridge);
      }
    }

    // 9. Hiding Spots (Haystacks, Mulberry Trees, Wall-Corner Nooks)
    for (const spot of HIDING_SPOTS_3D) {
      if (spot.kind === 'tree') {
        const tree = createMulberryTree3D(textures, spot.isAncient);
        tree.position.set(spot.x, 0, spot.z);
        worldGroup.add(tree);
      } else if (spot.kind === 'haystack') {
        const hay = createHaystack3D(textures);
        hay.position.set(spot.x, 0, spot.z);
        worldGroup.add(hay);
      } else {
        const nook = new THREE.Group();
        const bale = new THREE.Mesh(
          new THREE.BoxGeometry(1.7, 1.1, 1.1),
          new THREE.MeshStandardMaterial({ map: textures.hay, roughness: 0.92 })
        );
        bale.position.y = 0.55;
        bale.castShadow = true;
        bale.receiveShadow = true;
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, 0.14, 0.65),
          new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.8 })
        );
        plank.position.set(0, 1.17, 0.1);
        plank.castShadow = true;
        nook.add(bale, plank);
        nook.position.set(spot.x, 0, spot.z);
        worldGroup.add(nook);
      }
    }

    // 10. Obstacles (LatheGeometry Clay Xum Urns & Wooden Hurdles)
    const xumProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.46, 0.42),
      new THREE.Vector2(0.42, 0.72),
      new THREE.Vector2(0.22, 0.92),
      new THREE.Vector2(0.28, 1.02),
      new THREE.Vector2(0.2, 1.02),
    ];
    const xumGeo = new THREE.LatheGeometry(xumProfile, 16);
    const xumMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.62,
      metalness: 0.08,
    });
    const fenceMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.8 });

    for (const obs of OBSTACLES_3D) {
      if (obs.kind === 'xum') {
        const xum = new THREE.Mesh(xumGeo, xumMat);
        xum.position.set(obs.x, 0, obs.z);
        xum.castShadow = true;
        xum.receiveShadow = true;
        worldGroup.add(xum);
      } else {
        const hurdle = new THREE.Group();
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, obs.h, 8), fenceMat);
        postL.position.set(-obs.w / 2 + 0.15, obs.h / 2, 0);
        const postR = postL.clone();
        postR.position.x = obs.w / 2 - 0.15;
        const barTop = new THREE.Mesh(new THREE.BoxGeometry(obs.w, 0.12, 0.14), fenceMat);
        barTop.position.set(0, obs.h - 0.12, 0);
        const barMid = barTop.clone();
        barMid.position.y = obs.h * 0.48;
        hurdle.add(postL, postR, barTop, barMid);
        hurdle.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        hurdle.position.set(obs.x, 0, obs.z);
        worldGroup.add(hurdle);
      }
    }

    // 11. Village Landmarks (Water Pumps & Tandoor Ovens)
    const tandoorPositions: THREE.Vector3[] = [];
    for (const lm of LANDMARKS_3D) {
      if (lm.kind === 'pump') {
        const pump = createWaterPump3D();
        pump.position.set(lm.x, 0, lm.z);
        pump.rotation.y = lm.rotY;
        worldGroup.add(pump);
      } else {
        const tandoor = createTandoor3D(textures);
        tandoor.position.set(lm.x, 0, lm.z);
        tandoor.rotation.y = lm.rotY;
        worldGroup.add(tandoor);
        tandoorPositions.push(new THREE.Vector3(lm.x, 0, lm.z));
      }
    }

    // Modern Streetlamps along central avenue & organic greenery bushes along walls/canals
    for (let z = -12; z >= -408; z -= 44) {
      for (const side of [-1, 1] as const) {
        const lamp = createStreetLamp3D(false);
        // Keep the west entrance lamp clear of Tojmahal market's facade
        const lampZ = side === -1 && z === -12 ? -5.0 : z;
        lamp.position.set(side * 12.8, 0, lampZ);
        lamp.rotation.y = side < 0 ? 0 : Math.PI;
        worldGroup.add(lamp);
      }
    }
    const bushCoords: [number, number, number][] = [
      [-15.5, -18, 1.05],
      [15.5, -24, 0.95],
      [-58, -42, 1.15],
      [58, -48, 1.0],
      [-26, -86, 1.1],
      [26, -98, 0.92],
      [-56, -142, 1.15],
      [56, -158, 1.05],
      [-24, -206, 0.95],
      [24, -214, 1.12],
      [-54, -264, 1.08],
      [54, -276, 1.0],
      [-28, -326, 1.1],
      [28, -338, 0.96],
      [-52, -382, 1.05],
      [52, -392, 1.12],
    ];
    for (const [bx, bz, bScale] of bushCoords) {
      const bush = createBush3D(bScale);
      bush.position.set(bx, 0, bz);
      bush.rotation.y = (bx + bz) * 0.37;
      worldGroup.add(bush);
    }

    // 12. Collectibles (Coins & Scrolls)
    const collectiblesState: Collectible3D[] = createInitialCollectibles3D();
    const collectibleMeshes: THREE.Group[] = [];
    const coinGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.09, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const scrollGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.65, 12);
    const scrollMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });

    for (const item of collectiblesState) {
      const g = new THREE.Group();
      if (item.kind === 'coin') {
        const m = new THREE.Mesh(coinGeo, coinMat);
        m.rotation.z = Math.PI / 2;
        m.castShadow = true;
        g.add(m);
      } else {
        const body = new THREE.Mesh(scrollGeo, scrollMat);
        body.rotation.z = Math.PI / 3;
        body.castShadow = true;
        const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16), coinMat);
        ribbon.rotation.y = Math.PI / 2;
        ribbon.rotation.z = Math.PI / 3;
        g.add(body, ribbon);
      }
      g.position.set(item.x, item.y, item.z);
      worldGroup.add(g);
      collectibleMeshes.push(g);
    }

    // 13. Oqsoqol, Guzar Treasure Chest, Hero & 3D Golden Arrow
    const oqsoqol = createOqsoqol3D(textures);
    oqsoqol.root.position.set(OQSOQOL_POS.x, 0, OQSOQOL_POS.z);
    oqsoqol.root.rotation.y = -0.35;
    scene.add(oqsoqol.root);

    const chest = createTreasureChest3D(textures);
    chest.group.position.set(CHEST_POS.x, 0, CHEST_POS.z);
    scene.add(chest.group);

    const hero = createHero3D(textures);
    hero.root.position.set(PLAYER_START.x, 0, PLAYER_START.z);
    hero.root.rotation.y = Math.PI;
    scene.add(hero.root);

    const goldenArrow = createGoldenArrow3D();
    scene.add(goldenArrow);

    // 8D Volumetric Golden Sunbeams, Dust Motes, Post-Processing & Spatial Audio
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

    // 14. Pre-allocated 3D Particle Pool
    const particles: Particle3D[] = [];
    const particleGeo = new THREE.SphereGeometry(0.085, 6, 6);
    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(particleGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      particles.push({
        active: false,
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        gravity: 0,
      });
    }

    const spawnParticle3D = (
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      colorHex: number,
      maxLife: number,
      gravity = 0,
      scale = 1
    ) => {
      for (const p of particles) {
        if (!p.active) {
          p.active = true;
          p.life = 0;
          p.maxLife = maxLife;
          p.vx = vx;
          p.vy = vy;
          p.vz = vz;
          p.gravity = gravity;
          p.mesh.position.set(x, y, z);
          p.mesh.scale.setScalar(scale);
          const mat = p.mesh.material as THREE.MeshBasicMaterial;
          mat.color.setHex(colorHex);
          mat.opacity = 0.95;
          p.mesh.visible = true;
          return;
        }
      }
    };

    // 15. Selfie Texture Loader & Appearance Sync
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

    // 16. Pre-warm Shaders on Hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 17. Runtime Gameplay State
    const chasers: ActiveChaser3D[] = [];
    let chasersSpawnedForRun = false;

    const state = {
      px: PLAYER_START.x,
      pz: PLAYER_START.z,
      py: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      playerYaw: Math.PI,
      camYaw: 0,
      camDragCooldown: 0,
      camPos: new THREE.Vector3(PLAYER_START.x, 3.0, PLAYER_START.z + 6.5),
      camLook: new THREE.Vector3(PLAYER_START.x, 1.4, PLAYER_START.z - 2.0),
      runPhase: 0,
      stepDist: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashCdTimer: 0,
      stumbleTimer: 0,
      waterSlowTimer: 0,
      isHidden: false,
      hideLocked: false,
      cutsceneTimer: 0,
      whisperSoundPlayed: false,
      whisperDoneSent: false,
      escapeElapsed: 0,
      lastEscapeSec: -1,
      chestOpened: false,
      chestDoneTimer: 0,
      victorySent: false,
      shake: 0,
      dpad: { up: false, down: false, left: false, right: false },
      lastDistMeters: -1,
      lastNearSpotId: -1,
      smokeTimer: 0,
      splashFx: 0,
      lastDashFx: 0,
      lastSplashFx: 0,
      chaserStepTimer: 0,
    };

    const keys: Record<string, boolean> = {};
    let dragging = false;
    let lastPointerX = 0;

    const clearChasers = () => {
      for (const ch of chasers) {
        scene.remove(ch.rig.root);
      }
      chasers.length = 0;
      chasersSpawnedForRun = false;
      setChaserOverlays([]);
    };

    const spawnChasers = () => {
      if (chasersSpawnedForRun) return;
      chasersSpawnedForRun = true;
      const specs = [
        {
          id: 1,
          x: -3.2,
          z: OQSOQOL_POS.z + 11.0,
          shirt: 0xef4444,
          vest: 0x991b1b,
          shout: 'TO‘XTA!!',
        },
        {
          id: 2,
          x: 1.5,
          z: OQSOQOL_POS.z + 13.0,
          shirt: 0xf97316,
          vest: 0x9a3412,
          shout: 'PAROLNI AYT!',
        },
        {
          id: 3,
          x: 4.5,
          z: OQSOQOL_POS.z + 15.0,
          shirt: 0x0ea5e9,
          vest: 0x075985,
          shout: 'USHLANGLAR!',
        },
      ];
      for (const s of specs) {
        const rig = createChaser3D(textures, s.shirt, s.vest);
        rig.root.position.set(s.x, 0, s.z);
        rig.root.rotation.y = Math.PI;
        scene.add(rig.root);
        chasers.push({
          id: s.id,
          rig,
          x: s.x,
          z: s.z,
          facingYaw: Math.PI,
          runPhase: s.id * 1.3,
          aiState: 'chase',
          stateTimer: 0,
          patrolX: s.x,
          patrolZ: s.z,
          lookDir: 1,
          shoutText: s.shout,
        });
      }
    };

    const AVENUE_CENTERS = [-45, 0, 45];
    const CROSSROAD_Z = [0, -56, -114, -172, -230, -288, -346, -406];

    const steerChaserToward = (
      ch: ActiveChaser3D,
      targetX: number,
      targetZ: number,
      moveSpeed: number,
      dt: number
    ) => {
      const dx = targetX - ch.x;
      const dz = targetZ - ch.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) return;

      const stepX = (dx / dist) * moveSpeed * dt;
      const stepZ = (dz / dist) * moveSpeed * dt;
      const prevX = ch.x;
      const prevZ = ch.z;
      const res = resolveWallCollisions(ch.x + stepX, ch.z + stepZ, 0.45);

      const blockedZ = Math.abs(res.z - prevZ) < Math.abs(stepZ) * 0.25 && Math.abs(dz) > 0.8;
      const blockedX = Math.abs(res.x - prevX) < Math.abs(stepX) * 0.25 && Math.abs(dx) > 0.8;

      if (blockedZ) {
        // Steer along X toward nearest open N-S avenue (-45, 0, +45)
        let nearestAx = AVENUE_CENTERS[0];
        let bestD = Infinity;
        for (const ax of AVENUE_CENTERS) {
          const d = Math.abs(ax - ch.x);
          if (d < bestD) {
            bestD = d;
            nearestAx = ax;
          }
        }
        const dirX = nearestAx >= ch.x ? 1 : -1;
        const slide = resolveWallCollisions(ch.x + dirX * moveSpeed * dt, ch.z, 0.45);
        ch.x = slide.x;
        ch.z = slide.z;
      } else if (blockedX) {
        // Steer along Z toward nearest open E-W crossroads
        let nearestCz = CROSSROAD_Z[0];
        let bestD = Infinity;
        for (const cz of CROSSROAD_Z) {
          const d = Math.abs(cz - ch.z);
          if (d < bestD) {
            bestD = d;
            nearestCz = cz;
          }
        }
        const dirZ = nearestCz >= ch.z ? 1 : -1;
        const slide = resolveWallCollisions(ch.x, ch.z + dirZ * moveSpeed * dt, 0.45);
        ch.x = slide.x;
        ch.z = slide.z;
      } else {
        ch.x = res.x;
        ch.z = res.z;
      }

      const movedX = ch.x - prevX;
      const movedZ = ch.z - prevZ;
      if (Math.hypot(movedX, movedZ) > 0.005) {
        const moveYaw = Math.atan2(movedX, movedZ);
        ch.facingYaw = lerpAngle(ch.facingYaw, moveYaw, Math.min(1, 10 * dt));
      }
    };

    const clearDirections = () => {
      state.dpad.up = false;
      state.dpad.down = false;
      state.dpad.left = false;
      state.dpad.right = false;
    };

    const resetWorld = () => {
      state.px = PLAYER_START.x;
      state.pz = PLAYER_START.z;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.camPos.set(PLAYER_START.x, 3.0, PLAYER_START.z + 6.5);
      state.camLook.set(PLAYER_START.x, 1.4, PLAYER_START.z - 2.0);
      state.runPhase = 0;
      state.stepDist = 0;
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.dashCdTimer = 0;
      state.stumbleTimer = 0;
      state.waterSlowTimer = 0;
      state.isHidden = false;
      state.hideLocked = false;
      state.cutsceneTimer = 0;
      state.whisperSoundPlayed = false;
      state.whisperDoneSent = false;
      state.escapeElapsed = 0;
      state.lastEscapeSec = -1;
      state.chestOpened = false;
      state.chestDoneTimer = 0;
      state.victorySent = false;
      state.shake = 0;
      clearDirections();
      state.lastDistMeters = -1;
      state.lastNearSpotId = -1;
      state.splashFx = 0;
      state.lastDashFx = 0;
      state.lastSplashFx = 0;
      state.chaserStepTimer = 0;
      setDashFx(0);
      setSplashFx(0);
      chest.lidPivot.rotation.x = 0;
      oqsoqol.torsoPivot.rotation.x = 0;
      oqsoqol.whisperArmPivot.rotation.set(0, 0, 0);
      oqsoqol.whisperRings.forEach((r) => {
        (r.material as THREE.MeshBasicMaterial).opacity = 0;
      });
      collectiblesState.forEach((item, i) => {
        item.collected = false;
        collectibleMeshes[i].visible = true;
      });
      clearChasers();
      setWhisperOverlay({ x: 0, y: 0, visible: false, text: '' });
      propsRef.current.onEscapeTimeChange(0);
      propsRef.current.onHideStateChange(false);
      propsRef.current.onNearHideChange(null);
      propsRef.current.onDashCooldownChange(0);
    };
    resetWorldRef.current = resetWorld;

    // 18. Controls API (Keyboard, Pointer Drag, On-Screen Continuous D-pad)
    const doJump = () => {
      const { missionPhase: phase, muted: m } = propsRef.current;
      if (phase === 'whisper_cutscene' || phase === 'riddle') return;
      state.hideLocked = false;
      if (state.py <= 0.06) {
        state.vy = 9.2;
        state.py = 0.08;
        playSound('jump', m);
        triggerHaptic('jump');
        for (let i = 0; i < 6; i++) {
          spawnParticle3D(
            state.px + (Math.random() - 0.5) * 0.6,
            0.12,
            state.pz + (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 2.2,
            1.4 + Math.random() * 1.5,
            (Math.random() - 0.5) * 2.2,
            0xe5c07b,
            0.45,
            3.5,
            1.2
          );
        }
      }
    };

    const doDash = () => {
      const { missionPhase: phase, muted: m } = propsRef.current;
      if (phase === 'whisper_cutscene' || phase === 'riddle') return;
      if (state.dashCooldown > 0) return;
      state.hideLocked = false;
      state.dashTimer = 0.68;
      state.dashCooldown = 3;
      state.dashCdTimer = 1.0;
      state.shake = 0.25;
      propsRef.current.onDashCooldownChange(3);
      playSound('dash', m);
      triggerHaptic('dash');
      for (let i = 0; i < 10; i++) {
        spawnParticle3D(
          state.px,
          0.9 + Math.random() * 0.5,
          state.pz,
          (Math.random() - 0.5) * 4,
          Math.random() * 1.8,
          (Math.random() - 0.5) * 4,
          i % 2 === 0 ? 0xfbbf24 : 0x38bdf8,
          0.42,
          0,
          1.15
        );
      }
    };

    const doToggleHide = () => {
      const { missionPhase: phase, muted: m, onToast: toast } = propsRef.current;
      if (phase === 'whisper_cutscene' || phase === 'riddle') return;
      if (state.hideLocked || state.isHidden) {
        state.hideLocked = false;
        return;
      }
      const near = HIDING_SPOTS_3D.find(
        (sp) => Math.hypot(state.px - sp.x, state.pz - sp.z) < sp.radius + 0.95
      );
      if (near && state.py < 0.25) {
        state.hideLocked = true;
        state.px += (near.x - state.px) * 0.45;
        state.pz += (near.z - state.pz) * 0.45;
        playSound('step', m);
        const pCol =
          near.kind === 'haystack' ? 0xfde047 : near.kind === 'tree' ? 0x4ade80 : 0xd6a868;
        for (let i = 0; i < 8; i++) {
          spawnParticle3D(
            near.x + (Math.random() - 0.5) * 0.9,
            0.8 + Math.random() * 0.8,
            near.z + (Math.random() - 0.5) * 0.9,
            (Math.random() - 0.5) * 2.5,
            1.2 + Math.random() * 1.8,
            (Math.random() - 0.5) * 2.5,
            pCol,
            0.55,
            2.2,
            1.1
          );
        }
      } else {
        toast('Pichan g‘arami, tut daraxti yoki devor burchagi yonida yashirining!');
      }
    };

    controlsRef.current = {
      jump: doJump,
      dash: doDash,
      toggleHide: doToggleHide,
      setDirection: (dir, active) => {
        state.dpad[dir] = active;
      },
      clearDirections,
      rotateCamera: (deltaYaw) => {
        state.camYaw += deltaYaw;
        state.camDragCooldown = 2.0;
      },
      adminComplete: () => {
        if (state.victorySent) return;
        state.victorySent = true;
        state.chestOpened = true;
        triggerHaptic('win');
        playSound('win', propsRef.current.muted);
        propsRef.current.onCoinsDelta(150);
        propsRef.current.onToast('⚡ Admin: 1-bosqich yakunlandi (+150 🪙)!');
        propsRef.current.onVictory();
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA') return;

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
      if (e.code === 'Space') {
        doJump();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        doDash();
      } else if (k === 'h' || k === 'c') {
        doToggleHide();
      }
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
      state.camYaw -= dx * 0.0065;
      state.camDragCooldown = 2.0;
    };
    const onPointerUp = () => {
      dragging = false;
      clearDirections();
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

    // 19. Clock & Paced Render Loop
    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;
    let overlayTick = 0;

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
        missionPhase: phase,
        muted: isMuted,
        speedBoosted: hasTurbo,
        onPhaseChange: changePhase,
        onWhisperReady: markWhisperReady,
        onCoinsDelta: addCoins,
        onToast: toast,
        onDistanceChange: updateDistance,
        onEscapeTimeChange: updateEscapeTime,
        onPasswordStolen: notifyPasswordStolen,
        onHideStateChange: updateHideState,
        onNearHideChange: updateNearHide,
        onDashCooldownChange: updateDashCd,
        onVictory: notifyVictory,
      } = propsRef.current;

      textures.water.offset.x = (elapsed * 0.42) % 1;
      animatedWater.update(elapsed);
      sunbeams.update(elapsed, state.px, state.pz);
      if (state.splashFx > 0) state.splashFx = Math.max(0, state.splashFx - dt * 1.15);

      if (state.dashCooldown > 0) {
        state.dashCdTimer -= dt;
        if (state.dashCdTimer <= 0) {
          state.dashCdTimer += 1.0;
          state.dashCooldown = Math.max(0, state.dashCooldown - 1);
          updateDashCd(state.dashCooldown);
        }
      }

      if (phase === 'parol_chase' && !chasersSpawnedForRun) {
        spawnChasers();
        state.escapeElapsed = 0;
        state.lastEscapeSec = 0;
        updateEscapeTime(0);
      }

      if (state.camDragCooldown > 0) {
        state.camDragCooldown = Math.max(0, state.camDragCooldown - dt);
      }

      // Keyboard Camera Orbit (Q / E)
      if (keys['q']) {
        state.camYaw += 1.9 * dt;
        state.camDragCooldown = 2.0;
      }
      if (keys['e']) {
        state.camYaw -= 1.9 * dt;
        state.camDragCooldown = 2.0;
      }

      if (phase === 'find_oqsoqol' || phase === 'parol_chase') {
        const moveFwd =
          (keys['w'] || keys['arrowup'] || state.dpad.up ? 1 : 0) -
          (keys['s'] || keys['arrowdown'] || state.dpad.down ? 1 : 0);
        const moveStrafe =
          (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
          (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);

        if (moveFwd !== 0 || moveStrafe !== 0) {
          state.hideLocked = false;
        }

        const nearSpot =
          HIDING_SPOTS_3D.find(
            (sp) => Math.hypot(state.px - sp.x, state.pz - sp.z) < sp.radius + 0.95
          ) ?? null;
        if ((nearSpot?.id ?? -1) !== state.lastNearSpotId) {
          state.lastNearSpotId = nearSpot?.id ?? -1;
          updateNearHide(nearSpot);
        }

        const hidingNow = Boolean(state.hideLocked && nearSpot && state.py < 0.2);
        if (hidingNow !== state.isHidden) {
          state.isHidden = hidingNow;
          updateHideState(hidingNow);
        }

        // Camera-relative 3D ground movement
        const sinY = Math.sin(state.camYaw);
        const cosY = Math.cos(state.camYaw);
        let dirX = -sinY * moveFwd + cosY * moveStrafe;
        let dirZ = -cosY * moveFwd - sinY * moveStrafe;
        const dirLen = Math.hypot(dirX, dirZ);
        if (dirLen > 0.01 && !hidingNow) {
          dirX /= dirLen;
          dirZ /= dirLen;
        } else {
          dirX = 0;
          dirZ = 0;
        }

        // Equal 1:1 normal running speed with player!
        const baseSpeed = hasTurbo ? 6.85 : 6.2;
        const mult =
          state.dashTimer > 0
            ? 1.78
            : state.waterSlowTimer > 0
            ? 0.56
            : state.stumbleTimer > 0
            ? 0.48
            : hidingNow
            ? 0
            : 1;

        const targetVx = dirX * baseSpeed * mult;
        const targetVz = dirZ * baseSpeed * mult;
        state.vx = THREE.MathUtils.damp(state.vx, targetVx, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, targetVz, 12, dt);

        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.25) {
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 12 * dt));

          const resolved = resolveWallCollisions(
            state.px + state.vx * dt,
            state.pz + state.vz * dt,
            0.48
          );
          state.px = resolved.x;
          state.pz = resolved.z;

          state.runPhase += speed * 1.95 * dt;
          if (state.py <= 0.06) {
            state.stepDist += speed * dt;
            if (state.stepDist > 1.75) {
              state.stepDist = 0;
              playSound('step', isMuted);
              spawnParticle3D(
                state.px + (Math.random() - 0.5) * 0.25,
                0.08,
                state.pz + (Math.random() - 0.5) * 0.25,
                -state.vx * 0.18 + (Math.random() - 0.5) * 0.5,
                0.9 + Math.random() * 0.8,
                -state.vz * 0.18 + (Math.random() - 0.5) * 0.5,
                0xe5c07b,
                0.4,
                1.8,
                0.9
              );
            }
          }
        }

        if (!dragging && state.camDragCooldown <= 0 && speed > 0.25) {
          const followRate = moveFwd !== 0 ? 2.8 : 1.15;
          state.camYaw = lerpAngle(
            state.camYaw,
            state.playerYaw + Math.PI,
            Math.min(1, followRate * dt)
          );
        }

        // Vertical Jump Physics
        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 24.5 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
            for (let i = 0; i < 5; i++) {
              spawnParticle3D(
                state.px + (Math.random() - 0.5) * 0.5,
                0.08,
                state.pz + (Math.random() - 0.5) * 0.5,
                (Math.random() - 0.5) * 2,
                0.9 + Math.random() * 0.9,
                (Math.random() - 0.5) * 2,
                0xd6a868,
                0.35,
                2.5,
                0.9
              );
            }
          }
        }

        if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
        if (state.stumbleTimer > 0) state.stumbleTimer = Math.max(0, state.stumbleTimer - dt);
        if (state.waterSlowTimer > 0) state.waterSlowTimer = Math.max(0, state.waterSlowTimer - dt);

        // Ariq Canal Water Check (skip if on any of the 3 wooden bridges!)
        for (const c of CANALS_3D) {
          const inCanalZ = Math.abs(state.pz - c.z) < c.depth / 2 - 0.25;
          const onBridgeX = c.bridges.some((bx) => Math.abs(state.px - bx) < c.bridgeWidth / 2);
          if (inCanalZ && !onBridgeX && state.py < 0.35) {
            if (state.waterSlowTimer <= 0) {
              state.waterSlowTimer = 0.65;
              state.splashFx = 1.0;
              triggerHaptic('splash');
              const sp = computeStereoSpatial(
                state.camPos.x,
                state.camPos.z,
                state.camLook.x,
                state.camLook.z,
                state.px,
                c.z
              );
              playSound('splash', isMuted, sp.pan, sp.distance);
              for (let i = 0; i < 9; i++) {
                spawnParticle3D(
                  state.px + (Math.random() - 0.5) * 0.6,
                  0.18,
                  state.pz + (Math.random() - 0.5) * 0.6,
                  (Math.random() - 0.5) * 3.2,
                  2.4 + Math.random() * 2.2,
                  (Math.random() - 0.5) * 3.2,
                  0x38bdf8,
                  0.48,
                  6.5,
                  0.95
                );
              }
            }
          }
        }

        // Obstacle Collision
        for (const obs of OBSTACLES_3D) {
          const hitX = Math.abs(state.px - obs.x) < obs.w / 2 + 0.35;
          const hitZ = Math.abs(state.pz - obs.z) < obs.d / 2 + 0.35;
          if (
            hitX &&
            hitZ &&
            state.py < obs.h - 0.15 &&
            state.dashTimer <= 0 &&
            state.stumbleTimer <= 0
          ) {
            state.stumbleTimer = 0.55;
            state.shake = 0.25;
            state.vx = -state.vx * 0.5;
            state.vz = -state.vz * 0.5;
            triggerHaptic('hit');
            playSound('lose', isMuted);
            toast('To‘siq ustidan sakrang (Space / SAKRASH)!');
          }
        }

        // Collect Coins & Wisdom Scrolls
        collectiblesState.forEach((item, idx) => {
          if (item.collected) return;
          const d = Math.hypot(state.px - item.x, state.pz - item.z);
          if (d < 1.15 && Math.abs(state.py + 0.9 - item.y) < 1.35) {
            item.collected = true;
            collectibleMeshes[idx].visible = false;
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              item.x,
              item.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            if (item.kind === 'coin') {
              addCoins(15);
            } else {
              addCoins(35);
              state.dashTimer = 0.72;
              toast('Buvijon duosi: «Sabr — oltin kalit!» (+35 🪙 va Tezlanish!)');
            }
            for (let i = 0; i < 12; i++) {
              spawnParticle3D(
                item.x,
                item.y,
                item.z,
                (Math.random() - 0.5) * 4,
                2 + Math.random() * 3,
                (Math.random() - 0.5) * 4,
                0xfbbf24,
                0.55,
                5,
                1.05
              );
            }
          }
        });

        // Mission Progress & High-Stakes Chaser AI
        if (phase === 'find_oqsoqol') {
          const distM = Math.max(
            0,
            Math.round(Math.hypot(OQSOQOL_POS.x - state.px, OQSOQOL_POS.z - state.pz))
          );
          if (distM !== state.lastDistMeters) {
            state.lastDistMeters = distM;
            updateDistance(distM);
          }
          if (distM <= 3) {
            state.cutsceneTimer = 0;
            state.whisperSoundPlayed = false;
            state.whisperDoneSent = false;
            state.vx = 0;
            state.vz = 0;
            state.py = 0;
            state.vy = 0;
            state.isHidden = false;
            state.hideLocked = false;
            updateHideState(false);
            markWhisperReady(false);
            playSound('alert', isMuted);
            changePhase('whisper_cutscene');
          }
        } else if (phase === 'parol_chase') {
          if (!state.chestOpened) {
            state.escapeElapsed += dt;
            const secNow = Math.floor(state.escapeElapsed);
            if (secNow !== state.lastEscapeSec) {
              state.lastEscapeSec = secNow;
              updateEscapeTime(secNow);
            }
          }

          const distChest = Math.max(
            0,
            Math.round(Math.hypot(CHEST_POS.x - state.px, CHEST_POS.z - state.pz))
          );
          if (distChest !== state.lastDistMeters) {
            state.lastDistMeters = distChest;
            updateDistance(distChest);
          }

          let caughtPlayer = false;

          for (const ch of chasers) {
            const dx = state.px - ch.x;
            const dz = state.pz - ch.z;
            const dist = Math.hypot(dx, dz);
            const dirYaw = Math.atan2(dx, dz);
            // 1:1 EXACT EQUAL normal running speed!
            const rivalSpeed = baseSpeed;

            if (ch.aiState === 'chase') {
              if (state.isHidden && dist < 13.5) {
                ch.aiState = 'searching';
                ch.stateTimer = 2.0;
                ch.lookDir = 1;
                ch.shoutText = 'Qayoqqa ketdi? Narigi ko‘chaga qaraylik!';
                continue;
              }

              // Only close excessive gaps if player is very far ahead on the 400m map
              if (!state.isHidden && dist > 85 && ch.z > state.pz + 55) {
                const rally = resolveWallCollisions(
                  state.px + (ch.id - 2) * 2.5,
                  state.pz + 42 + ch.id * 2,
                  0.45
                );
                ch.x = rally.x;
                ch.z = rally.z;
              }

              steerChaserToward(ch, state.px, state.pz, rivalSpeed, dt);
              ch.runPhase += rivalSpeed * 2.0 * dt;
              ch.rig.headPivot.rotation.y = 0;

              if (ch.id === 1) ch.shoutText = 'TO‘XTA!!';
              else if (ch.id === 2) ch.shoutText = 'PAROLNI AYT!';
              else ch.shoutText = 'USHLANGLAR!';

              if (!state.isHidden && dist < 1.28 && state.py < 0.95 && !state.chestOpened) {
                caughtPlayer = true;
                break;
              }
            } else if (ch.aiState === 'searching') {
              ch.stateTimer -= dt;
              ch.rig.headPivot.rotation.y = Math.sin(ch.stateTimer * 6.5) * 0.78;
              ch.runPhase = 0;

              if (!state.isHidden && dist < 24) {
                ch.aiState = 'respotting';
                ch.stateTimer = 0.52;
                ch.facingYaw = dirYaw;
                ch.rig.headPivot.rotation.y = 0;
                ch.shoutText = 'ANA U! USHLANG!';
                const sp = computeStereoSpatial(
                  state.camPos.x,
                  state.camPos.z,
                  state.camLook.x,
                  state.camLook.z,
                  ch.x,
                  ch.z
                );
                playSound('shout', isMuted, sp.pan, sp.distance);
                continue;
              }

              if (ch.stateTimer <= 0) {
                ch.aiState = 'walking_away';
                ch.stateTimer = 7.5;
                // Choose a completely different street at least 42 units away!
                const farAx =
                  state.px >= 0
                    ? ch.id === 2
                      ? 45
                      : -45
                    : ch.id === 2
                    ? -45
                    : 45;
                let pzTarget = Math.max(-414, Math.min(10, state.pz + (ch.id === 2 ? 32 : -22)));
                if (Math.hypot(farAx - state.px, pzTarget - state.pz) < 42) {
                  pzTarget = Math.max(-414, Math.min(10, state.pz + 44));
                }
                ch.patrolX = farAx;
                ch.patrolZ = pzTarget;
                ch.shoutText = 'Narigi ko‘chaga qaraylik...';
              }
            } else if (ch.aiState === 'walking_away') {
              ch.stateTimer -= dt;
              const patrolSpeed = 5.8;
              steerChaserToward(ch, ch.patrolX, ch.patrolZ, patrolSpeed, dt);
              ch.runPhase += patrolSpeed * 1.8 * dt;
              ch.rig.headPivot.rotation.y = Math.sin(elapsed * 4) * 0.25;

              // Only bump-detect if player runs right into them up close; otherwise let them walk far away!
              if (!state.isHidden && dist < 6.5) {
                ch.aiState = 'respotting';
                ch.stateTimer = 0.52;
                ch.facingYaw = dirYaw;
                ch.rig.headPivot.rotation.y = 0;
                ch.shoutText = 'ANA U! USHLANG!';
                const sp = computeStereoSpatial(
                  state.camPos.x,
                  state.camPos.z,
                  state.camLook.x,
                  state.camLook.z,
                  ch.x,
                  ch.z
                );
                playSound('shout', isMuted, sp.pan, sp.distance);
                continue;
              }

              if (dist >= 36 || ch.stateTimer <= 0) {
                if (!state.isHidden && dist < 52) {
                  ch.aiState = 'respotting';
                  ch.stateTimer = 0.52;
                  ch.facingYaw = dirYaw;
                  ch.rig.headPivot.rotation.y = 0;
                  ch.shoutText = 'ANA U! USHLANG!';
                  const sp = computeStereoSpatial(
                    state.camPos.x,
                    state.camPos.z,
                    state.camLook.x,
                    state.camLook.z,
                    ch.x,
                    ch.z
                  );
                  playSound('shout', isMuted, sp.pan, sp.distance);
                } else {
                  ch.aiState = 'chase';
                  ch.facingYaw = dirYaw;
                }
              }
            } else if (ch.aiState === 'respotting') {
              ch.stateTimer -= dt;
              ch.facingYaw = lerpAngle(ch.facingYaw, dirYaw, Math.min(1, 14 * dt));
              ch.rig.headPivot.rotation.y = 0;
              if (ch.stateTimer <= 0) {
                ch.aiState = 'chase';
              }
            }

            ch.rig.root.position.set(ch.x, 0, ch.z);
            ch.rig.root.rotation.y = ch.facingYaw;
            const swing =
              ch.aiState === 'searching' || ch.aiState === 'respotting'
                ? 0
                : Math.sin(ch.runPhase) * 0.65;
            ch.rig.leftLegPivot.rotation.x = swing;
            ch.rig.rightLegPivot.rotation.x = -swing;
            ch.rig.leftArmPivot.rotation.x = -swing * 0.85;
            ch.rig.rightArmPivot.rotation.x = swing * 0.85;
            ch.rig.bodyPivot.position.y = 0.82 + Math.abs(Math.sin(ch.runPhase)) * 0.05;
          }

          // 8D Spatial Footsteps Approaching from Behind during Chase
          state.chaserStepTimer -= dt;
          if (state.chaserStepTimer <= 0 && !caughtPlayer) {
            let nearestCh: ActiveChaser3D | null = null;
            let nearestD = 26;
            for (const ch of chasers) {
              if (ch.aiState !== 'chase') continue;
              const d = Math.hypot(state.px - ch.x, state.pz - ch.z);
              if (d < nearestD) {
                nearestD = d;
                nearestCh = ch;
              }
            }
            if (nearestCh) {
              state.chaserStepTimer = 0.34;
              const sp = computeStereoSpatial(
                state.camPos.x,
                state.camPos.z,
                state.camLook.x,
                state.camLook.z,
                nearestCh.x,
                nearestCh.z
              );
              playSound('step', isMuted, sp.pan, sp.distance);
            } else {
              state.chaserStepTimer = 0.25;
            }
          }

          // Caught! Steal the secret password ("Parolni tortib olishdi!")
          if (caughtPlayer) {
            triggerHaptic('hit');
            playSound('lose', isMuted);
            state.shake = 0.45;
            state.vx = 0;
            state.vz = 0;
            state.py = 0;
            state.vy = 0;
            state.isHidden = false;
            state.hideLocked = false;
            state.escapeElapsed = 0;
            state.lastEscapeSec = 0;
            state.px = OQSOQOL_POS.x - 1.05;
            state.pz = OQSOQOL_POS.z + 1.15;
            updateHideState(false);
            updateEscapeTime(0);
            clearChasers();
            notifyPasswordStolen();
          }

          // Reached Guzar Treasure Chest!
          if (!state.chestOpened && Math.hypot(state.px - CHEST_POS.x, state.pz - CHEST_POS.z) < 2.8) {
            state.chestOpened = true;
            state.chestDoneTimer = 0;
            state.shake = 0.35;
            triggerHaptic('win');
            playSound('win', isMuted);
            addCoins(150);
            for (let i = 0; i < 36; i++) {
              spawnParticle3D(
                CHEST_POS.x + (Math.random() - 0.5) * 0.8,
                0.9,
                CHEST_POS.z + (Math.random() - 0.5) * 0.6,
                (Math.random() - 0.5) * 6,
                4 + Math.random() * 5.5,
                (Math.random() - 0.5) * 6,
                i % 3 === 0 ? 0x38bdf8 : 0xfbbf24,
                1.35,
                7.5,
                1.3
              );
            }
          }

          if (state.chestOpened) {
            chest.lidPivot.rotation.x = THREE.MathUtils.damp(
              chest.lidPivot.rotation.x,
              -1.65,
              6,
              dt
            );
            state.chestDoneTimer += dt;
            if (state.chestDoneTimer > 1.45 && !state.victorySent) {
              state.victorySent = true;
              notifyVictory();
            }
          }
        }
      } else if (phase === 'whisper_cutscene' || phase === 'riddle') {
        const targetHeroX = OQSOQOL_POS.x - 1.05;
        const targetHeroZ = OQSOQOL_POS.z + 1.15;
        state.px = THREE.MathUtils.damp(state.px, targetHeroX, 6, dt);
        state.pz = THREE.MathUtils.damp(state.pz, targetHeroZ, 6, dt);
        state.py = 0;
        const faceOqYaw = Math.atan2(OQSOQOL_POS.x - state.px, OQSOQOL_POS.z - state.pz);
        state.playerYaw = lerpAngle(state.playerYaw, faceOqYaw, Math.min(1, 8 * dt));
        state.cutsceneTimer += dt;

        const leanT = Math.min(1, state.cutsceneTimer / 0.85);
        oqsoqol.torsoPivot.rotation.x = THREE.MathUtils.damp(
          oqsoqol.torsoPivot.rotation.x,
          0.32 * leanT,
          7,
          dt
        );
        oqsoqol.whisperArmPivot.rotation.x = THREE.MathUtils.damp(
          oqsoqol.whisperArmPivot.rotation.x,
          -1.45 * leanT,
          7,
          dt
        );
        oqsoqol.whisperArmPivot.rotation.z = THREE.MathUtils.damp(
          oqsoqol.whisperArmPivot.rotation.z,
          0.38 * leanT,
          7,
          dt
        );

        oqsoqol.whisperRings.forEach((ring, idx) => {
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (leanT > 0.6) {
            const wave = (elapsed * 1.6 + idx * 0.33) % 1;
            ring.scale.setScalar(0.8 + wave * 1.4);
            mat.opacity = (1 - wave) * 0.65;
          } else {
            mat.opacity = 0;
          }
        });

        if (state.cutsceneTimer > 0.6 && !state.whisperSoundPlayed) {
          state.whisperSoundPlayed = true;
          playSound('whisper', isMuted);
        }
        if (state.cutsceneTimer > 2.25 && !state.whisperDoneSent) {
          state.whisperDoneSent = true;
          markWhisperReady(true);
        }
      }

      if (phase === 'parol_chase') {
        oqsoqol.torsoPivot.rotation.x = THREE.MathUtils.damp(oqsoqol.torsoPivot.rotation.x, 0, 5, dt);
        oqsoqol.whisperArmPivot.rotation.x = THREE.MathUtils.damp(
          oqsoqol.whisperArmPivot.rotation.x,
          0,
          5,
          dt
        );
        oqsoqol.whisperArmPivot.rotation.z = THREE.MathUtils.damp(
          oqsoqol.whisperArmPivot.rotation.z,
          0,
          5,
          dt
        );
        oqsoqol.whisperRings.forEach((r) => {
          (r.material as THREE.MeshBasicMaterial).opacity = 0;
        });
      }

      // 20. Update Hero 3D Rig & Limb Animation
      hero.root.position.set(state.px, state.py, state.pz);
      hero.root.rotation.y = state.playerYaw;
      const moveSpeed = Math.hypot(state.vx, state.vz);
      const inAir = state.py > 0.12;
      const crouchFactor = state.isHidden ? 0.56 : 1;
      hero.bodyPivot.scale.y = THREE.MathUtils.damp(hero.bodyPivot.scale.y, crouchFactor, 12, dt);

      if (inAir) {
        hero.leftLegPivot.rotation.x = THREE.MathUtils.damp(
          hero.leftLegPivot.rotation.x,
          0.55,
          12,
          dt
        );
        hero.rightLegPivot.rotation.x = THREE.MathUtils.damp(
          hero.rightLegPivot.rotation.x,
          -0.45,
          12,
          dt
        );
        hero.leftArmPivot.rotation.x = THREE.MathUtils.damp(
          hero.leftArmPivot.rotation.x,
          -0.9,
          12,
          dt
        );
        hero.rightArmPivot.rotation.x = THREE.MathUtils.damp(
          hero.rightArmPivot.rotation.x,
          -0.9,
          12,
          dt
        );
      } else if (moveSpeed > 0.35 && phase !== 'whisper_cutscene' && phase !== 'riddle') {
        const amp = Math.min(0.82, moveSpeed * 0.11);
        const swing = Math.sin(state.runPhase) * amp;
        hero.leftLegPivot.rotation.x = swing;
        hero.rightLegPivot.rotation.x = -swing;
        hero.leftArmPivot.rotation.x = -swing * 0.9;
        hero.rightArmPivot.rotation.x = swing * 0.9;
        hero.bodyPivot.position.y = (0.88 + Math.abs(Math.sin(state.runPhase)) * 0.06) * crouchFactor;
      } else {
        hero.leftLegPivot.rotation.x = THREE.MathUtils.damp(hero.leftLegPivot.rotation.x, 0, 10, dt);
        hero.rightLegPivot.rotation.x = THREE.MathUtils.damp(
          hero.rightLegPivot.rotation.x,
          0,
          10,
          dt
        );
        hero.leftArmPivot.rotation.x = THREE.MathUtils.damp(hero.leftArmPivot.rotation.x, 0, 10, dt);
        hero.rightArmPivot.rotation.x = THREE.MathUtils.damp(
          hero.rightArmPivot.rotation.x,
          0,
          10,
          dt
        );
        hero.bodyPivot.position.y = 0.88 * crouchFactor + Math.sin(elapsed * 2.5) * 0.015;
      }
      animateHeroJoints(
        hero,
        inAir
          ? 'jump'
          : moveSpeed > 0.35 && phase !== 'whisper_cutscene' && phase !== 'riddle'
          ? state.dashTimer > 0
            ? 'run'
            : 'walk'
          : 'idle',
        state.runPhase
      );

      hero.contactShadow.position.y = -state.py + 0.025;
      const shScale = Math.max(0.55, 1 - state.py * 0.18);
      hero.contactShadow.scale.setScalar(shScale);

      // 21. Glowing 3D Golden Arrow
      if (phase === 'find_oqsoqol' || (phase === 'parol_chase' && !state.chestOpened)) {
        goldenArrow.visible = true;
        const targetPos = phase === 'find_oqsoqol' ? OQSOQOL_POS : CHEST_POS;
        const arrowX = state.px + Math.sin(state.playerYaw) * 0.3;
        const arrowZ = state.pz + Math.cos(state.playerYaw) * 0.3;
        goldenArrow.position.set(
          arrowX,
          state.py + 2.45 + Math.sin(elapsed * 4.5) * 0.12,
          arrowZ
        );
        goldenArrow.rotation.y = Math.atan2(targetPos.x - state.px, targetPos.z - state.pz);
      } else {
        goldenArrow.visible = false;
      }

      // 22. Spin Collectibles & Emit Tandoor Smoke
      collectiblesState.forEach((item, idx) => {
        if (!item.collected) {
          const mesh = collectibleMeshes[idx];
          mesh.rotation.y = elapsed * 2.4 + idx;
          mesh.position.y = item.y + Math.sin(elapsed * 3.2 + idx) * 0.14;
        }
      });

      state.smokeTimer += dt;
      if (state.smokeTimer > 0.18) {
        state.smokeTimer = 0;
        for (const tp of tandoorPositions) {
          if (Math.abs(state.pz - tp.z) < 28) {
            spawnParticle3D(
              tp.x + (Math.random() - 0.5) * 0.25,
              1.45,
              tp.z + 0.35,
              (Math.random() - 0.5) * 0.35,
              1.1 + Math.random() * 0.5,
              (Math.random() - 0.5) * 0.35,
              0xe2e8f0,
              1.3,
              -0.25,
              1.6
            );
          }
        }
      }

      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vy -= p.gravity * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, 1 - p.life / p.maxLife);
      }

      // 23. 3rd-Person Over-the-Shoulder Camera + Cinematic Orbit Cutscene
      if (phase === 'whisper_cutscene' || phase === 'riddle') {
        const orbitAngle = Math.min(0.65, state.cutsceneTimer * 0.38);
        const midX = (state.px + OQSOQOL_POS.x) * 0.5;
        const midZ = (state.pz + OQSOQOL_POS.z) * 0.5;
        _vCamTarget.set(
          midX - 2.35 * Math.cos(orbitAngle),
          1.72,
          midZ + 2.35 * Math.sin(orbitAngle) + 1.1
        );
        _vLookTarget.set(midX + 0.12, 1.38, midZ);
        camera.fov = THREE.MathUtils.damp(camera.fov, 44, 6, dt);
      } else {
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const distBack = 5.9;
        const shoulderRight = 0.85;
        _vCamTarget.set(
          state.px + sinCam * distBack + cosCam * shoulderRight,
          state.py + 2.65,
          state.pz + cosCam * distBack - sinCam * shoulderRight
        );
        _vCamTarget.x = Math.max(-(VILLAGE_HALF_W - 1.5), Math.min(VILLAGE_HALF_W - 1.5, _vCamTarget.x));
        _vCamTarget.z = Math.max(-421.0, Math.min(14.0, _vCamTarget.z));

        _vLookTarget.set(
          state.px - sinCam * 2.1 + cosCam * 0.35,
          state.py + 1.45,
          state.pz - cosCam * 2.1 - sinCam * 0.35
        );
        const targetFov = state.dashTimer > 0 ? 66 : 58;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 8, dt);
      }

      camera.updateProjectionMatrix();
      state.camPos.x = THREE.MathUtils.damp(state.camPos.x, _vCamTarget.x, 9, dt);
      state.camPos.y = THREE.MathUtils.damp(state.camPos.y, _vCamTarget.y, 9, dt);
      state.camPos.z = THREE.MathUtils.damp(state.camPos.z, _vCamTarget.z, 9, dt);

      state.camLook.x = THREE.MathUtils.damp(state.camLook.x, _vLookTarget.x, 11, dt);
      state.camLook.y = THREE.MathUtils.damp(state.camLook.y, _vLookTarget.y, 11, dt);
      state.camLook.z = THREE.MathUtils.damp(state.camLook.z, _vLookTarget.z, 11, dt);

      if (state.shake > 0.005) {
        camera.position.set(
          state.camPos.x + (Math.random() - 0.5) * state.shake,
          state.camPos.y + (Math.random() - 0.5) * state.shake,
          state.camPos.z
        );
        state.shake *= Math.pow(0.05, dt);
      } else {
        state.shake = 0;
        camera.position.copy(state.camPos);
      }
      camera.lookAt(state.camLook);

      sunLight.position.set(state.px + 14, 26, state.pz + 16);
      sunLight.target.position.set(state.px, 0, state.pz - 4);
      sunLight.target.updateMatrixWorld();

      // 24. Project 3D Bubbles to 2D Screen Overlay
      overlayTick += dt;
      if (overlayTick > 0.05) {
        overlayTick = 0;
        const viewW = container.clientWidth;
        const viewH = container.clientHeight;

        if (phase === 'whisper_cutscene' && state.cutsceneTimer > 0.5) {
          _vA.set(OQSOQOL_POS.x, 2.35, OQSOQOL_POS.z);
          _vA.project(camera);
          const chars = Math.floor(Math.max(0, state.cutsceneTimer - 0.65) * 44);
          setWhisperOverlay({
            x: (_vA.x * 0.5 + 0.5) * viewW,
            y: (-_vA.y * 0.5 + 0.5) * viewH,
            visible: _vA.z < 1 && chars > 0,
            text: WHISPER_FULL_TEXT.slice(0, chars),
          });
        } else {
          setWhisperOverlay((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        }

        if (phase === 'parol_chase' && chasers.length > 0) {
          const nextOverlays: ChaserBubbleOverlay[] = chasers.map((ch) => {
            _vB.set(ch.x, 2.05, ch.z);
            _vB.project(camera);
            const sx = (_vB.x * 0.5 + 0.5) * viewW;
            const sy = (-_vB.y * 0.5 + 0.5) * viewH;
            const visible =
              _vB.z > 0 && _vB.z < 1 && sx > 20 && sx < viewW - 20 && sy > 20 && sy < viewH - 20;
            return {
              id: ch.id,
              x: sx,
              y: sy,
              visible,
              aiState: ch.aiState,
              text: ch.shoutText,
            };
          });
          setChaserOverlays(nextOverlays);
        } else {
          setChaserOverlays((prev) => (prev.length > 0 ? [] : prev));
        }
      }

      // 25. 8D Spatial Audio Bed + 7D Sensory Overlay + Cinematic Post-Processing Render
      const dashAmt = state.dashTimer > 0 ? Math.min(1, state.dashTimer / 0.68) : 0;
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

      let nearestCanalZ = CANALS_3D[0].z;
      let nearestCanalDist = Infinity;
      for (const c of CANALS_3D) {
        const d = Math.abs(state.pz - c.z);
        if (d < nearestCanalDist) {
          nearestCanalDist = d;
          nearestCanalZ = c.z;
        }
      }
      const waterSp = computeStereoSpatial(
        state.camPos.x,
        state.camPos.z,
        state.camLook.x,
        state.camLook.z,
        state.px + 5,
        nearestCanalZ
      );
      const waterGain = Math.max(0, 0.11 * (1 - nearestCanalDist / 26));
      const windGain = state.dashTimer > 0 ? 0.13 : moveSpeed > 5.8 ? 0.045 : 0;
      const musicSp = computeStereoSpatial(
        state.camPos.x,
        state.camPos.z,
        state.camLook.x,
        state.camLook.z,
        CHEST_POS.x,
        CHEST_POS.z
      );
      const musicGain =
        phase === 'parol_chase' ? Math.max(0.008, 0.032 / (1 + musicSp.distance * 0.02)) : 0.006;

      ambient8D.update({
        muted: isMuted,
        waterPan: waterSp.pan,
        waterGain,
        windGain,
        windPan: 0,
        musicPan: musicSp.pan,
        musicGain,
      });

      composer.setEffects(dashAmt, 0);
      composer.render();
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    // 25. Clean Resource Disposal
    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      controlsRef.current = null;
      appearanceSyncRef.current = null;
      resetWorldRef.current = null;

      ambient8D.dispose();
      sunbeams.dispose();
      composer.dispose();

      if (loadedAvatarTex) loadedAvatarTex.dispose();
      nursuxSignTextures.forEach((t) => t.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      envRT.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [controlsRef]);

  return (
    <div className="relative w-full h-full min-h-[340px] overflow-hidden bg-amber-950/40 select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <SensoryOverlay7D dashIntensity={dashFx} splashIntensity={splashFx} />

      {whisperOverlay.visible && (
        <div
          style={{
            left: `${whisperOverlay.x}px`,
            top: `${whisperOverlay.y}px`,
            transform: 'translate(-50%, -100%)',
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
          }}
          className="pointer-events-none absolute z-10 max-w-[290px] rounded-2xl border-2 border-amber-400 px-3.5 py-2 text-center shadow-xl"
        >
          <p className="text-[11px] font-bold leading-snug text-amber-200">{whisperOverlay.text}</p>
        </div>
      )}

      {chaserOverlays.map(
        (b) =>
          b.visible && (
            <div
              key={b.id}
              style={{
                left: `${b.x}px`,
                top: `${b.y}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="pointer-events-none absolute z-10 flex flex-col items-center gap-1"
            >
              {(b.aiState === 'searching' || b.aiState === 'walking_away') && (
                <div
                  style={{ backgroundColor: 'rgba(245, 158, 11, 0.96)' }}
                  className="w-7 h-7 rounded-full border-2 border-amber-100 text-slate-950 font-black text-base flex items-center justify-center shadow-lg"
                >
                  ?
                </div>
              )}
              {b.aiState === 'respotting' && (
                <div
                  style={{ backgroundColor: 'rgba(220, 38, 38, 0.98)' }}
                  className="w-8 h-8 rounded-full border-2 border-rose-200 text-white font-black text-lg flex items-center justify-center shadow-lg"
                >
                  !
                </div>
              )}
              <div
                style={{
                  backgroundColor:
                    b.aiState === 'respotting'
                      ? 'rgba(185, 28, 28, 0.95)'
                      : b.aiState === 'searching' || b.aiState === 'walking_away'
                      ? 'rgba(120, 53, 15, 0.94)'
                      : 'rgba(15, 23, 42, 0.92)',
                }}
                className="max-w-[190px] rounded-xl border border-amber-300/60 px-2.5 py-1 text-[10px] font-extrabold text-amber-100 text-center shadow-md"
              >
                {b.text}
              </div>
            </div>
          )
      )}

      <div
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.82)' }}
        className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-amber-400/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
      >
        3D Kamera: Sichqoncha bilan suring yoki Q / E
      </div>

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
