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
} from 'lucide-react';
import { Gender, Outfit } from '../game/types';
import { Lang } from '../data/districtsData';
import { createProceduralTextures } from './textures';
import { animateHeroJoints, createHero3D } from './models';
import { createMovingUzbekCar3D } from './uzlandProps';
import { playSound } from '../game/sound';
import { triggerHaptic } from '../game/haptics';
import { disposeObject3D } from '../components/3d/disposal';
import { HUD } from '../components/ui/HUD';
import { RomankaTandoorModal } from '../components/minigames/RomankaTandoorModal';
import { MendeleevSprintModal } from '../components/minigames/MendeleevSprintModal';

interface DangaraStage7ViewProps {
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

function makeBillboardTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  titleHex = '#fef08a'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = titleHex;
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, c.width / 2, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(subtitle, c.width / 2, 184);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const DangaraStage7View: React.FC<DangaraStage7ViewProps> = ({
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

  const [distanceLeft, setDistanceLeft] = useState(440);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [roadCoins, setRoadCoins] = useState(0);
  const [landmarkLabel, setLandmarkLabel] = useState(
    lang === 'uz' ? 'Qo‘qon chiqishi → Universitet' : 'Kokand Exit → University'
  );
  const [atCrossroads, setAtCrossroads] = useState(false);
  const [nearRomanka, setNearRomanka] = useState(false);
  const [showRomankaModal, setShowRomankaModal] = useState(false);
  const [romankaDone, setRomankaDone] = useState(false);

  const romankaPausedRef = useRef(false);
  const romankaDoneRef = useRef(false);
  const romankaDismissedStopRef = useRef(false);
  romankaPausedRef.current = showRomankaModal;
  romankaDoneRef.current = romankaDone;

  // Challenge B: Crossroads Tourist Guide Riddle & Left Turn Barrier
  const [showTouristModal, setShowTouristModal] = useState(false);
  const [touristSolved, setTouristSolved] = useState(false);
  const [touristFeedback, setTouristFeedback] = useState<string | null>(null);
  const touristPausedRef = useRef(false);
  const touristSolvedRef = useRef(false);
  const touristDismissedRef = useRef(false);
  touristPausedRef.current = showTouristModal;
  touristSolvedRef.current = touristSolved;

  // Mendeleev School 100m Sprint Race
  const [showSprintModal, setShowSprintModal] = useState(false);
  const [sprintWon, setSprintWon] = useState(false);
  const [nearStadium, setNearStadium] = useState(false);
  const sprintPausedRef = useRef(false);
  const sprintWonRef = useRef(false);
  const sprintDismissedRef = useRef(false);
  sprintPausedRef.current = showSprintModal;
  sprintWonRef.current = sprintWon;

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
    scene.fog = new THREE.Fog(0x6da3c9, 85, 230);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 220);

    const hemi = new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.45);
    sun.position.set(22, 34, 24);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    const textures = createProceduralTextures(isSoftwareGl ? 1 : 4);
    const signTextures: THREE.CanvasTexture[] = [];
    const world = new THREE.Group();
    scene.add(world);

