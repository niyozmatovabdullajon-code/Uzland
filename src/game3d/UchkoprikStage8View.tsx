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
  MessageCircle,
  Users,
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

interface UchkoprikStage8ViewProps {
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

interface TownNpcDef {
  id: number;
  name: string;
  roleUz: string;
  roleEn: string;
  x: number;
  z: number;
  color: number;
  isOtaxon?: boolean;
  replyUz: string;
  replyEn: string;
}

const TOWN_NPCS: TownNpcDef[] = [
  {
    id: 1,
    name: 'Usta Karim',
    roleUz: 'Meva sotuvchisi',
    roleEn: 'Fruit Vendor',
    x: -5.4,
    z: -214,
    color: 0x0ea5e9,
    replyUz: 'Bozor tomondan so‘rab ko‘ring, bolam! Ertalab shu yerdan o‘tgan edi.',
    replyEn: 'Ask around the market, my friend! He passed by earlier this morning.',
  },
  {
    id: 2,
    name: 'Xolida opa',
    roleUz: 'Nonvoy',
    roleEn: 'Baker',
    x: 5.4,
    z: -222,
    color: 0xe11d48,
    replyUz: 'Issiq non olgani kelgandi, keyin bozor ichkarisiga qarab ketdi.',
    replyEn: 'He bought fresh bread, then walked deeper into the market.',
  },
  {
    id: 3,
    name: 'Anvar aka',
    roleUz: 'Polizchi',
    roleEn: 'Melon Seller',
    x: -5.2,
    z: -234,
    color: 0x10b981,
    replyUz: 'Qovun rastasi yonida do‘stlari bilan gaplashib turgandi, yana so‘rab ko‘ring!',
    replyEn: 'He was chatting with friends near the melon stalls—keep asking!',
  },
  {
    id: 4,
    name: 'Dilnoza',
    roleUz: 'Xaridor',
    roleEn: 'Shopper',
    x: 5.2,
    z: -244,
    color: 0x8b5cf6,
    replyUz: 'Elyor? Ha, tanish ism! Bozor chiqishidagi amaki aniq ko‘rgan bo‘lsa kerak.',
    replyEn: 'Elyor? Familiar name! The uncle near the market exit might know.',
  },
  {
    id: 5,
    name: 'Sobir bobo',
    roleUz: 'Savdogar',
    roleEn: 'Merchant',
    x: -5.4,
    z: -254,
    color: 0xf59e0b,
    replyUz: 'Bozor tomondan so‘rab ko‘ring, u doim shu ko‘chadan yuradi.',
    replyEn: 'Check further down the market—he always walks this avenue.',
  },
  {
    id: 6,
    name: 'Mahmud aka',
    roleUz: 'Choyxonachi',
    roleEn: 'Tea Seller',
    x: 5.4,
    z: -264,
    color: 0x0284c7,
    replyUz: 'Masjid oldidagi otaxon biladilar! U kishi hamma yoshlarni taniydilar.',
    replyEn: 'The elder in front of the Mosque knows! He recognizes everyone in town.',
  },
  {
    id: 7,
    name: 'Gulnora opa',
    roleUz: 'Ziravor sotuvchisi',
    roleEn: 'Spice Vendor',
    x: -5.2,
    z: -276,
    color: 0xec4899,
    replyUz: 'Yaqinda ko‘rgandek bo‘ldim. Masjid tomon boring, otaxondan so‘rang!',
    replyEn: 'I think I saw him nearby. Head toward the Mosque and ask the elder!',
  },
  {
    id: 8,
    name: 'Rustam',
    roleUz: 'Haydovchi',
    roleEn: 'Driver',
    x: 5.2,
    z: -286,
    color: 0x14b8a6,
    replyUz: 'U bugun ertalab qaysidir qishloqqa yo‘l olgandi. Masjid oldidagi otaxon biladilar!',
    replyEn: 'He headed toward a village this morning. The elder by the Mosque knows which one!',
  },
  {
    id: 9,
    name: 'Nodirbek',
    roleUz: 'Mahalla yoshlari',
    roleEn: 'Local Youth',
    x: -5.0,
    z: -298,
    color: 0x6366f1,
    replyUz: 'Menimcha, choyxonalar tomon ketgan. Mana, masjid oldidagi otaxon sizga aniq aytadilar!',
    replyEn: 'I think he went toward the teahouses. Ask the wise elder right by the Mosque!',
  },
  {
    id: 10,
    name: 'Otaxon',
    roleUz: 'Masjid oqsoqoli',
    roleEn: 'Wise Mosque Elder',
    x: 4.8,
    z: -314,
    color: 0xf8fafc,
    isOtaxon: true,
    replyUz: "Buyrak qishlog'idan topasan! Choyxonalarning markaziga xush kelibsan, bolam!",
    replyEn: "Buyrak qishlog'idan topasan! Choyxonalarning markaziga xush kelibsan, bolam!",
  },
];

function makeSignTexture(
  line1: string,
  line2: string,
  bgHex: string,
  borderHex: string,
  titleHex = '#fef08a',
  w = 896,
  h = 224
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = titleHex;
    ctx.font = line1.length > 20 ? 'bold 42px sans-serif' : 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, w / 2, Math.round(h * 0.44));
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(line2, w / 2, Math.round(h * 0.78));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const UchkoprikStage8View: React.FC<UchkoprikStage8ViewProps> = ({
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

  const [distanceLeft, setDistanceLeft] = useState(328);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [landmarkLabel, setLandmarkLabel] = useState(
    lang === 'uz' ? '👮 Militsiya bo‘limi' : '👮 Police Department'
  );
  const [talkedIds, setTalkedIds] = useState<number[]>([]);
  const [activeNpc, setActiveNpc] = useState<TownNpcDef | null>(null);
  const [unlockedLeft, setUnlockedLeft] = useState(false);
  const [atSvetofor, setAtSvetofor] = useState(false);

  const talkedRef = useRef<Set<number>>(new Set());
  const pausedRef = useRef(false);
  const unlockedRef = useRef(false);
  const dismissedIdsRef = useRef<Set<number>>(new Set());
  const activeNpcRef = useRef<TownNpcDef | null>(null);

  pausedRef.current = activeNpc !== null;
  unlockedRef.current = unlockedLeft;
  activeNpcRef.current = activeNpc;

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
    scene.fog = new THREE.Fog(0x6da3c9, 85, 235);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 230);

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

    // Shared materials
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, color: 0x8ab36b, roughness: 0.94 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x242b35, roughness: 0.9 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.65 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xbac4cf, roughness: 0.84 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.74 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xdcd0b2, roughness: 0.78 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.2, metalness: 0.72 });
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x0a7b72, roughness: 0.46 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x172e6e, roughness: 0.52 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.54 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.28, emissive: 0x78350f, emissiveIntensity: 0.28 });
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.78 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.62 });
    const darkPantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

    // Terrain & Long Uchko'prik Town Avenue (z = +18 to -370)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 440), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(-20, -0.04, -180);
    ground.receiveShadow = true;
    world.add(ground);

    const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 380), asphaltMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.set(0, 0, -172);
    mainRoad.receiveShadow = true;
    world.add(mainRoad);

    // Sidewalks flanking the town avenue
    for (const sx of [-8.8, 8.8]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 380), stoneMat);
      sw.position.set(sx, 0.05, -172);
      sw.receiveShadow = true;
      world.add(sw);
    }

    // LEFT turn road to Buyrak Village at z = -328
    const buyrakRoad = new THREE.Mesh(new THREE.PlaneGeometry(90, 14), asphaltMat);
    buyrakRoad.rotation.x = -Math.PI / 2;
    buyrakRoad.position.set(-45, 0.01, -328);
    world.add(buyrakRoad);

    // Instanced dashed lane lines
    const dashGeo = new THREE.PlaneGeometry(0.35, 3.8);
    dashGeo.rotateX(-Math.PI / 2);
    const dashes = new THREE.InstancedMesh(dashGeo, lineMat, 36);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      dummy.position.set(0, 0.02, -i * 10);
      dummy.updateMatrix();
      dashes.setMatrixAt(i, dummy.matrix);
    }
    dashes.instanceMatrix.needsUpdate = true;
    world.add(dashes);

    const addBuildingSign = (
      parent: THREE.Group,
      l1: string,
      l2: string,
      bg: string,
      border: string,
      x: number,
      y: number,
      z: number,
      w = 10.2,
      h = 2.6,
      rotY = 0
    ) => {
      const tex = makeSignTexture(l1, l2, bg, border);
      signTextures.push(tex);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 0.28),
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.24,
          roughness: 0.28,
        })
      );
      board.position.set(x, y, z);
      board.rotation.y = rotY;
      parent.add(board);
    };

    // === 1. "MILITSIYA BO'LIMI" (Police Department, z = -34) ===
    const police = new THREE.Group();
    police.position.set(-16.5, 0, -34);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(10, 7.2, 16), whiteMat);
    pBody.position.y = 3.6;
    pBody.castShadow = true;
    const pBand = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.2, 16.2), navyMat);
    pBand.position.y = 6.6;
    const pGlass = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, 12), glassMat);
    pGlass.position.set(5.05, 3.4, 0);
    const pBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 2.2), new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 1.2 }));
    pBeacon.position.set(4.5, 7.5, 0);
    police.add(pBody, pBand, pGlass, pBeacon);
    addBuildingSign(police, "MILITSIYA BO'LIMI", 'Police Department', '#0f172a', '#3b82f6', 5.25, 8.2, 0, 12.2, 2.6, Math.PI / 2);
    const patrolCar = createMovingUzbekCar3D(0x1d4ed8);
    patrolCar.position.set(7.6, 0.02, 3.5);
    police.add(patrolCar);
    world.add(police);

    // === 2. "ISHONCH" (Ishonch Retail Store, z = -78) ===
    const ishonch = new THREE.Group();
    ishonch.position.set(16.5, 0, -78);
    const iBody = new THREE.Mesh(new THREE.BoxGeometry(10, 8.0, 16), whiteMat);
    iBody.position.y = 4.0;
    iBody.castShadow = true;
    const iGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.4, 13.6), glassMat);
    iGlass.position.set(-5.05, 3.1, 0);
    const iRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.9, 16.8), turqMat);
    iRoof.position.y = 8.4;
    ishonch.add(iBody, iGlass, iRoof);
    addBuildingSign(ishonch, 'ISHONCH', 'Retail Store · Savdo Markazi', '#065f46', '#fde047', -5.25, 9.1, 0, 12.4, 2.7, -Math.PI / 2);
    world.add(ishonch);

    // === 3. "SOLIQ" (Tax Office, z = -124) ===
    const soliq = new THREE.Group();
    soliq.position.set(-16.5, 0, -124);
    const sBody = new THREE.Mesh(new THREE.BoxGeometry(10, 8.2, 15), creamMat);
    sBody.position.y = 4.1;
    sBody.castShadow = true;
    const sRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.9, 16.0), navyMat);
    sRoof.position.y = 8.6;
    for (const cz of [-5, -2.5, 0, 2.5, 5]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.6, 10), whiteMat);
      col.position.set(5.4, 3.8, cz);
      soliq.add(col);
    }
    soliq.add(sBody, sRoof);
    addBuildingSign(soliq, 'SOLIQ', 'Tax Office · Davlat Soliq Inspec.', '#172554', '#fbbf24', 5.25, 9.5, 0, 12.0, 2.6, Math.PI / 2);
    world.add(soliq);

    // === 4. "SHIFOXONA" (Hospital, z = -170) ===
    const hosp = new THREE.Group();
    hosp.position.set(16.5, 0, -170);
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 9.4, 17), whiteMat);
    hBody.position.y = 4.7;
    hBody.castShadow = true;
    const hGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.8, 12), glassMat);
    hGlass.position.set(-5.3, 4.2, 0);
    // Bold red cross emblem
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 0.72), redMat);
    crossV.position.set(-5.36, 7.6, 0);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 2.6), redMat);
    crossH.position.set(-5.36, 7.6, 0);
    hosp.add(hBody, hGlass, crossV, crossH);
    addBuildingSign(hosp, 'SHIFOXONA', 'Hospital · Tibbiyot Markazi', '#7f1d1d', '#fef08a', -5.45, 10.6, 0, 12.6, 2.6, -Math.PI / 2);
    world.add(hosp);

    // === 5. "UCHKO'PRIK BOZORI" (Crowded Market with fruit/bread stalls, z = -212..-290) ===
    const bSignTex = makeSignTexture("UCHKO'PRIK BOZORI", 'Crowded Market · Issiq non & mevalar', '#451a03', '#fde047', '#fef08a', 1024, 240);
    signTextures.push(bSignTex);
    const bArchBoard = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 2.8, 0.34),
      new THREE.MeshStandardMaterial({ map: bSignTex, emissiveMap: bSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.3, roughness: 0.28 })
    );
    bArchBoard.position.set(0, 7.4, -206);
    for (const ax of [-7.4, 7.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.4, 0.9), whiteMat);
      col.position.set(ax, 3.7, -206);
      world.add(col);
    }
    world.add(bArchBoard);

    const stallColors = [0xd97706, 0x059669, 0x0284c7, 0xe11d48];
    const fruitColors = [0xf97316, 0x16a34a, 0xeab308, 0xef4444];
    for (let i = 0; i < 6; i++) {
      const sz = -216 - i * 13.5;
      for (const side of [-1, 1]) {
        const stall = new THREE.Group();
        stall.position.set(side * 12.6, 0, sz);
        const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 7.2), woodMat);
        counter.position.y = 0.57;
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.34, 8.2),
          new THREE.MeshStandardMaterial({ color: stallColors[(i + (side > 0 ? 1 : 0)) % stallColors.length], roughness: 0.55 })
        );
        awning.position.set(-side * 0.4, 3.35, 0);
        stall.add(counter, awning);
        // Fruit crates & golden non bread stacks on counter
        for (let k = -1; k <= 1; k++) {
          const item = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.58, 0.32, 10),
            new THREE.MeshStandardMaterial({ color: fruitColors[(i + k + 4) % fruitColors.length], roughness: 0.65 })
          );
          item.position.set(-side * 0.5, 1.32, k * 2.0);
          stall.add(item);
        }
        world.add(stall);
      }
    }

    // === 6. "MASJID" (Grand Mosque right next to Svetofor traffic light, z = -316) ===
    const masjid = new THREE.Group();
    masjid.position.set(17.5, 0, -314);
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(14, 7.2, 16), whiteMat);
    mBase.position.y = 3.6;
    mBase.castShadow = true;
    const mDome = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      turqMat
    );
    mDome.position.y = 7.2;
    const mSpire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.2, 10), goldMat);
    mSpire.position.y = 12.2;
    masjid.add(mBase, mDome, mSpire);
    for (const mz of [-6.8, 6.8]) {
      const min = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 14.5, 14), whiteMat);
      min.position.set(-5.8, 7.25, mz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.76, 12, 10), turqMat);
      cap.position.set(-5.8, 14.8, mz);
      masjid.add(min, cap);
    }
    addBuildingSign(masjid, 'MASJID', 'Grand Mosque · Uchko‘prik', '#064e3b', '#fde047', -7.2, 8.6, 0, 11.4, 2.6, -Math.PI / 2);
    world.add(masjid);

    // === TRAFFIC LIGHT ("SVETOFOR") & LEFT TURN TO BUYRAK VILLAGE (z = -328) ===
    const svetofor = new THREE.Group();
    svetofor.position.set(-7.6, 0, -323);
    const svPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.6, 10), darkPantMat);
    svPole.position.y = 3.3;
    const svBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.1, 0.7), darkPantMat);
    svBox.position.set(0, 6.1, 0);
    const redBulbMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4 });
    const greenBulbMat = new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22c55e, emissiveIntensity: 0.05 });
    const redBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), redBulbMat);
    redBulb.position.set(0, 6.65, 0.36);
    const yellowBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25 })
    );
    yellowBulb.position.set(0, 6.1, 0.36);
    const greenBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), greenBulbMat);
    greenBulb.position.set(0, 5.55, 0.36);
    svetofor.add(svPole, svBox, redBulb, yellowBulb, greenBulb);
    world.add(svetofor);

    // Left Turn Buyrak Sign
    const buyrakTex = makeSignTexture("← BUYRAK QISHLOG'I", 'Choyxonalar markazi', '#065f46', '#fde047');
    signTextures.push(buyrakTex);
    const buyrakBoard = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 2.6, 0.28),
      new THREE.MeshStandardMaterial({ map: buyrakTex, roughness: 0.28 })
    );
    buyrakBoard.position.set(0, 5.5, -337);
    const bpL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.5, 8), whiteMat);
    bpL.position.set(-3.8, 2.75, -337);
    const bpR = bpL.clone();
    bpR.position.x = 3.8;
    world.add(bpL, bpR, buyrakBoard);

    // Left-turn barrier arm unlocked after all 10 conversations
    const bPivot = new THREE.Group();
    bPivot.position.set(-9.5, 1.5, -333.5);
    const bArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 11.2), redMat);
    bArm.position.set(0, 0, 5.6);
    bPivot.add(bArm);
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.36, 1.1), whiteMat);
      stripe.position.set(0, 0, 1.2 + s * 2.2);
      bPivot.add(stripe);
    }
    world.add(bPivot);

    // === 10 INTERACTIVE TOWNSPEOPLE NPCS (including Otaxon at the Mosque) ===
    const npcBeacons: Array<{ id: number; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }> = [];
    for (const npc of TOWN_NPCS) {
      const ng = new THREE.Group();
      ng.position.set(npc.x, 0, npc.z);
      ng.rotation.y = npc.x < 0 ? Math.PI / 2 : -Math.PI / 2;

      const bodyMat = new THREE.MeshStandardMaterial({ color: npc.color, roughness: 0.72 });
      const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.3), darkPantMat);
      legs.position.y = 0.425;
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(npc.isOtaxon ? 0.74 : 0.62, npc.isOtaxon ? 1.05 : 0.88, 0.38),
        bodyMat
      );
      torso.position.y = npc.isOtaxon ? 1.32 : 1.26;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), skinMat);
      head.position.y = 2.02;
      const doppi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.3, npc.isOtaxon ? 0.24 : 0.16, 12),
        new THREE.MeshStandardMaterial({ color: npc.isOtaxon ? 0xf8fafc : 0x0f172a, roughness: 0.68 })
      );
      doppi.position.y = 2.28;
      ng.add(legs, torso, head, doppi);

      if (npc.isOtaxon) {
        // Wise white beard
        const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 10), whiteMat);
        beard.rotation.x = Math.PI;
        beard.position.set(0, 1.84, 0.2);
        ng.add(beard);
      }

      const bMat = new THREE.MeshStandardMaterial({
        color: npc.isOtaxon ? 0x38bdf8 : 0xfacc15,
        emissive: npc.isOtaxon ? 0x0284c7 : 0xd97706,
        emissiveIntensity: 0.8,
      });
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), bMat);
      beacon.position.y = 3.05;
      ng.add(beacon);
      npcBeacons.push({ id: npc.id, mesh: beacon, mat: bMat });

      world.add(ng);
    }

    // Instanced trees lining early avenue
    const treeCount = 26;
    const tTrunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.5, 7);
    const tCrownGeo = new THREE.DodecahedronGeometry(1.8, 1);
    const trunks = new THREE.InstancedMesh(tTrunkGeo, woodMat, treeCount);
    const crowns = new THREE.InstancedMesh(tCrownGeo, leafMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tz = -14 - Math.floor(i / 2) * 14.5;
      dummy.position.set(side * 10.2, 1.25, tz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(side * 10.2, 3.6, tz);
      dummy.scale.setScalar(0.9 + (i % 3) * 0.14);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    world.add(trunks, crowns);

    // Walking market shoppers for lively atmosphere
    const shoppers: Array<{ mesh: THREE.Group; minZ: number; maxZ: number; dir: number; speed: number }> = [];
    const shColors = [0xf43f5e, 0x06b6d4, 0xeab308, 0xa855f7];
    for (let i = 0; i < 4; i++) {
      const sg = new THREE.Group();
      const sLegs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.24), darkPantMat);
      sLegs.position.y = 0.39;
      const sBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.8, 0.32),
        new THREE.MeshStandardMaterial({ color: shColors[i], roughness: 0.75 })
      );
      sBody.position.y = 1.18;
      const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
      sHead.position.y = 1.82;
      sg.add(sLegs, sBody, sHead);
      sg.position.set(i % 2 === 0 ? -8.6 : 8.6, 0.12, -220 - i * 20);
      world.add(sg);
      shoppers.push({ mesh: sg, minZ: -292, maxZ: -212, dir: i % 2 === 0 ? -1 : 1, speed: 1.8 + (i % 2) * 0.5 });
    }

    // Moving Uzbek cars
    const cars = [
      { mesh: createMovingUzbekCar3D(0xf8fafc), laneX: 3.4, z: -48, speed: 10 },
      { mesh: createMovingUzbekCar3D(0x0284c7), laneX: -3.4, z: -150, speed: -9 },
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
      if (pausedRef.current) {
        vel = 0;
      } else if (k.fwd) {
        vel = Math.min(10.5, vel + dt * 16);
      } else if (k.back) {
        vel = Math.max(-6.0, vel - dt * 18); // brake & reverse
      } else {
        vel *= Math.pow(0.08, dt);
      }

      const steer = pausedRef.current ? 0 : (k.right ? 1 : 0) - (k.left ? 1 : 0);
      const nearTurn = pz < -314 && pz > -340;

      if (nearTurn && k.left && !pausedRef.current) {
        if (unlockedRef.current) {
          px -= dt * 11.0;
          yaw = -Math.PI / 2;
        } else {
          px = Math.max(-7.8, px - dt * 7.0);
          yaw = -Math.PI / 2;
        }
      } else {
        pz -= vel * dt;
        px += steer * dt * 6.5;
        const maxLeft = nearTurn && unlockedRef.current ? -28 : -5.6;
        px = Math.max(maxLeft, Math.min(5.6, px));
        pz = Math.max(-335, Math.min(8, pz));
        yaw = vel < -0.5 ? 0 : Math.PI - steer * 0.25;
      }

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

      // Trigger dialogue when approaching any unvisited NPC
      if (!pausedRef.current) {
        for (const npc of TOWN_NPCS) {
          const d = Math.hypot(px - npc.x, pz - npc.z);
          if (d > 8.5) {
            dismissedIdsRef.current.delete(npc.id);
          } else if (
            d < 5.6 &&
            !talkedRef.current.has(npc.id) &&
            !dismissedIdsRef.current.has(npc.id)
          ) {
            vel = 0;
            pausedRef.current = true;
            keysRef.current = { fwd: false, back: false, left: false, right: false };
            setActiveNpc(npc);
            break;
          }
        }
      }

      // Animate NPC beacons
      for (const b of npcBeacons) {
        const done = talkedRef.current.has(b.id);
        b.mesh.rotation.y = t * 2.4;
        b.mesh.position.y = 3.05 + Math.sin(t * 3.0 + b.id) * 0.16;
        if (done) {
          b.mat.color.setHex(0x10b981);
          b.mat.emissive.setHex(0x059669);
          b.mat.emissiveIntensity = 0.45;
        }
      }

      // Update Svetofor lights & barrier once all 10 conversations finish
      if (unlockedRef.current) {
        redBulbMat.emissiveIntensity = 0.05;
        redBulbMat.color.setHex(0x450a0a);
        greenBulbMat.color.setHex(0x22c55e);
        greenBulbMat.emissiveIntensity = 1.6;
        bPivot.rotation.x += (-1.45 - bPivot.rotation.x) * Math.min(1, dt * 4.5);
      }

      // Animate shoppers & cars
      for (const sh of shoppers) {
        sh.mesh.position.z += sh.dir * sh.speed * dt;
        if (sh.mesh.position.z < sh.minZ) sh.dir = 1;
        if (sh.mesh.position.z > sh.maxZ) sh.dir = -1;
        sh.mesh.position.y = 0.12 + Math.abs(Math.sin(t * 5.5 + sh.speed)) * 0.06;
      }
      for (const c of cars) {
        c.z += c.speed * dt;
        if (c.z > 16) c.z = -310;
        if (c.z < -310) c.z = 16;
        c.mesh.position.z = c.z;
      }

      // Camera
      camera.position.lerp(new THREE.Vector3(px * 0.65, 5.2, pz + 11.5), dt * 5.0);
      camera.lookAt(px * 0.45, 2.2, pz - 12);

      renderer.render(scene, camera);

      if (now - lastHud > 120) {
        lastHud = now;
        setDistanceLeft(Math.max(0, Math.round(328 + pz)));
        setSpeedKmh(Math.round(Math.abs(vel) * 3.6));
        setAtSvetofor(nearTurn);
        if (pz < -302) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🕌 Masjid va Svetofor · Buyrak qishlog‘i yo‘li'
              : '🕌 Grand Mosque & Traffic Light · Buyrak Village Turn'
          );
        } else if (pz < -202) {
          setLandmarkLabel(
            cbRef.current.lang === 'uz'
              ? '🛒 Uchko‘prik Bozori · Elyorni so‘rang!'
              : '🛒 Uchkuprik Market · Ask about Elyor!'
          );
        } else if (pz < -150) {
          setLandmarkLabel(cbRef.current.lang === 'uz' ? '🏥 Shifoxona (Hospital)' : '🏥 Hospital (Shifoxona)');
        } else if (pz < -104) {
          setLandmarkLabel(cbRef.current.lang === 'uz' ? '🏛️ Soliq (Tax Office)' : '🏛️ Tax Office (Soliq)');
        } else if (pz < -58) {
          setLandmarkLabel(cbRef.current.lang === 'uz' ? '🏬 Ishonch (Retail Store)' : '🏬 Ishonch Retail Store');
        } else {
          setLandmarkLabel(cbRef.current.lang === 'uz' ? "👮 Militsiya bo'limi (Police Dept.)" : "👮 Police Department (Militsiya bo'limi)");
        }
      }

      // Turning LEFT past the Svetofor enters Buyrak Village (completes Part 1!)
      if (unlockedRef.current && nearTurn && px < -14) {
        completed = true;
        playSound('win', cbRef.current.muted);
        triggerHaptic('win');
        cbRef.current.onToast(
          cbRef.current.lang === 'uz'
            ? '🍵 Buyrak qishlog‘i — choyxonalar markaziga yo‘l ochildi!'
            : '🍵 Heading left toward Buyrak Village — Teahouse Center!'
        );
        cbRef.current.onComplete();
        return;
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

  const handleCloseDialogue = () => {
    const npc = activeNpcRef.current;
    if (!npc) return;

    if (npc.isOtaxon) {
      const priorCount = talkedRef.current.size;
      if (priorCount >= 9 && !talkedRef.current.has(10)) {
        talkedRef.current.add(10);
        setTalkedIds(Array.from(talkedRef.current));
        setUnlockedLeft(true);
        unlockedRef.current = true;
        onCoinsDelta(20);
        playSound('win', muted);
        triggerHaptic('win');
        onToast(
          lang === 'uz'
            ? "🎉 10/10! Svetofor yashil yondi — CHAPGA (A / ←) Buyrak qishlog'iga buriling!"
            : "🎉 10/10! Traffic light turned green — turn LEFT (A / ←) to Buyrak Village!"
        );
      } else {
        dismissedIdsRef.current.add(npc.id);
      }
    } else if (!talkedRef.current.has(npc.id)) {
      talkedRef.current.add(npc.id);
      setTalkedIds(Array.from(talkedRef.current));
      onCoinsDelta(20);
      playSound('coin', muted);
      triggerHaptic('coin');
      onToast(
        lang === 'uz'
          ? `🪙 +20 tanga! Elyorni qidirish: ${talkedRef.current.size} / 10`
          : `🪙 +20 coins! Searching for Elyor: ${talkedRef.current.size} / 10`
      );
    }

    setActiveNpc(null);
  };

  const otaxonReady = talkedIds.filter((id) => id !== 10).length >= 9;

  return (
    <div className="w-full max-w-6xl flex flex-col gap-3">
      <HUD
        displayName={displayName}
        gender={gender}
        avatarUrl={avatarUrl}
        stageNumber={8}
        districtName={lang === 'uz' ? "Uchko'prik (Elyorni izlash)" : 'Uchkuprik (Find Elyor)'}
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

          {/* Big Crisp Top Banner with Elyorni qidirish: X / 10 Counter */}
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.93)' }}
            className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 rounded-2xl border border-amber-400/65 text-white"
          >
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-amber-300">
              <MapPin className="w-5 h-5 shrink-0" />
              <span>{landmarkLabel}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm sm:text-base font-black tabular-nums">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/25 border border-amber-300 text-amber-200">
                <Users className="w-4 h-4" />
                Elyorni qidirish: {talkedIds.length} / 10
              </span>
              <span className="text-sky-300">{speedKmh} km/h</span>
              <span className="text-amber-200">{distanceLeft} m</span>
            </div>
          </div>

          {atSvetofor && (
            <div
              style={{
                backgroundColor: unlockedLeft ? 'rgba(6, 95, 70, 0.95)' : 'rgba(127, 29, 29, 0.94)',
              }}
              className="absolute top-20 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl border-2 border-yellow-300 text-yellow-100 text-base sm:text-xl font-black shadow-2xl text-center"
            >
              {unlockedLeft
                ? "← BUYRAK QISHLOG'I: CHAPGA (A / ←) BURILING!"
                : `🚦 Svetofor yopiq! Yana ${Math.max(0, 10 - talkedIds.length)} kishidan Elyorni so'rang.`}
            </div>
          )}
        </div>

        {/* Large Driving Controls */}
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
            {lang === 'uz' ? "Buyrak qishlog'iga →" : 'To Buyrak Village →'}
          </button>
        </div>
      </div>

      {/* Large Readable NPC Dialogue Card */}
      {activeNpc && (
        <div
          className="fixed inset-0 z-[126] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#0f2942] via-[#0f172a] to-[#020617] text-white shadow-2xl overflow-hidden">
            <div
              className="h-2 w-full"
              style={{
                background: 'repeating-linear-gradient(90deg, #0d9488 0 22px, #fde047 22px 44px, #0284c7 44px 66px)',
              }}
            />
            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-3xl shrink-0">
                    {activeNpc.isOtaxon ? '👴' : '🧑'}
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-black text-amber-300">
                      {activeNpc.name}
                    </div>
                    <div className="text-xs sm:text-sm text-sky-200 font-bold">
                      {lang === 'uz' ? activeNpc.roleUz : activeNpc.roleEn} ·{' '}
                      {activeNpc.isOtaxon
                        ? '10 / 10'
                        : `${Math.min(10, talkedIds.length + 1)} / 10`}
                    </div>
                  </div>
                </div>
                <MessageCircle className="w-6 h-6 text-amber-300 shrink-0" />
              </div>

              {/* Hero question */}
              <div className="rounded-2xl bg-sky-950/65 border border-sky-400/50 p-4 space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  {displayName}
                </div>
                <p className="text-base sm:text-lg font-extrabold text-white leading-snug">
                  &ldquo;Assalomu alaykum! Elyor degan do&apos;stim bor, uni ko&apos;rmadingizmi? Shu yerda yashardi.&rdquo;
                </p>
              </div>

              {/* NPC reply */}
              <div className="rounded-2xl bg-amber-950/45 border-2 border-amber-400/70 p-4 space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  {activeNpc.name}
                </div>
                {activeNpc.isOtaxon && !otaxonReady ? (
                  <p className="text-base sm:text-lg font-extrabold text-amber-100 leading-snug">
                    {lang === 'uz'
                      ? `Avval bozordagi qolgan ${9 - talkedIds.filter((i) => i !== 10).length} nafar aholidan so‘rab keling, bolam! Keyin sizga aniq manzilni aytaman.`
                      : `First ask the remaining ${9 - talkedIds.filter((i) => i !== 10).length} townspeople in the market, then come back to me!`}
                  </p>
                ) : (
                  <p
                    className={`leading-snug font-black ${
                      activeNpc.isOtaxon
                        ? 'text-xl sm:text-2xl text-yellow-200'
                        : 'text-base sm:text-lg text-white'
                    }`}
                  >
                    &ldquo;{lang === 'uz' ? activeNpc.replyUz : activeNpc.replyEn}&rdquo;
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseDialogue}
                className="w-full py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-base sm:text-lg cursor-pointer shadow-lg transition"
              >
                {activeNpc.isOtaxon && otaxonReady
                  ? "← Svetofordan chapga Buyrak qishlog'iga!"
                  : !activeNpc.isOtaxon
                  ? lang === 'uz'
                    ? 'Rahmat! (+20 tanga) →'
                    : 'Thank you! (+20 coins) →'
                  : lang === 'uz'
                  ? 'Bozorga qaytish →'
                  : 'Back to Market →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