    // Materials
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, color: 0x8ab36b, roughness: 0.94 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x242b35, roughness: 0.9 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.65 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xbac4cf, roughness: 0.84 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.2, metalness: 0.72 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.74 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xdcd0b2, roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.28, emissive: 0x78350f, emissiveIntensity: 0.28 });
    const clayMat = new THREE.MeshStandardMaterial({ color: 0x9a4408, roughness: 0.9 });
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x0a7b72, roughness: 0.48 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x215c25, roughness: 0.88 });

    // Terrain & Long Kokand → Dang'ara Highway (z = +20 to -480) + Extended Dang'ara Road to Mendeleev School
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(580, 560), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(-160, -0.04, -220);
    ground.receiveShadow = true;
    world.add(ground);

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 520), asphaltMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0, -230);
    mainRoad.receiveShadow = true;
    world.add(mainRoad);

    // Crossroads LEFT turn road to Dang'ara at z = -430 (extended to Mendeleyev Maktabi)
    const leftTurnRoad = new THREE.Mesh(new THREE.PlaneGeometry(225, 14), asphaltMat);
    leftTurnRoad.rotation.x = -Math.PI / 2;
    leftTurnRoad.position.set(-112.5, 0.01, -430);
    leftTurnRoad.receiveShadow = true;
    world.add(leftTurnRoad);

    // Dashed lane markings along Dang'ara entrance road (-X)
    const leftDashGeo = new THREE.PlaneGeometry(3.8, 0.35);
    leftDashGeo.rotateX(-Math.PI / 2);
    const leftDashes = new THREE.InstancedMesh(leftDashGeo, lineMat, 22);
    const lDummy = new THREE.Object3D();
    for (let i = 0; i < 22; i++) {
      lDummy.position.set(-14 - i * 9.5, 0.025, -430);
      lDummy.updateMatrix();
      leftDashes.setMatrixAt(i, lDummy.matrix);
    }
    leftDashes.instanceMatrix.needsUpdate = true;
    world.add(leftDashes);

    // Dashed lane markings (InstancedMesh = 1 draw call!)
    const dashGeo = new THREE.PlaneGeometry(0.35, 3.8);
    dashGeo.rotateX(-Math.PI / 2);
    const dashes = new THREE.InstancedMesh(dashGeo, lineMat, 48);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 48; i++) {
      dummy.position.set(0, 0.02, -i * 10);
      dummy.updateMatrix();
      dashes.setMatrixAt(i, dummy.matrix);
    }
    dashes.instanceMatrix.needsUpdate = true;
    world.add(dashes);

    // Helper: crisp large roadside billboard
    const addBillboard = (x: number, z: number, l1: string, l2: string, bg: string, border: string, rotY = 0) => {
      const tex = makeBillboardTexture(l1, l2, bg, border);
      signTextures.push(tex);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 2.9, 0.28),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28 })
      );
      board.position.set(x, 4.9, z);
      board.rotation.y = rotY;
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 8), stoneMat);
      postL.position.set(x - Math.cos(rotY) * 3.4, 2.4, z + Math.sin(rotY) * 3.4);
      const postR = postL.clone();
      postR.position.set(x + Math.cos(rotY) * 3.4, 2.4, z - Math.sin(rotY) * 3.4);
      world.add(board, postL, postR);
    };

    // === LANDMARK 1: GRAND "UNIVERSITET" (z = -95) ===
    const uni = new THREE.Group();
    uni.position.set(-20, 0, -95);
    const uniMain = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 11), creamMat);
    uniMain.position.y = 4.75;
    uniMain.castShadow = true;
    const uniGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 5.2, 11.2), glassMat);
    uniGlass.position.y = 5.0;
    const uniRoof = new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.9, 12.2), turqMat);
    uniRoof.position.y = 9.95;
    uni.add(uniMain, uniGlass, uniRoof);
    for (let cx = -7.5; cx <= 7.5; cx += 3) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 9.2, 10), whiteMat);
      col.position.set(cx, 4.6, 6.2);
      uni.add(col);
    }
    world.add(uni);
    addBillboard(-12, -84, '🏛️ QO‘QON UNIVERSITETI', 'Bilim va ma’rifat maskani', '#0f172a', '#38bdf8', 0.35);

    // === LANDMARK 2: "YANGI O‘ZBEKISTON TURAR JOYLARI" (z = -205) ===
    for (let b = 0; b < 3; b++) {
      const tower = new THREE.Group();
      tower.position.set(19 + (b % 2) * 8, 0, -195 - b * 14);
      const body = new THREE.Mesh(new THREE.BoxGeometry(10.5, 14 + b * 2, 8.5), whiteMat);
      body.position.y = (14 + b * 2) / 2;
      body.castShadow = true;
      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(10.7, 10, 6.2), glassMat);
      glassBand.position.y = 7.5;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(11, 0.7, 9), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
      cap.position.y = 14 + b * 2 + 0.35;
      tower.add(body, glassBand, cap);
      world.add(tower);
    }
    addBillboard(12, -184, '🏙️ YANGI O‘ZBEKISTON', 'Zamonaviy turar joylari', '#0c4a6e', '#fbbf24', -0.35);

    // === LANDMARK 3: "ROMANKA SOMSAXONASI" with tandir ovens & aroma steam (z = -315) ===
    const rom = new THREE.Group();
    rom.position.set(-16, 0, -315);
    const rWall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.4, 9), creamMat);
    rWall.position.y = 2.2;
    const rAwning = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.38, 10.6), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }));
    rAwning.position.y = 4.55;
    rom.add(rWall, rAwning);
    for (const tz of [-2.4, 0, 2.4]) {
      const tandir = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.8, 12), clayMat);
      tandir.position.set(7.6, 0.9, tz);
      rom.add(tandir);
    }
    world.add(rom);
    addBillboard(-12, -304, '🥟 ROMANKA SOMSAXONASI', 'Issiq tandir somsasi · Choyxona', '#450a0a', '#fbbf24', 0.32);

    // Aroma steam particles rising from Romanka tandir ovens
    const steamCount = 40;
    const steamPos = new Float32Array(steamCount * 3);
    for (let i = 0; i < steamCount; i++) {
      steamPos[i * 3] = -8.4 + (Math.random() - 0.5) * 2.2;
      steamPos[i * 3 + 1] = 2.0 + Math.random() * 6.5;
      steamPos[i * 3 + 2] = -315 + (Math.random() - 0.5) * 5.0;
    }
    const steamGeo = new THREE.BufferGeometry();
    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
    const steamPts = new THREE.Points(
      steamGeo,
      new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.7, transparent: true, opacity: 0.72, depthWrite: false })
    );
    world.add(steamPts);

    // === LANDMARK 4: MAJOR CROSSROADS ("CHORRAHA") WITH LEFT TURN SIGN TO DANG'ARA (z = -430) ===
    addBillboard(0, -442, '← DANG‘ARA (CHAPGA)', 'Chorrahadan chapga buriling!', '#065f46', '#fde047', 0);

    // Extra roadside directional sign pointing LEFT to "Dang'ara" right beside the turn
    addBillboard(-10.5, -420.5, '← DANG‘ARA', 'Chapga yo‘l', '#047857', '#fef08a', 0.45);

    // Animated foreign tourist looking at a map near the crossroads
    const tourist = new THREE.Group();
    const touristX = -7.2;
    const touristZ = -422;
    tourist.position.set(touristX, 0, touristZ);
    tourist.rotation.y = Math.PI * 0.25;
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.65 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
    const mapMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.88, side: THREE.DoubleSide });

    const tLegL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.28), shortsMat);
    tLegL.position.set(-0.2, 0.45, 0);
    const tLegR = tLegL.clone();
    tLegR.position.x = 0.2;
    const tTorso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.0, 0.44), shirtMat);
    tTorso.position.y = 1.4;
    const tPack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.28), packMat);
    tPack.position.set(0, 1.42, -0.34);

    const tHeadPivot = new THREE.Group();
    tHeadPivot.position.set(0, 2.02, 0);
    const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), skinMat);
    tHead.position.y = 0.22;
    const tHatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 14), hatMat);
    tHatBrim.position.y = 0.44;
    const tHatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.26, 14), hatMat);
    tHatTop.position.y = 0.58;
    const tHatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 }));
    tHatBand.position.y = 0.49;
    tHeadPivot.add(tHead, tHatBrim, tHatTop, tHatBand);

    // Arms holding unfolded map forward
    const tArmL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), shirtMat);
    tArmL.position.set(-0.46, 1.52, 0.24);
    tArmL.rotation.x = -Math.PI * 0.35;
    const tArmR = tArmL.clone();
    tArmR.position.x = 0.46;
    const tMapGroup = new THREE.Group();
    tMapGroup.position.set(0, 1.38, 0.62);
    tMapGroup.rotation.x = -0.7;
    const tMapCenter = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.58), mapMat);
    const tMapStripe = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, side: THREE.DoubleSide })
    );
    tMapStripe.position.set(0, 0.08, 0.01);
    const tMapRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, side: THREE.DoubleSide })
    );
    tMapRoad.position.set(-0.1, 0, 0.015);
    tMapGroup.add(tMapCenter, tMapStripe, tMapRoad);

    // Floating crisp "?" beacon above tourist until riddle is solved
    const tBeacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.7 })
    );
    tBeacon.position.set(0, 3.25, 0);

    tourist.add(tLegL, tLegR, tTorso, tPack, tHeadPivot, tArmL, tArmR, tMapGroup, tBeacon);
    world.add(tourist);

    // Left-turn barrier gate blocking Dang'ara entrance until Challenge B is solved
    const barrierGroup = new THREE.Group();
    barrierGroup.position.set(-10.5, 0, -430);
    const bPost = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), whiteMat);
    bPost.position.set(0, 1.1, -5.8);
    const bPost2 = bPost.clone();
    bPost2.position.z = 5.8;
    const bArmPivot = new THREE.Group();
    bArmPivot.position.set(0, 1.55, -5.8);
    const bArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.34, 11.4),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    bArm.position.set(0, 0, 5.7);
    bArmPivot.add(bArm);
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 1.1), whiteMat);
      stripe.position.set(0, 0, 1.2 + s * 2.2);
      bArmPivot.add(stripe);
    }
    barrierGroup.add(bPost, bPost2, bArmPivot);
    world.add(barrierGroup);

    // === DANG'ARA ENTRANCE LANDMARK 1: "TUYALAR HAYKALLARI" (CAMEL CARAVAN STATUES) ===
    const sandBedMat = new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.94 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb08954, roughness: 0.42, metalness: 0.35 });
    const saddleRedMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.75 });
    const saddleGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.55 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });

    const createCamelStatue = (scale = 1): THREE.Group => {
      const g = new THREE.Group();
      // Stone pedestal
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.65, 1.45), stoneMat);
      plinth.position.y = 0.325;
      plinth.castShadow = true;
      g.add(plinth);
      // 4 sturdy legs
      for (const [lx, lz] of [
        [-0.78, -0.34],
        [-0.78, 0.34],
        [0.78, -0.34],
        [0.78, 0.34],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 1.45, 8), bronzeMat);
        leg.position.set(lx, 1.35, lz);
        leg.castShadow = true;
        g.add(leg);
      }
      // Sculpted torso
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.82, 0.9), bronzeMat);
      body.position.y = 2.25;
      body.castShadow = true;
      g.add(body);
      // Twin Bactrian humps
      for (const hx of [-0.42, 0.42]) {
        const hump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bronzeMat);
        hump.scale.set(1, 1.15, 0.92);
        hump.position.set(hx, 2.86, 0);
        g.add(hump);
      }
      // Ornamental Uzbek saddle rug
      const rug = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 1.02), saddleRedMat);
      rug.position.set(0, 2.52, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 1.06), saddleGoldMat);
      trim.position.set(0, 2.3, 0);
      g.add(rug, trim);
      // Sweeping curved neck & head facing +X (toward approaching players)
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.25, 10), bronzeMat);
      neck.position.set(1.12, 2.8, 0);
      neck.rotation.z = -0.58;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.34), bronzeMat);
      head.position.set(1.66, 3.22, 0);
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.08), bronzeMat);
      earL.position.set(1.44, 3.44, -0.12);
      const earR = earL.clone();
      earR.position.z = 0.12;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.72, 6), bronzeMat);
      tail.position.set(-1.12, 1.98, 0);
      tail.rotation.z = 0.28;
      g.add(neck, head, earL, earR, tail);
      g.scale.setScalar(scale);
      return g;
    };

    // Landscaped camel caravan islands on both sides of the entrance road (x = -31 to -45)
    for (const sideZ of [-440.5, -419.5]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(18, 0.28, 7.6), stoneMat);
      curb.position.set(-37, 0.14, sideZ);
      const sand = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.32, 6.8), sandBedMat);
      sand.position.set(-37, 0.16, sideZ);
      world.add(curb, sand);
      // 3-camel caravan statues marching proudly
      for (let i = 0; i < 3; i++) {
        const camel = createCamelStatue(i === 1 ? 1.15 : 0.96);
        camel.position.set(-31.5 - i * 5.2, 0.3, sideZ + (i % 2 === 0 ? -0.4 : 0.5));
        world.add(camel);
      }
      // Landscaped shrubs around camel plinths
      for (const bx of [-29.2, -39.5, -44.8]) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), bushMat);
        bush.position.set(bx, 0.68, sideZ + (sideZ < -430 ? 2.5 : -2.5));
        world.add(bush);
      }
    }

    // Small landscaped sign introducing the statues
    addBillboard(-34, -445.5, 'TUYALAR HAYKALLARI', 'Dang‘ara karvon ramzi', '#78350f', '#fde68a', 0);

    // === LARGE BRIGHTLY LIT 3D WELCOME ARCH DIRECTLY BEHIND THE CAMEL STATUES (x = -50) ===
    const archX = -50;
    const archGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });
    const archBlueMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.32, metalness: 0.25 });

    // Twin monumental stepped columns
    for (const az of [-438.2, -421.8]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 3.2), stoneMat);
      base.position.set(archX, 0.7, az);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9.6, 2.2), whiteMat);
      pillar.position.set(archX, 5.5, az);
      pillar.castShadow = true;
      const trimBand = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.55, 2.45), turqMat);
      trimBand.position.set(archX, 9.2, az);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 2.7), saddleGoldMat);
      cap.position.set(archX, 10.65, az);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), archGlowMat);
      lamp.position.set(archX, 11.45, az);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.38, 7.6, 0.2), archGlowMat);
      strip.position.set(archX + 0.05, 5.6, az + (az < -430 ? 1.08 : -1.08));
      world.add(base, pillar, trimBand, cap, lamp, strip);
    }

    // Grand top monument beam & golden-trimmed crown
    const mainArchBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 19.6), archBlueMat);
    mainArchBeam.position.set(archX, 9.6, -430);
    mainArchBeam.castShadow = true;
    const goldTopTrim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.48, 20.2), archGlowMat);
    goldTopTrim.position.set(archX, 11.6, -430);
    const goldBotTrim = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.42, 20.0), archGlowMat);
    goldBotTrim.position.set(archX, 7.65, -430);
    const domeCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 3.6, 1.5, 8),
      turqMat
    );
    domeCap.position.set(archX, 12.5, -430);
    world.add(mainArchBeam, goldTopTrim, goldBotTrim, domeCap);

    // Huge bright bold monument sign texture clearly visible straight behind the camel statues
    const welcomeCanvas = document.createElement('canvas');
    welcomeCanvas.width = 1408;
    welcomeCanvas.height = 320;
    const wctx = welcomeCanvas.getContext('2d');
    if (wctx) {
      wctx.fillStyle = '#082f49';
      wctx.fillRect(0, 0, welcomeCanvas.width, welcomeCanvas.height);
      wctx.strokeStyle = '#fde047';
      wctx.lineWidth = 18;
      wctx.strokeRect(12, 12, welcomeCanvas.width - 24, welcomeCanvas.height - 24);
      wctx.fillStyle = '#fef08a';
      wctx.font = 'bold 84px sans-serif';
      wctx.textAlign = 'center';
      wctx.fillText("DANG'ARA TUMANIGA", welcomeCanvas.width / 2, 134);
      wctx.fillStyle = '#ffffff';
      wctx.font = 'bold 92px sans-serif';
      wctx.fillText('XUSH KELIBSIZ!', welcomeCanvas.width / 2, 250);
    }
    const welcomeTex = new THREE.CanvasTexture(welcomeCanvas);
    welcomeTex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(welcomeTex);
    const welcomeSignMat = new THREE.MeshStandardMaterial({
      map: welcomeTex,
      emissiveMap: welcomeTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.42,
      roughness: 0.25,
    });
    const welcomeBoard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.25, 17.6), welcomeSignMat);
    welcomeBoard.position.set(archX + 1.24, 9.6, -430);
    const welcomeBoardBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.25, 17.6), welcomeSignMat);
    welcomeBoardBack.position.set(archX - 1.24, 9.6, -430);
    world.add(welcomeBoard, welcomeBoardBack);

    // Warm spotlight illuminating the camel statues and welcome arch
    const archSpot = new THREE.PointLight(0xfff1a8, 12, 42, 1.4);
    archSpot.position.set(archX + 5, 10.5, -430);
    world.add(archSpot);

    // === DANG'ARA ENTRANCE LANDMARK 2: "MASTONA AVTOZAPCHAST BOZORI" (x = -86 to -114) ===
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
    const stallColors = [0x0284c7, 0xb91c1c, 0x059669, 0xd97706];
    const tireGeo = new THREE.TorusGeometry(0.46, 0.2, 8, 16);
    const rimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12);
    rimGeo.rotateX(Math.PI / 2);

    // Big prominent Mastona market signboards on both sides
    addBillboard(-84, -441.5, 'MASTONA', 'Avtozapchast Bozori', '#1e1b4b', '#38bdf8', Math.PI / 2);
    addBillboard(-102, -418.5, 'MASTONA', 'Avtozapchast Bozori', '#1e1b4b', '#fbbf24', Math.PI / 2);

    // Shop stalls, spare tire displays & parked cars along both market sides
    for (let s = 0; s < 4; s++) {
      const sx = -86 - s * 7.8;
      for (const side of [-1, 1]) {
        const sz = -430 + side * 12.6;
        const stall = new THREE.Group();
        stall.position.set(sx, 0, sz);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 4.8), creamMat);
        wall.position.y = 1.7;
        wall.castShadow = true;
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(6.9, 0.36, 6.2),
          new THREE.MeshStandardMaterial({ color: stallColors[(s + (side > 0 ? 1 : 0)) % stallColors.length], roughness: 0.55 })
        );
        awning.position.set(0, 3.55, -side * 0.55);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.0, 0.8), stoneMat);
        counter.position.set(0, 0.5, -side * 2.3);
        stall.add(wall, awning, counter);

        // Spare tire stack display outside each stall
        for (let tStack = 0; tStack < 3; tStack++) {
          const tire = new THREE.Mesh(tireGeo, rubberMat);
          tire.rotation.x = Math.PI / 2;
          tire.position.set(-2.0 + tStack * 0.04, 0.24 + tStack * 0.34, -side * 3.25);
          stall.add(tire);
        }
        const uprightTire = new THREE.Mesh(tireGeo, rubberMat);
        uprightTire.position.set(1.8, 0.58, -side * 3.25);
        const uprightRim = new THREE.Mesh(rimGeo, rimMat);
        uprightRim.position.set(1.8, 0.58, -side * 3.25);
        stall.add(uprightTire, uprightRim);

        world.add(stall);
      }
    }

    // Parked cars neatly lined up near Mastona Auto Parts Market
    const parkedConfigs = [
      { x: -88, z: -437.4, color: 0xf8fafc },
      { x: -99, z: -437.4, color: 0x1d4ed8 },
      { x: -110, z: -437.4, color: 0xdc2626 },
      { x: -94, z: -422.6, color: 0x334155 },
      { x: -106, z: -422.6, color: 0x059669 },
    ];
    for (const pc of parkedConfigs) {
      const car = createMovingUzbekCar3D(pc.color);
      car.position.set(pc.x, 0.02, pc.z);
      car.rotation.y = Math.PI / 2;
      world.add(car);
    }

    // Walking NPCs shopping at Mastona Avtozapchast Bozori
    const marketNpcs: Array<{
      group: THREE.Group;
      minX: number;
      maxX: number;
      speed: number;
      dir: number;
    }> = [];
    const npcColors = [0x0ea5e9, 0xe11d48, 0x10b981, 0xf59e0b, 0x8b5cf6];
    for (let i = 0; i < 5; i++) {
      const ng = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: npcColors[i], roughness: 0.72 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.78, 0.28), legMat);
      legs.position.y = 0.39;
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.34), bodyMat);
      torso.position.y = 1.15;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skinMat);
      head.position.y = 1.78;
      const doppi = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 })
      );
      doppi.position.y = 1.98;
      ng.add(legs, torso, head, doppi);
      const nz = i % 2 === 0 ? -439.1 : -420.9;
      const startX = -84 - i * 6.2;
      ng.position.set(startX, 0, nz);
      world.add(ng);
      marketNpcs.push({
        group: ng,
        minX: -113,
        maxX: -82,
        speed: 1.6 + (i % 3) * 0.45,
        dir: i % 2 === 0 ? -1 : 1,
      });
    }

    // === DANG'ARA LANDMARK 3: "MENDELEYEV MAKTABI" & OUTDOOR RUNNING TRACK STADIUM (x = -142..-174) ===
    const schoolGroup = new THREE.Group();
    schoolGroup.position.set(-156, 0, -445);

    const schMain = new THREE.Mesh(new THREE.BoxGeometry(28, 9.6, 10.5), whiteMat);
    schMain.position.y = 4.8;
    schMain.castShadow = true;
    const schGlass = new THREE.Mesh(new THREE.BoxGeometry(10, 6.2, 10.8), glassMat);
    schGlass.position.y = 4.2;
    const schRoof = new THREE.Mesh(new THREE.BoxGeometry(29.5, 0.85, 11.8), archBlueMat);
    schRoof.position.y = 10.0;
    schoolGroup.add(schMain, schGlass, schRoof);

    // School entrance portico columns
    for (const cx of [-4.2, -1.4, 1.4, 4.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.4, 10), creamMat);
      col.position.set(cx, 2.2, 5.9);
      schoolGroup.add(col);
    }
    const portico = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 2.8), turqMat);
    portico.position.set(0, 4.5, 6.2);
    schoolGroup.add(portico);

    // Periodic Table wall mural canvas texture
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 512;
    pCanvas.height = 320;
    const pctx = pCanvas.getContext('2d');
    if (pctx) {
      pctx.fillStyle = '#0f172a';
      pctx.fillRect(0, 0, 512, 320);
      pctx.strokeStyle = '#38bdf8';
      pctx.lineWidth = 8;
      pctx.strokeRect(4, 4, 504, 312);
      pctx.fillStyle = '#fde047';
      pctx.font = 'bold 26px sans-serif';
      pctx.textAlign = 'center';
      pctx.fillText('DAVRIY JADVAL', 256, 36);
      const elems = [
        ['H', '#ef4444'], ['He', '#a855f7'], ['Li', '#f97316'], ['Be', '#eab308'], ['B', '#22c55e'], ['C', '#06b6d4'],
        ['N', '#3b82f6'], ['O', '#ef4444'], ['F', '#84cc16'], ['Ne', '#a855f7'], ['Na', '#f97316'], ['Mg', '#eab308'],
        ['Al', '#14b8a6'], ['Si', '#22c55e'], ['P', '#06b6d4'], ['S', '#eab308'], ['Cl', '#84cc16'], ['Ar', '#a855f7'],
        ['Fe', '#64748b'], ['Cu', '#d97706'], ['Zn', '#0ea5e9'], ['Ag', '#94a3b8'], ['Au', '#facc15'], ['Pt', '#cbd5e1'],
      ];
      elems.forEach(([sym, col], idx) => {
        const r = Math.floor(idx / 6);
        const c = idx % 6;
        const bx = 26 + c * 78;
        const by = 52 + r * 62;
        pctx.fillStyle = col;
        pctx.fillRect(bx, by, 68, 52);
        pctx.fillStyle = '#0f172a';
        pctx.font = 'bold 28px sans-serif';
        pctx.fillText(sym, bx + 34, by + 36);
      });
    }
    const pTex = new THREE.CanvasTexture(pCanvas);
    pTex.colorSpace = THREE.SRGBColorSpace;
    signTextures.push(pTex);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.35 });
    const muralL = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.8, 0.2), pMat);
    muralL.position.set(-9.6, 4.8, 5.38);
    const muralR = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.8, 0.2), pMat);
    muralR.position.set(9.6, 4.8, 5.38);
    schoolGroup.add(muralL, muralR);

    // Huge bold rooftop school sign: "MENDELEYEV MAKTABI"
    const schSignTex = makeBillboardTexture('MENDELEYEV MAKTABI', 'Kimyo va Sport Maskani', '#082f49', '#fde047');
    signTextures.push(schSignTex);
    const schSign = new THREE.Mesh(
      new THREE.BoxGeometry(18.5, 3.2, 0.35),
      new THREE.MeshStandardMaterial({ map: schSignTex, emissiveMap: schSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.35, roughness: 0.25 })
    );
    schSign.position.set(0, 12.1, 4.8);
    schoolGroup.add(schSign);
    world.add(schoolGroup);

    // Outdoor Running Track Stadium across the road in front of Mendeleev School (z = -414)
    const stadium = new THREE.Group();
    stadium.position.set(-156, 0, -414);
    const trackMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.9 });
    const trackBase = new THREE.Mesh(new THREE.BoxGeometry(34, 0.08, 12), trackMat);
    trackBase.position.y = 0.04;
    stadium.add(trackBase);
    // White lane lines
    for (const lz of [-5.2, -2.6, 0, 2.6, 5.2]) {
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(32.5, 0.16), lineMat);
      lane.rotation.x = -Math.PI / 2;
      lane.position.set(0, 0.09, lz);
      stadium.add(lane);
    }
    // Start & Finish lines
    for (const lx of [-14.5, 14.5]) {
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 11.4), whiteMat);
      sf.rotation.x = -Math.PI / 2;
      sf.position.set(lx, 0.095, 0);
      stadium.add(sf);
    }
    // Spectator bleachers behind track
    for (let step = 0; step < 3; step++) {
      const bleacher = new THREE.Mesh(new THREE.BoxGeometry(26, 0.7, 1.3), stoneMat);
      bleacher.position.set(0, 0.35 + step * 0.65, 7.6 + step * 1.15);
      stadium.add(bleacher);
    }
    // Stadium corner flagpoles
    for (const fx of [-16.2, 16.2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 7.5, 8), rimMat);
      pole.position.set(fx, 3.75, -5.8);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.08), saddleGoldMat);
      flag.position.set(fx + 0.9, 6.9, -5.8);
      stadium.add(pole, flag);
    }
    world.add(stadium);

    // Instanced roadside trees along full route (2 draw calls!)
    const treeCount = 44;
    const tTrunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.5, 7);
    const tCrownGeo = new THREE.DodecahedronGeometry(1.8, 1);
    const trunks = new THREE.InstancedMesh(tTrunkGeo, woodMat, treeCount);
    const crowns = new THREE.InstancedMesh(tCrownGeo, leafMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tz = -12 - Math.floor(i / 2) * 19;
      dummy.position.set(side * 10.5, 1.25, tz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(side * 10.5, 3.6, tz);
      dummy.scale.setScalar(0.9 + (i % 3) * 0.14);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    world.add(trunks, crowns);

    // Spinning collectible GOLD COINS lined along the scenic road (+15 coins each!)
    const coinGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.16, 16);
    coinGeo.rotateX(Math.PI / 2);
    const coinsList: Array<{ mesh: THREE.Mesh; collected: boolean; x: number; z: number }> = [];
    for (let i = 0; i < 28; i++) {
      const cz = -16 - i * 14.5;
      const cx = i % 3 === 0 ? 0 : i % 3 === 1 ? -2.6 : 2.6;
      const cm = new THREE.Mesh(coinGeo, goldMat);
      cm.position.set(cx, 1.35, cz);
      world.add(cm);
      coinsList.push({ mesh: cm, collected: false, x: cx, z: cz });
    }
    // Spinning collectible GOLD COINS along the Dang'ara entrance road (-X past camels, arch, Mastona & Mendeleyev!)
    for (let i = 0; i < 16; i++) {
      const cx = -18 - i * 8.6;
      const cz = -430 + (i % 3 === 0 ? 0 : i % 3 === 1 ? -2.4 : 2.4);
      const cm = new THREE.Mesh(coinGeo, goldMat);
      cm.position.set(cx, 1.35, cz);
      world.add(cm);
      coinsList.push({ mesh: cm, collected: false, x: cx, z: cz });
    }

    // Moving Uzbek traffic cars
    const cars = [
      { mesh: createMovingUzbekCar3D(0xf8fafc), laneX: 3.4, z: -60, speed: 12 },
      { mesh: createMovingUzbekCar3D(0x0284c7), laneX: 3.4, z: -220, speed: 10 },
      { mesh: createMovingUzbekCar3D(0xb91c1c), laneX: -3.4, z: -340, speed: -9 },
    ];
    cars.forEach((c) => {
      c.mesh.position.set(c.laneX, 0.02, c.z);
      world.add(c.mesh);
    });

    // Player Hero
    const hero = createHero3D(textures);
    hero.root.rotation.y = Math.PI;
    world.add(hero.root);

    let px = 0;
    let pz = 0;
    let vel = 0;
    let yaw = Math.PI;
    let walkPhase = 0;
    let completed = false;
    let localRoadCoins = 0;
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
      if (disposed || completed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001));
      const t = (now - start) * 0.001;
      prev = now;

      const k = keysRef.current;
      const inRomankaZone = pz < -298 && pz > -332;
      if (!inRomankaZone) {
        romankaDismissedStopRef.current = false;
      }

      const anyPaused =
        romankaPausedRef.current || touristPausedRef.current || sprintPausedRef.current;

      if (anyPaused) {
        vel = 0;
      } else if (k.fwd) {
        // Forward acceleration & smooth BRAKE / REVERSE on Down / S!
        vel = Math.min(9.5, vel + dt * 16);
      } else if (k.back) {
        vel = Math.max(-5.8, vel - dt * 18); // brake & smooth reverse
      } else {
        vel *= Math.pow(0.08, dt);
      }

      // Challenge A: Open Romanka Somsaxonasi modal when the player stops near it
      if (
        inRomankaZone &&
        !romankaDoneRef.current &&
        !anyPaused &&
        !romankaDismissedStopRef.current &&
        !k.fwd &&
        !k.back &&
        Math.abs(vel) < 0.7
      ) {
        vel = 0;
        romankaPausedRef.current = true;
        keysRef.current = { fwd: false, back: false, left: false, right: false };
        setShowRomankaModal(true);
      }

      const steer = anyPaused ? 0 : (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const nearTurn = pz < -412 && pz > -448;
      const distTourist = Math.hypot(px - touristX, pz - touristZ);

      if (distTourist > 13) {
        touristDismissedRef.current = false;
      }

      // Challenge B: Open Tourist Guide Riddle when approaching the tourist at Chorraha
      if (
        distTourist < 9.5 &&
        !touristSolvedRef.current &&
        !anyPaused &&
        !touristDismissedRef.current
      ) {
        vel = 0;
        touristPausedRef.current = true;
        keysRef.current = { fwd: false, back: false, left: false, right: false };
        setTouristFeedback(null);
        setShowTouristModal(true);
      }

      // Mendeleev School 100m Sprint trigger
      const inStadiumZone = px < -134 && pz < -412 && pz > -448;
      if (!inStadiumZone) {
        sprintDismissedRef.current = false;
      }
      if (
        inStadiumZone &&
        !sprintWonRef.current &&
        !anyPaused &&
        !sprintDismissedRef.current
      ) {
        vel = 0;
        sprintPausedRef.current = true;
        keysRef.current = { fwd: false, back: false, left: false, right: false };
        setShowSprintModal(true);
      }

      const onDangaraRoad = px < -10 && pz < -412 && pz > -448;
      if (onDangaraRoad && touristSolvedRef.current && !anyPaused) {
        // Drive smoothly along the Dang'ara entrance road (-X) using Forward (W/↑) or Left (A/←)
        const fwdInput = k.fwd || k.left ? 1 : k.back ? -1 : 0;
        if (fwdInput > 0) vel = Math.min(11.0, vel + dt * 16);
        else if (fwdInput < 0) vel = Math.max(-6.5, vel - dt * 18);
        else vel *= Math.pow(0.08, dt);
        px -= vel * dt;
        px = Math.max(-170, Math.min(5.4, px));
        // Subtle Z lane weaving on Right/Left inside the road
        const sideZ = (k.right ? -1 : 0) * dt * 4.5;
        pz = Math.max(-436, Math.min(-424, pz + sideZ));
        yaw = vel < -0.5 ? Math.PI / 2 : -Math.PI / 2;
      } else if (nearTurn && k.left && !anyPaused) {
        if (touristSolvedRef.current) {
          px -= dt * 11.5;
          yaw = -Math.PI / 2;
        } else {
          // Blocked by barrier until the tourist's riddle is answered
          px = Math.max(-8.2, px - dt * 8.0);
          yaw = -Math.PI / 2;
        }
      } else {
        pz -= vel * dt;
        px += steer * dt * 6.5;
        const maxLeft = nearTurn ? (touristSolvedRef.current ? -170 : -8.2) : -5.4;
        px = Math.max(maxLeft, Math.min(5.4, px));
        pz = Math.max(-445, Math.min(8, pz));
        yaw = vel < -0.5 ? 0 : Math.PI - steer * 0.25;
      }

      // Animate tourist looking at map & beacon bobbing
      tHeadPivot.rotation.y = Math.sin(t * 1.4) * 0.38;
      tHeadPivot.rotation.x = 0.25 + Math.sin(t * 2.1) * 0.08;
      tMapGroup.position.y = 1.38 + Math.sin(t * 2.1) * 0.03;
      tBeacon.visible = !touristSolvedRef.current;
      tBeacon.rotation.y = t * 2.2;
      tBeacon.position.y = 3.25 + Math.sin(t * 3.0) * 0.2;

      // Smoothly lift LEFT turn barrier arm when Challenge B is solved
      const targetArmAngle = touristSolvedRef.current ? -1.42 : 0;
      bArmPivot.rotation.x += (targetArmAngle - bArmPivot.rotation.x) * Math.min(1, dt * 4.5);

      hero.root.position.set(px, 0, pz);
      hero.root.rotation.y = yaw;
      const moveMag = Math.abs(vel) + Math.abs(steer * 2);
      walkPhase += dt * Math.abs(vel || steer * 4) * 1.9;
      const swing = moveMag > 0.25 ? Math.sin(walkPhase) * Math.min(0.65, moveMag * 0.09) : 0;
      hero.leftLegPivot.rotation.x = swing;
      hero.rightLegPivot.rotation.x = -swing;
      hero.leftArmPivot.rotation.x = -swing * 0.8;
      hero.rightArmPivot.rotation.x = swing * 0.8;
      animateHeroJoints(hero, moveMag > 6 ? 'run' : moveMag > 0.25 ? 'walk' : 'idle', walkPhase);

      // Animate coins & collect
      for (const c of coinsList) {
        if (c.collected) continue;
        c.mesh.rotation.y = t * 2.8;
        if (Math.hypot(px - c.x, pz - c.z) < 2.1) {
          c.collected = true;
          c.mesh.visible = false;
          localRoadCoins += 15;
          cbRef.current.onCoinsDelta(15);
          playSound('coin', cbRef.current.muted);
          triggerHaptic('coin');
        }
      }

      // Animate steam plumes at Romanka Somsaxonasi
      const sp = steamGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = sp.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        arr[i * 3 + 1] += dt * 1.8;
        if (arr[i * 3 + 1] > 8.6) arr[i * 3 + 1] = 2.0;
      }
      sp.needsUpdate = true;

      // Animate traffic cars
      for (const c of cars) {
        c.z += c.speed * dt;
        if (c.z > 20) c.z = -420;
        if (c.z < -420) c.z = 20;
        c.mesh.position.z = c.z;
      }

      // Animate walking NPCs at Mastona Avtozapchast Bozori
      for (const npc of marketNpcs) {
        npc.group.position.x += npc.dir * npc.speed * dt;
        if (npc.group.position.x < npc.minX) npc.dir = 1;
        if (npc.group.position.x > npc.maxX) npc.dir = -1;
        npc.group.rotation.y = npc.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        npc.group.position.y = Math.abs(Math.sin(t * 6 + npc.speed)) * 0.06;
      }

      // Follow camera smoothly transitions to frame the Dang'ara entrance arch & market
      if (px < -10) {
        camera.position.lerp(
          new THREE.Vector3(px + 13.5, 5.8, pz + 3.2),
          dt * 4.5
        );
        camera.lookAt(px - 22, 3.2, -430);
      } else {
        camera.position.lerp(
          new THREE.Vector3(px * 0.65, 5.2, pz + 11.5),
          dt * 5.0
        );
        camera.lookAt(px * 0.5, 2.0, pz - 12);
      }

      renderer.render(scene, camera);

      if (now - lastHud > 120) {
        lastHud = now;
        const dist = px < -10 ? Math.max(0, Math.round(156 + px)) : Math.max(0, Math.round(430 + pz + 146));
        setDistanceLeft(dist);
        setSpeedKmh(Math.round(Math.abs(vel) * 3.6));
        setRoadCoins(localRoadCoins);
        setAtCrossroads(nearTurn && px >= -12);
        setNearRomanka(inRomankaZone);
        setNearStadium(inStadiumZone);
        if (px < -126) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🏫 Mendeleyev Maktabi · 100m Yugurish Stadioni'
              : '🏫 Mendeleev School · 100m Running Track Stadium'
          );
        } else if (px < -72) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🔧 Mastona Avtozapchast Bozori'
              : '🔧 Mastona Auto Parts Market'
          );
        } else if (px < -20) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? "🐫 Tuyalar Haykallari · DANG'ARA TUMANIGA XUSH KELIBSIZ!"
              : '🐫 Camel Caravan Statues · Welcome to Dangara!'
          );
        } else if (nearTurn) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '← CHORRAHA: Chapga (A / ←) Dang‘araga buriling!'
              : '← CROSSROADS: Turn LEFT (A / ←) for Dangara!'
          );
        } else if (pz < -270) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🥟 Romanka Somsaxonasi · Chorrahaga yaqinlashmoqdasiz'
              : '🥟 Romanka Somsa House · Approaching Crossroads'
          );
        } else if (pz < -150) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🏙️ Yangi O‘zbekiston turar joylari'
              : '🏙️ New Uzbekistan Residential Complex'
          );
        } else {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🏛️ Qo‘qon Universiteti'
              : '🏛️ Kokand University Campus'
          );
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
        stageNumber={7}
        districtName={lang === 'uz' ? 'Dang‘ara (Yo‘l)' : 'Dangara (Route)'}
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

      <div className="rounded-3xl overflow-hidden border-2 border-amber-400/60 bg-slate-950 shadow-2xl">
        <div className="relative h-[440px] sm:h-[520px] w-full">
          <div ref={containerRef} className="w-full h-full" />

          {/* Big Crisp Top Milestone Banner */}
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
            className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-2xl border border-amber-400/60 text-white"
          >
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-amber-300">
              <MapPin className="w-5 h-5 shrink-0" />
              <span>{landmarkLabel}</span>
            </div>
            <div className="flex items-center gap-4 text-sm sm:text-base font-extrabold tabular-nums">
              {romankaDone && (
                <span className="text-orange-200 hidden sm:inline">🥟 Issiq Somsa · 🍵 Ko&apos;k choy</span>
              )}
              {nearRomanka && !romankaDone && (
                <button
                  type="button"
                  onClick={() => {
                    keysRef.current = { fwd: false, back: false, left: false, right: false };
                    setShowRomankaModal(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
                >
                  🥟 {lang === 'uz' ? 'Somsa uzish' : 'Pick Samsas'}
                </button>
              )}
              {atCrossroads && !touristSolved && (
                <button
                  type="button"
                  onClick={() => {
                    keysRef.current = { fwd: false, back: false, left: false, right: false };
                    setTouristFeedback(null);
                    setShowTouristModal(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
                >
                  🧭 {lang === 'uz' ? 'Sayyoh savoli' : 'Tourist Riddle'}
                </button>
              )}
              {nearStadium && !sprintWon && (
                <button
                  type="button"
                  onClick={() => {
                    keysRef.current = { fwd: false, back: false, left: false, right: false };
                    setShowSprintModal(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
                >
                  🏃 {lang === 'uz' ? '100m Musobaqa' : '100m Sprint'}
                </button>
              )}
              <span className="text-sky-300">{speedKmh} km/h</span>
              <span className="text-emerald-300">🪙 +{roadCoins}</span>
              <span className="text-amber-200">{distanceLeft} m</span>
            </div>
          </div>

          {/* Big Flashing Left Turn Callout at Crossroads */}
          {atCrossroads && (
            <div
              style={{ backgroundColor: touristSolved ? 'rgba(6, 95, 70, 0.95)' : 'rgba(12, 74, 110, 0.95)' }}
              className="absolute top-20 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl border-2 border-yellow-300 text-yellow-200 text-lg sm:text-xl font-black shadow-2xl"
            >
              {touristSolved
                ? lang === 'uz'
                  ? '← DANG‘ARA OCHILDI: CHAPGA BURILING (A / ←)!'
                  : '← DANGARA UNLOCKED: TURN LEFT (A / ←)!'
                : lang === 'uz'
                ? '🧭 Sayyoh savoliga javob bering — chapga yo‘l ochiladi!'
                : '🧭 Answer the tourist riddle to unlock the LEFT turn!'}
            </div>
          )}
        </div>

        {/* Large Readable Driving Controls (Forward, Reverse/Brake, Left, Right) */}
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
            onClick={onComplete}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base flex items-center gap-1.5 cursor-pointer"
          >
            <Flag className="w-4 h-4" />
            {lang === 'uz' ? 'Dang‘araga kirish →' : 'Enter Dangara →'}
          </button>
        </div>
      </div>

      {showRomankaModal && (
        <RomankaTandoorModal
          lang={lang}
          muted={muted}
          onWin={() => {
            setRomankaDone(true);
            romankaDoneRef.current = true;
            onCoinsDelta(150);
            onToast(
              lang === 'uz'
                ? '🎉 +150 tanga, "Issiq Somsa" va "Ko‘k choy" qo‘lga kiritildi!'
                : '🎉 Earned +150 coins, "Issiq Somsa", and "Ko‘k choy"!'
            );
          }}
          onClose={() => {
            romankaDismissedStopRef.current = true;
            setShowRomankaModal(false);
          }}
        />
      )}

      {showTouristModal && (
        <div
          className="fixed inset-0 z-[126] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg rounded-3xl border-2 border-sky-400/75 bg-gradient-to-b from-[#0c2d48] via-[#0f172a] to-[#020617] text-white shadow-2xl overflow-hidden">
            <div
              className="h-2 w-full"
              style={{
                background: 'repeating-linear-gradient(90deg, #0ea5e9 0 22px, #fde047 22px 44px, #10b981 44px 66px)',
              }}
            />
            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-sky-500/20 border-2 border-sky-400/60 flex items-center justify-center text-3xl shrink-0">
                    🧳
                  </div>
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                      {lang === 'uz' ? 'Chorraha · Xorijiy Sayyoh' : 'Crossroads · Tourist Guide'}
                    </div>
                    <div className="text-sm text-sky-200 font-semibold">
                      {lang === 'uz' ? 'Dang‘ara yo‘li · Chap burilishni ochish' : 'Unlock Left Turn to Dangara'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    touristDismissedRef.current = true;
                    setShowTouristModal(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <p className="text-xl sm:text-2xl font-black text-white leading-snug bg-slate-900/75 border border-sky-400/35 rounded-2xl p-4">
                &ldquo;Qo&apos;qonning eng mashhur tarixiy saroyi qaysi?&rdquo;
              </p>

              <div className="grid grid-cols-1 gap-3">
                {["Xudoyorxon O'rdasi", 'Registon', 'Ark'].map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      if (choice === "Xudoyorxon O'rdasi") {
                        setTouristSolved(true);
                        touristSolvedRef.current = true;
                        setShowTouristModal(false);
                        setTouristFeedback(null);
                        onCoinsDelta(150);
                        playSound('win', muted);
                        triggerHaptic('win');
                        onToast(
                          lang === 'uz'
                            ? '🎉 To‘g‘ri! +150 tanga! Chapga Dang‘ara yo‘li ochildi!'
                            : '🎉 Correct! +150 coins! Left turn to Dangara unlocked!'
                        );
                      } else {
                        playSound('lose', muted);
                        setTouristFeedback(
                          lang === 'uz'
                            ? `«${choice}» boshqa shaharda! Qayta urining.`
                            : `"${choice}" is in another city! Try again.`
                        );
                      }
                    }}
                    className="w-full py-3.5 px-5 rounded-xl bg-slate-800/90 hover:bg-amber-400 hover:text-slate-950 border-2 border-sky-400/50 hover:border-amber-300 text-white font-black text-base sm:text-lg text-left transition cursor-pointer"
                  >
                    {choice}
                  </button>
                ))}
              </div>

              {touristFeedback && (
                <div className="text-center text-sm font-bold text-rose-300">
                  {touristFeedback}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {showSprintModal && (
        <MendeleevSprintModal
          displayName={displayName}
          lang={lang}
          muted={muted}
          onWin={() => {
            setSprintWon(true);
            sprintWonRef.current = true;
            onCoinsDelta(250);
            onToast(
              lang === 'uz'
                ? '🏆 +250 tanga, "Dang‘ara Tandir Kabobi" va "Ko‘k choy" qo‘lga kiritildi! 8-bosqich (Uchko‘prik) ochildi!'
                : '🏆 +250 coins, "Dangara Tandir Kabob", and "Ko‘k choy" awarded! Stage 8 (Uchkuprik) unlocked!'
            );
          }}
          onClose={() => {
            if (sprintWonRef.current) {
              setShowSprintModal(false);
              onComplete();
            } else {
              sprintDismissedRef.current = true;
              setShowSprintModal(false);
            }
          }}
        />
      )}
    </div>
  );
};
