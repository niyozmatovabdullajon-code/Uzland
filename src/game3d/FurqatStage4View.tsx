import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gender, Outfit } from '../game/types';
import { triggerHaptic } from '../game/haptics';
import { computeStereoSpatial, createSpatial8DAmbient, playSound } from '../game/sound';
import {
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
  createClappingVillager3D,
  createGoldenArrow3D,
  createHero3D,
  createMulberryTree3D,
  createOqsoqol3D,
  createStreetLamp3D,
  createTreasureChest3D,
  VillagerRig3D,
} from './models';
import { createBicycle3D, createIceCreamCart3D, createIceCreamCone3D, createVillageHouse3D } from './furqatModels';
import {
  createAdnZukkoSchool3D,
  createApartmentDomlar3D,
  createBeshariqArch3D,
  createBeshariqParkOqTerakArena3D,
  createBuvimHouse3D,
  createBuvimInteriorCourtyard3D,
  createCityStorefront3D,
  createDoktorxonaClinic3D,
  createGoldenKey3D,
  createGrandmaBuvijon3D,
  createMahallaEntranceSign3D,
  createPoliceCar3D,
  createRailwayCrossing3D,
  createTugOfWarArena3D,
  createVillageDog3D,
  VillageDogRig3D,
} from './stage4Models';
import {
  createCanalBridge3D,
  createChoyxonaStall3D,
  createNovvoyxonaStall3D,
} from './uzlandProps';
import { DirectionKey, Nursux3DControls } from './Nursux3DView';

export type Stage4Phase =
  | 'tug_intro'
  | 'tug_of_war'
  | 'oqsoqol_exam'
  | 'key_reward'
  | 'beshariq_escape'
  | 'buvim_visit'
  | 'beshariq_park'
  | 'beshariq_chest'
  | 'finished';

export interface Stage4HudState {
  ropeProgress: number; // -100 (Furqat wins) to +100 (Player wins)
  powerMeter: number; // 0..100 oscillating cursor (green zone: 38..62)
  tugScore: number;
  escapeDistanceLeft: number;
  dogChasing: boolean;
  dogDistance: number;
  roadCoins: number;
  hits: number;
  health: number;
  iceCreamBoostSec: number;
  patirBoostSec: number;
  currentLandmark: string;
  examStep: number;
}

export type Stage4Target = 'tug_intro' | 'beshariq_escape' | 'beshariq_park';

export interface Stage4Controls extends Nursux3DControls {
  startTugOfWar: () => void;
  pullRope: () => void;
  powerPull: () => void;
  retryTugOfWar: () => void;
  answerExam: (choiceIdx: number) => void;
  startBeshariqRide: () => void;
  claimBuvimPatir: () => void;
  playOqTerakRound: (laneIdx: 0 | 1 | 2) => void;
  retryOqTerak: () => void;
  unlockBeshariqChest: () => void;
  toggleFrontView: () => void;
  adminComplete: () => void;
}

interface FurqatStage4ViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
  muted: boolean;
  runKey: number;
  initialTarget?: Stage4Target;
  controlsRef: React.MutableRefObject<Stage4Controls | null>;
  onPhaseChange: (phase: Stage4Phase) => void;
  onHudChange: (hud: Stage4HudState) => void;
  onCoinsDelta: (delta: number) => void;
  onDashCooldownChange: (sec: number) => void;
  onUnlockSpeedBoost?: () => void;
  onToast: (msg: string) => void;
}

interface EscapeBlockerKid {
  active: boolean;
  rig: ChaserRig3D;
  x: number;
  baseX: number;
  z: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  dodged: boolean;
}

interface EscapeCoin {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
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

interface FloatingBadge {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

const _vProj = new THREE.Vector3();
const _vCamTarget = new THREE.Vector3();
const _vLookTarget = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyColor = new THREE.Color();

const EXAM_QUESTIONS = [
  {
    q: 'Furqat tumani nomini olgan buyuk o‘zbek shoiri va ma’rifatparvari Zokirjon Xolmuhammad o‘g‘li Furqat qaysi mashhur g‘azalni bitgan?',
    options: [
      '«Sayding qo‘yaber, sayyod!»',
      '«Xamsa» dostoni',
      '«Boburnoma» asari',
    ],
    correct: 0,
  },
  {
    q: 'Beshariq xazinasini ochish va o‘zbek mahallalarida g‘alaba qozonishning bosh kaliti nima?',
    options: [
      'Faqat yolg‘iz yugurish',
      'Oltin o‘rik va ahillik (birdamlik)',
      'Sovuq suv ichish',
    ],
    correct: 1,
  },
];

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export const FurqatStage4View: React.FC<FurqatStage4ViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
  muted,
  runKey,
  initialTarget = 'tug_intro',
  controlsRef,
  onPhaseChange,
  onHudChange,
  onCoinsDelta,
  onDashCooldownChange,
  onUnlockSpeedBoost,
  onToast,
}) => {
  const initialTargetRef = useRef<Stage4Target>(initialTarget);
  initialTargetRef.current = initialTarget;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const powerNeedleRef = useRef<HTMLDivElement | null>(null);
  const [phaseLocal, setPhaseLocal] = useState<Stage4Phase>('tug_intro');
  const [examStepLocal, setExamStepLocal] = useState(0);
  const [tugLostModal, setTugLostModal] = useState(false);
  const [oqTerakState, setOqTerakState] = useState<{
    playerRounds: number;
    rivalRounds: number;
    roundLog: string;
    lostMatch: boolean;
  }>({
    playerRounds: 0,
    rivalRounds: 0,
    roundLog: '«Oq terakmi, ko‘k terak! Sizdan bizga kim kerak?» — Qanotni tanlang va yorib o‘ting!',
    lostMatch: false,
  });
  const [roadBanner, setRoadBanner] = useState(
    'Navbahor mahallasi · Arqon tortish maydoni'
  );
  const [badges, setBadges] = useState<FloatingBadge[]>([]);
  const [flashAlpha, setFlashAlpha] = useState(0);
  const [dashFx, setDashFx] = useState(0);
  const [slowMoActive, setSlowMoActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    onPhaseChange,
    onHudChange,
    onCoinsDelta,
    onDashCooldownChange,
    onUnlockSpeedBoost,
    onToast,
  });
  propsRef.current = {
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
    muted,
    onPhaseChange,
    onHudChange,
    onCoinsDelta,
    onDashCooldownChange,
    onUnlockSpeedBoost,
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
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 120, 320);

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.2, 320);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.42);
    sunLight.position.set(16, 28, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.radius = 3;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 28;
    sunLight.shadow.camera.bottom = -28;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(maxAnisotropy);
    textures.grass.repeat.set(52, 52);
    textures.road.repeat.set(10, 26);
    textures.roadBump.repeat.set(10, 26);
    textures.paxsaBump.repeat.set(2, 1);

    const extraTextures: THREE.Texture[] = [];
    const registerTex = <T extends THREE.Texture>(t: T): T => {
      extraTextures.push(t);
      return t;
    };

    // =========================================================================
    // WORLD A: NAVBAHOR MAHALLASI TUG-OF-WAR PLAZA + OQSOQOL EXAM + KEY REWARD
    // =========================================================================
    const tugWorldGroup = new THREE.Group();
    scene.add(tugWorldGroup);

    const tGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    tGrass.rotation.x = -Math.PI / 2;
    tGrass.receiveShadow = true;
    tugWorldGroup.add(tGrass);

    const tugArena = createTugOfWarArena3D(textures, maxAnisotropy);
    tugArena.disposables.forEach(registerTex);
    tugWorldGroup.add(tugArena.group);

    // Navbahor Teammates (2 on -X side behind Hero) & Furqat Rivals (3 on +X side)
    const teamTeammates: ChaserRig3D[] = [
      createChaser3D(textures, 0x0d9488, 0xf59e0b),
      createChaser3D(textures, 0x0284c7, 0xf59e0b),
    ];
    teamTeammates.forEach((tm) => tugWorldGroup.add(tm.root));

    const furqatRivals: ChaserRig3D[] = [
      createChaser3D(textures, 0xe11d48, 0x991b1b),
      createChaser3D(textures, 0xd97706, 0x78350f),
      createChaser3D(textures, 0xbe123c, 0x881337),
    ];
    furqatRivals.forEach((rv) => tugWorldGroup.add(rv.root));

    // Furqat Oqsoqol watching & conducting the Poetry/Heritage Exam
    const furqatOqsoqol = createOqsoqol3D(textures);
    furqatOqsoqol.root.position.set(0, 0, -3.1);
    tugWorldGroup.add(furqatOqsoqol.root);

    // Spinning 3D Golden Key ("Beshariq Xazina Kaliti")
    const goldenKey = createGoldenKey3D();
    goldenKey.position.set(0, 1.65, 0);
    goldenKey.visible = false;
    tugWorldGroup.add(goldenKey);

    // Cheering Navbahor Crowd & Trees
    const tugCrowd: VillagerRig3D[] = [];
    const crowdCols = [0x0f766e, 0x7c3aed, 0x0284c7, 0xd97706, 0xbe123c, 0x15803d];
    for (let i = 0; i < 8; i++) {
      const vx = -7 + i * 2.0;
      const vz = i % 2 === 0 ? -6.2 : 5.4;
      const vr = createClappingVillager3D(
        textures,
        crowdCols[i % crowdCols.length],
        i % 2 === 1,
        i * 0.7
      );
      vr.root.position.set(vx, 0, vz);
      vr.root.rotation.y = vz < 0 ? 0 : Math.PI;
      tugWorldGroup.add(vr.root);
      tugCrowd.push(vr);
    }
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 16 + (i % 3) * 3;
      const tr = createMulberryTree3D(textures, i % 4 === 0);
      tr.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      tugWorldGroup.add(tr);
    }

    // =========================================================================
    // WORLD B: BICYCLE ESCAPE ROAD ("FURQAT -> BESHARIQ", LANDMARKS, DOGS & KIDS)
    // =========================================================================
    const escapeWorldGroup = new THREE.Group();
    escapeWorldGroup.visible = false;
    scene.add(escapeWorldGroup);

    const eGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(760, 760),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    eGrass.rotation.x = -Math.PI / 2;
    eGrass.position.set(0, 0, -300);
    eGrass.receiveShadow = true;
    escapeWorldGroup.add(eGrass);

    const roadAsphaltTex = registerTex(cloneRepeatedTexture(textures.asphalt, 1.4, 52));
    const roadAsphaltBump = registerTex(cloneRepeatedTexture(textures.asphaltBump, 1.4, 52));
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: roadAsphaltTex,
      bumpMap: roadAsphaltBump,
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const spurAsphaltTex = registerTex(cloneRepeatedTexture(textures.asphalt, 3.8, 1.4));
    const spurAsphaltBump = registerTex(cloneRepeatedTexture(textures.asphaltBump, 3.8, 1.4));
    const parkSpurMat = new THREE.MeshStandardMaterial({
      map: spurAsphaltTex,
      bumpMap: spurAsphaltBump,
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const concreteCurbTex = registerTex(cloneRepeatedTexture(textures.concrete, 1, 64));
    const concreteCurbBump = registerTex(cloneRepeatedTexture(textures.concreteBump, 1, 64));
    const curbMat = new THREE.MeshStandardMaterial({
      map: concreteCurbTex,
      bumpMap: concreteCurbBump,
      bumpScale: 0.025,
      color: 0xe2e8f0,
      roughness: 0.82,
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
      map: textures.road,
      bumpMap: textures.roadBump,
      bumpScale: 0.045,
      roughness: 0.9,
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Extended Road from Furqat (z = +15) -> Beshariq Landmarks (z = -592) -> Right turn to Beshariq Park
    const eShoulder = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 620), shoulderMat);
    eShoulder.rotation.x = -Math.PI / 2;
    eShoulder.position.set(0, 0.014, -295);
    eShoulder.receiveShadow = true;
    const eRoad = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 616), asphaltMat);
    eRoad.rotation.x = -Math.PI / 2;
    eRoad.position.set(0, 0.028, -295);
    eRoad.receiveShadow = true;
    escapeWorldGroup.add(eShoulder, eRoad);

    // Concrete Curbs along Main Road (leave gap on right side at z = -578..-590 for park turn)
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 616), curbMat);
    curbL.position.set(-4.82, 0.07, -295);
    curbL.receiveShadow = true;
    const curbRBefore = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 591), curbMat);
    curbRBefore.position.set(4.82, 0.07, -282.5);
    curbRBefore.receiveShadow = true;
    const curbRAfter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 14), curbMat);
    curbRAfter.position.set(4.82, 0.07, -597);
    curbRAfter.receiveShadow = true;
    escapeWorldGroup.add(curbL, curbRBefore, curbRAfter);

    // Right-turn spur into Beshariq Bog'i at z = -584 (x: 0..34)
    const parkSpurShoulder = new THREE.Mesh(new THREE.PlaneGeometry(36, 12.2), shoulderMat);
    parkSpurShoulder.rotation.x = -Math.PI / 2;
    parkSpurShoulder.position.set(17, 0.015, -584);
    parkSpurShoulder.receiveShadow = true;
    const parkSpurRoad = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.6), parkSpurMat);
    parkSpurRoad.rotation.x = -Math.PI / 2;
    parkSpurRoad.position.set(17, 0.03, -584);
    parkSpurRoad.receiveShadow = true;
    const spurCurbTop = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.14, 0.45), curbMat);
    spurCurbTop.position.set(19.4, 0.07, -588.5);
    const spurCurbBot = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.14, 0.45), curbMat);
    spurCurbBot.position.set(19.4, 0.07, -579.5);
    escapeWorldGroup.add(parkSpurShoulder, parkSpurRoad, spurCurbTop, spurCurbBot);

    for (let z = 0; z >= -584; z -= 5) {
      if (Math.abs(z + 444) < 3) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.4), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.044, z);
      escapeWorldGroup.add(dash);
    }

    // Streetlamps & Organic Roadside Bushes along Furqat -> Beshariq Road
    for (let z = -14; z >= -568; z -= 36) {
      if (Math.abs(z + 444) < 8) continue;
      const lampL = createStreetLamp3D(false);
      lampL.position.set(-5.1, 0, z);
      escapeWorldGroup.add(lampL);
      const lampR = createStreetLamp3D(false);
      lampR.position.set(5.1, 0, z);
      lampR.rotation.y = Math.PI;
      escapeWorldGroup.add(lampR);
    }
    for (let z = -18; z >= -562; z -= 26) {
      if (Math.abs(z + 444) < 8) continue;
      const bushL = createBush3D(0.95);
      bushL.position.set(-6.1, 0, z);
      escapeWorldGroup.add(bushL);
      const bushR = createBush3D(0.95);
      bushR.position.set(6.1, 0, z - 10);
      escapeWorldGroup.add(bushR);
    }

    // Instanced Poplar Trees along Furqat -> Beshariq Road (skip building cutouts cleanly)
    const ePoplars: [number, number][] = [];
    for (let z = -6; z >= -574; z -= 9) {
      const skipLeft =
        (z <= -58 && z >= -90) ||
        (z <= -244 && z >= -272) ||
        (z <= -324 && z >= -346) ||
        (z <= -396 && z >= -420) ||
        (z <= -438 && z >= -450) ||
        (z <= -468 && z >= -536);
      const skipRight =
        (z <= -116 && z >= -132) ||
        (z <= -188 && z >= -216) ||
        (z <= -360 && z >= -384) ||
        (z <= -438 && z >= -450) ||
        (z <= -468 && z >= -536);
      if (!skipLeft) ePoplars.push([-7.4, z]);
      if (!skipRight) ePoplars.push([7.4, z]);
    }
    const eTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x9ca3af, roughness: 0.86 }),
      ePoplars.length
    );
    const eCrowns = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.1, 5.8, 9),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
      ePoplars.length
    );
    ePoplars.forEach(([px, pz], i) => {
      const sc = 0.88 + (i % 3) * 0.1;
      _dummyPos.set(px, 1.7 * sc, pz);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc, sc);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      eTrunks.setMatrixAt(i, _dummyMat);
      _dummyPos.set(px, 4.9 * sc, pz);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      eCrowns.setMatrixAt(i, _dummyMat);
      _dummyColor.setHex(i % 2 === 0 ? 0x15803d : 0x22c55e);
      eCrowns.setColorAt(i, _dummyColor);
    });
    eTrunks.instanceMatrix.needsUpdate = true;
    eCrowns.instanceMatrix.needsUpdate = true;
    if (eCrowns.instanceColor) eCrowns.instanceColor.needsUpdate = true;
    eTrunks.computeBoundingSphere();
    eCrowns.computeBoundingSphere();
    eTrunks.castShadow = true;
    eCrowns.castShadow = true;
    escapeWorldGroup.add(eTrunks, eCrowns);

    // 1. "TOMOSHA MAHALLASI" Roadside Entrance Sign (z = -28, right side)
    const tomoshaSign = createMahallaEntranceSign3D(
      'TOMOSHA MAHALLASI',
      'Furqat tumani · Xush kelibsiz!',
      0x0f766e,
      maxAnisotropy
    );
    tomoshaSign.disposables.forEach(registerTex);
    tomoshaSign.group.position.set(7.6, 0, -28);
    tomoshaSign.group.rotation.y = -0.32;
    escapeWorldGroup.add(tomoshaSign.group);

    // 2. "ADN ZUKKO MAKTABI" School Building (z = -74, left side) + Cheering Students
    const school = createAdnZukkoSchool3D(textures, maxAnisotropy);
    school.disposables.forEach(registerTex);
    school.group.position.set(-15.0, 0, -74);
    school.group.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(school.group);

    const cheeringStudents: VillagerRig3D[] = [];
    const studentCols = [0x2563eb, 0x059669, 0xd97706, 0xdb2777];
    [-68, -72, -76, -80].forEach((sz, idx) => {
      const st = createClappingVillager3D(textures, studentCols[idx], idx % 2 === 1, idx * 0.9);
      st.root.scale.setScalar(0.86);
      st.root.position.set(-6.8, 0, sz);
      st.root.rotation.y = Math.PI / 2;
      escapeWorldGroup.add(st.root);
      cheeringStudents.push(st);
    });

    // 3. Roadside "Muzqaymoq Sotuvchisi" (Ice Cream Cart at z = -124, right side)
    const iceCreamCart = createIceCreamCart3D(textures, maxAnisotropy);
    iceCreamCart.disposables.forEach(registerTex);
    iceCreamCart.group.position.set(7.2, 0, -124);
    iceCreamCart.group.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(iceCreamCart.group);

    const iceVendor = createClappingVillager3D(textures, 0xf43f5e, true, 0.5);
    iceVendor.root.position.set(8.8, 0, -124);
    iceVendor.root.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(iceVendor.root);

    const icePickupGroup = new THREE.Group();
    icePickupGroup.position.set(3.0, 0.05, -124);
    const iceRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide })
    );
    iceRing.rotation.x = -Math.PI / 2;
    const iceConeHolo = createIceCreamCone3D();
    iceConeHolo.scale.setScalar(2.6);
    iceConeHolo.position.y = 0.85;
    icePickupGroup.add(iceRing, iceConeHolo);
    escapeWorldGroup.add(icePickupGroup);

    // 4. "VATAN MAHALLASI" Roadside Entrance Sign (z = -162, left side)
    const vatanSign = createMahallaEntranceSign3D(
      'VATAN MAHALLASI',
      'Beshariq yo‘li · Obod mahalla',
      0x0369a1,
      maxAnisotropy
    );
    vatanSign.disposables.forEach(registerTex);
    vatanSign.group.position.set(-7.6, 0, -162);
    vatanSign.group.rotation.y = 0.32;
    escapeWorldGroup.add(vatanSign.group);

    // 5. "DOKTORXONA" White Clinic (z = -202, right side) + Roadside Healing Zone
    const clinic = createDoktorxonaClinic3D(textures, maxAnisotropy);
    clinic.disposables.forEach(registerTex);
    clinic.group.position.set(14.2, 0, -202);
    clinic.group.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(clinic.group);

    const healRing = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.58, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    healRing.rotation.x = -Math.PI / 2;
    healRing.position.set(3.1, 0.05, -202);
    escapeWorldGroup.add(healRing);

    // 6. "BUVIMNING UYI" Traditional Courtyard House + Buvijon handing "issiq patir" (z = -258, left side)
    const buvimHouse = createBuvimHouse3D(textures, maxAnisotropy);
    buvimHouse.disposables.forEach(registerTex);
    buvimHouse.group.position.set(-14.2, 0, -258);
    buvimHouse.group.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(buvimHouse.group);

    const buvijon = createGrandmaBuvijon3D(textures);
    buvijon.root.position.set(-6.0, 0, -258);
    buvijon.root.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(buvijon.root);

    const patirRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.65, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    patirRing.rotation.x = -Math.PI / 2;
    patirRing.position.set(-2.5, 0.05, -258);
    escapeWorldGroup.add(patirRing);

    // Scenic Village Houses along non-landmark stretches
    [
      [12.5, -48],
      [-12.5, -104],
      [-12.5, -138],
      [12.5, -176],
      [12.5, -234],
      [12.5, -278],
    ].forEach(([hx, hz], i) => {
      const h = createVillageHouse3D(
        textures,
        i % 2 === 0 ? 0xfef3c7 : 0xe0f2fe,
        i % 3 === 0 ? 0x0f766e : 0xb91c1c
      );
      h.position.set(hx, 0, hz);
      h.rotation.y = hx < 0 ? Math.PI / 2 : -Math.PI / 2;
      escapeWorldGroup.add(h);
    });

    // "BESHARIQ TUMANIGA XUSH KELIBSIZ!" Arch at z = -302
    const beshariqArch = createBeshariqArch3D(maxAnisotropy);
    beshariqArch.disposables.forEach(registerTex);
    beshariqArch.group.position.set(0, 0, -302);
    escapeWorldGroup.add(beshariqArch.group);

    // 7. Sequential Beshariq City Landmarks (z = -335..-584):
    // 7a. "Gilamlar magazini" (z = -335, left)
    const carpetShop = createCityStorefront3D(
      'GILAMLAR MAGAZINI',
      'Beshariq · Rang-barang milliy gilamlar',
      0xfef3c7,
      0xb91c1c,
      '#991B1B',
      '#7F1D1D',
      'carpets',
      maxAnisotropy,
      textures
    );
    carpetShop.disposables.forEach(registerTex);
    carpetShop.group.position.set(-12.5, 0, -335);
    carpetShop.group.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(carpetShop.group);

    // 7b. "Musiqa maktabi" (z = -372, right)
    const musicSchool = createCityStorefront3D(
      'MUSIQA MAKTABI',
      'Beshariq Bolalar Musiqa va San’at Maktabi',
      0xf8fafc,
      0x7c3aed,
      '#5B21B6',
      '#4C1D95',
      'music',
      maxAnisotropy,
      textures
    );
    musicSchool.disposables.forEach(registerTex);
    musicSchool.group.position.set(12.5, 0, -372);
    musicSchool.group.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(musicSchool.group);

    // 7c. "Merhaba Kredit" (z = -408, left)
    const merhabaCredit = createCityStorefront3D(
      'MERHABA KREDIT',
      'Qulay savdo va kredit markazi',
      0xe0f2fe,
      0x0284c7,
      '#0369A1',
      '#0C4A6E',
      'credit',
      maxAnisotropy,
      textures
    );
    merhabaCredit.disposables.forEach(registerTex);
    merhabaCredit.group.position.set(-12.5, 0, -408);
    merhabaCredit.group.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(merhabaCredit.group);

    // 7d. Railway Crossing ("Poyezd yo'li") at z = -444
    const railway = createRailwayCrossing3D(textures, maxAnisotropy);
    railway.disposables.forEach(registerTex);
    railway.group.position.set(0, 0, -444);
    escapeWorldGroup.add(railway.group);

    // 7e. Multi-story Apartments ("Domlar") flanking street at z = -482
    const domL = createApartmentDomlar3D(maxAnisotropy, textures);
    domL.disposables.forEach(registerTex);
    domL.group.position.set(-13.5, 0, -482);
    domL.group.rotation.y = Math.PI / 2;
    const domR = createApartmentDomlar3D(maxAnisotropy, textures);
    domR.disposables.forEach(registerTex);
    domR.group.position.set(13.5, 0, -482);
    domR.group.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(domL.group, domR.group);

    // 7f. "Ishonch Kredit" (z = -522, left) & "DOKTORXONA" across street (z = -522, right)
    const ishonchCredit = createCityStorefront3D(
      'ISHONCH KREDIT',
      'Ishonchli hamkor · Oldinda o‘ngda Beshariq Bog‘i!',
      0xd1fae5,
      0x059669,
      '#065F46',
      '#047857',
      'credit',
      maxAnisotropy,
      textures
    );
    ishonchCredit.disposables.forEach(registerTex);
    ishonchCredit.group.position.set(-12.5, 0, -522);
    ishonchCredit.group.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(ishonchCredit.group);

    const cityClinic = createDoktorxonaClinic3D(textures, maxAnisotropy);
    cityClinic.disposables.forEach(registerTex);
    cityClinic.group.position.set(14.2, 0, -522);
    cityClinic.group.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(cityClinic.group);

    const cityHealRing = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.58, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    cityHealRing.rotation.x = -Math.PI / 2;
    cityHealRing.position.set(3.1, 0.05, -522);
    escapeWorldGroup.add(cityHealRing);

    // Right Turn Sign into Beshariq Bog'i at z = -584
    const parkTurnSign = createMahallaEntranceSign3D(
      'O‘NGGA → BESHARIQ BOG‘I',
      'Oq terakmi, ko‘k terak va Oqsoqol xazinasi!',
      0x047857,
      maxAnisotropy
    );
    parkTurnSign.disposables.forEach(registerTex);
    parkTurnSign.group.position.set(0, 0, -592);
    escapeWorldGroup.add(parkTurnSign.group);

    // Pooled Chasing Village Dogs ("Itlar")
    const dogPool: { active: boolean; rig: VillageDogRig3D; x: number; z: number; barkCd: number }[] = [];
    for (let i = 0; i < 2; i++) {
      const rig = createVillageDog3D(i === 0 ? 0x92400e : 0x451a03);
      rig.root.rotation.y = Math.PI; // Faces -Z chasing cyclist!
      rig.root.visible = false;
      escapeWorldGroup.add(rig.root);
      dogPool.push({ active: false, rig, x: 0, z: 0, barkCd: 0 });
    }

    // 3D Patrol Police Car ("YPX Patrul") attempting to pull player over!
    const policeCar = createPoliceCar3D();
    policeCar.group.rotation.y = Math.PI;
    policeCar.group.visible = false;
    escapeWorldGroup.add(policeCar.group);
    const policeState = {
      active: false,
      x: 0,
      z: 0,
      respawnTimer: 8.5,
      sirenTimer: 0,
    };

    // Pooled Mischievous Blocking Kids ("Sho'x bolalar")
    const blockerPool: EscapeBlockerKid[] = [];
    const kidColors = [0xef4444, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4, 0x84cc16];
    for (let i = 0; i < 6; i++) {
      const rig = createChaser3D(textures, kidColors[i], 0x1e293b);
      rig.root.visible = false;
      escapeWorldGroup.add(rig.root);
      blockerPool.push({
        active: false,
        rig,
        x: 0,
        baseX: 0,
        z: 0,
        swayAmp: 1.6,
        swayFreq: 2.2,
        phase: i * 1.1,
        dodged: false,
      });
    }

    // WORLD C: BUVIMNING UYI INTERIOR COURTYARD
    const buvimInteriorGroup = new THREE.Group();
    buvimInteriorGroup.visible = false;
    scene.add(buvimInteriorGroup);
    const buvimInterior = createBuvimInteriorCourtyard3D(textures, maxAnisotropy);
    buvimInterior.disposables.forEach(registerTex);
    buvimInteriorGroup.add(buvimInterior.group);

    const interiorBuvijon = createGrandmaBuvijon3D(textures);
    interiorBuvijon.root.position.set(0.6, 0.58, -3.1);
    buvimInteriorGroup.add(interiorBuvijon.root);

    // WORLD D: BESHARIQ BOG'I & "OQ TERAKMI, KO'K TERAK" ARENA + CHEST
    const beshariqParkGroup = new THREE.Group();
    beshariqParkGroup.visible = false;
    scene.add(beshariqParkGroup);

    const pGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    pGrass.rotation.x = -Math.PI / 2;
    pGrass.receiveShadow = true;
    beshariqParkGroup.add(pGrass);

    const parkArena = createBeshariqParkOqTerakArena3D(textures, maxAnisotropy);
    parkArena.disposables.forEach(registerTex);
    beshariqParkGroup.add(parkArena.group);

    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const rad = 16 + (i % 3) * 2.5;
      const tr = createMulberryTree3D(textures, i % 3 === 0);
      tr.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      beshariqParkGroup.add(tr);
    }

    const beshariqOqsoqol = createOqsoqol3D(textures);
    beshariqOqsoqol.root.position.set(0, 0, -6.5);
    beshariqParkGroup.add(beshariqOqsoqol.root);

    const beshariqChest = createTreasureChest3D(textures);
    beshariqChest.group.position.set(0, 0, -9.2);
    beshariqParkGroup.add(beshariqChest.group);

    const chestKeyHolo = createGoldenKey3D();
    chestKeyHolo.position.set(0, 1.85, -8.5);
    chestKeyHolo.scale.setScalar(0.8);
    beshariqParkGroup.add(chestKeyHolo);

    // Two Opposing Teams for "Oq terakmi, ko'k terak" (Player left chain x=-4.5, Rival right chain x=+4.5)
    const oqTeamRigs: ChaserRig3D[] = [
      createChaser3D(textures, 0xf8fafc, 0x0f766e),
      createChaser3D(textures, 0xe2e8f0, 0x0284c7),
    ];
    oqTeamRigs.forEach((r, idx) => {
      r.root.position.set(-4.5, 0, idx === 0 ? -2.2 : 2.2);
      r.root.rotation.y = Math.PI / 2;
      r.leftArmPivot.rotation.z = 0.6;
      r.rightArmPivot.rotation.z = -0.6;
      beshariqParkGroup.add(r.root);
    });

    const kokTeamRigs: ChaserRig3D[] = [
      createChaser3D(textures, 0x0ea5e9, 0x1e3a8a),
      createChaser3D(textures, 0x0284c7, 0x1e40af),
      createChaser3D(textures, 0x38bdf8, 0x0369a1),
    ];
    kokTeamRigs.forEach((r, idx) => {
      r.root.position.set(4.5, 0, (idx - 1) * 2.4);
      r.root.rotation.y = -Math.PI / 2;
      r.leftArmPivot.rotation.z = 0.6;
      r.rightArmPivot.rotation.z = -0.6;
      beshariqParkGroup.add(r.root);
    });

    // Navbahor Canal Bridge crossing & cultural stalls along Furqat -> Beshariq road
    const navbahorBridge = createCanalBridge3D(textures, 14.5, 13.0);
    navbahorBridge.position.set(0, 0.02, -46);
    escapeWorldGroup.add(navbahorBridge);

    const routeChoyxona = createChoyxonaStall3D(textures);
    routeChoyxona.position.set(-11.8, 0, -142);
    routeChoyxona.rotation.y = Math.PI / 2;
    escapeWorldGroup.add(routeChoyxona);

    const routeNovvoy = createNovvoyxonaStall3D(textures);
    routeNovvoy.position.set(11.6, 0, -214);
    routeNovvoy.rotation.y = -Math.PI / 2;
    escapeWorldGroup.add(routeNovvoy);

    // Gold Coins on Beshariq Road + Bonus Coins along ADN Zukko Maktabi Sidewalk!
    const goldCoinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14);
    const goldCoinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const escapeCoins: EscapeCoin[] = [];
    for (let z = -12; z >= -578; z -= 10.5) {
      const cx = Math.sin(z * 0.1) * 2.5;
      const m = new THREE.Mesh(goldCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(cx, 0.95, z);
      m.castShadow = true;
      escapeWorldGroup.add(m);
      escapeCoins.push({ mesh: m, x: cx, z, collected: false, phase: z * 0.2 });
    }
    // Bonus Sidewalk Gold Coins right in front of "ADN ZUKKO MAKTABI"
    for (let z = -62; z >= -86; z -= 3.5) {
      const m = new THREE.Mesh(goldCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(-3.7, 0.95, z);
      m.castShadow = true;
      escapeWorldGroup.add(m);
      escapeCoins.push({ mesh: m, x: -3.7, z, collected: false, phase: z * 0.3 });
    }

    // =========================================================================
    // SHARED HERO, BICYCLE, GOLDEN ARROW, PARTICLES & 8D AUDIO
    // =========================================================================
    const hero = createHero3D(textures);
    scene.add(hero.root);

    const heroBicycle = createBicycle3D();
    heroBicycle.group.visible = false;
    hero.root.add(heroBicycle.group);

    const goldenArrow = createGoldenArrow3D();
    goldenArrow.visible = false;
    scene.add(goldenArrow);

    const sunbeams = createSunbeamRig3D();
    scene.add(sunbeams.group);

    const composer = createCinematicComposer(renderer, scene, camera, initW, initH, isSoftwareGl);
    const ambient8D = createSpatial8DAmbient();

    const particles: Particle3D[] = [];
    const particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 70; i++) {
      const mesh = new THREE.Mesh(
        particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xd6b88d, transparent: true, opacity: 0.9 })
      );
      mesh.visible = false;
      scene.add(mesh);
      particles.push({ active: false, mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    const spawnParticle = (x: number, y: number, z: number, colorHex: number) => {
      for (const p of particles) {
        if (!p.active) {
          p.active = true;
          p.life = 0;
          p.maxLife = 0.62;
          p.vx = (Math.random() - 0.5) * 4.5;
          p.vy = 1.6 + Math.random() * 3.2;
          p.vz = (Math.random() - 0.5) * 4.5;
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
    // RUNTIME STATE MACHINE
    // =========================================================================
    const state = {
      phase: 'tug_intro' as Stage4Phase,
      // Tug-of-War state (ropeOffset: -2.8 = Player Wins, +2.8 = Furqat Wins)
      ropeOffset: 0,
      ropeVel: 0,
      powerMeter: 50,
      powerPullCd: 0,
      tugScore: 0,
      tugDustTimer: 0,
      pullStrainAnim: 0,
      shakeTimer: 0,
      // Oqsoqol Exam state
      examStep: 0,
      // Beshariq High-Speed Bicycle Escape state
      px: 0,
      pz: 0,
      py: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      playerYaw: Math.PI,
      camYaw: 0,
      camDragCooldown: 0,
      frontView: false,
      camPos: new THREE.Vector3(0, 3.4, 9.6),
      camLook: new THREE.Vector3(0, 1.35, 0),
      dashTimer: 0,
      dashCooldown: 0,
      dashCdTimer: 0,
      roadCoins: 0,
      hits: 0,
      health: 100,
      iceCreamBoostTimer: 0,
      patirBoostTimer: 0,
      iceCreamClaimed: false,
      clinicHealed: false,
      cityClinicHealed: false,
      buvijonBlessed: false,
      tomoshaAnnounced: false,
      schoolAnnounced: false,
      vatanAnnounced: false,
      beshariqCityAnnounced: false,
      currentLandmark: 'Furqat chiqishi',
      invuln: 0,
      blockerSpawnTimer: 1.8,
      dogSpawnTimer: 4.5,
      trainX: 28,
      trainDir: -1,
      oqPlayerRounds: 0,
      oqRivalRounds: 0,
      oqDashAnim: 0,
      oqTargetLane: 1,
      pedalAngle: 0,
      wheelAngle: 0,
      steerAngle: 0,
      chestOpenProg: 0,
      chestOpening: false,
      dpad: { up: false, down: false, left: false, right: false },
      flashVal: 0,
      hudPushTimer: 0,
      slowMoTimer: 0,
      lastDashFx: 0,
      lastSlowMoFx: false,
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
        life: 1.0,
      });
    };

    const pushHudNow = () => {
      let minDogDist = 99;
      let anyDog = false;
      for (const d of dogPool) {
        if (d.active) {
          anyDog = true;
          minDogDist = Math.min(minDogDist, Math.max(0, Math.round(d.z - state.pz)));
        }
      }
      propsRef.current.onHudChange({
        ropeProgress: Math.round((-state.ropeOffset / 2.8) * 100),
        powerMeter: Math.round(state.powerMeter),
        tugScore: state.tugScore,
        escapeDistanceLeft:
          state.pz <= -578
            ? Math.max(0, Math.round(24 - state.px))
            : Math.max(0, Math.round(state.pz + 584 + 24)),
        dogChasing: anyDog || policeState.active,
        dogDistance: anyDog
          ? minDogDist
          : policeState.active
          ? Math.max(0, Math.round(policeState.z - state.pz))
          : 0,
        roadCoins: state.roadCoins,
        hits: state.hits,
        health: Math.round(state.health),
        iceCreamBoostSec: Math.ceil(state.iceCreamBoostTimer),
        patirBoostSec: Math.ceil(state.patirBoostTimer),
        currentLandmark: state.currentLandmark,
        examStep: state.examStep,
      });
    };

    const layoutTugTeams = () => {
      const ox = state.ropeOffset;
      tugArena.ropeGroup.position.x = ox;

      const lean = -0.22 - Math.min(0.25, state.pullStrainAnim * 0.25);
      // Player at front of Left team (-1.45), facing -X (or leaning back toward -X while gripping rope)
      hero.root.position.set(ox - 1.45, 0, 0);
      hero.root.rotation.set(0, Math.PI / 2, -lean);
      hero.leftArmPivot.rotation.set(-1.35, 0, 0.15);
      hero.rightArmPivot.rotation.set(-1.35, 0, -0.15);
      hero.leftLegPivot.rotation.x = 0.45;
      hero.rightLegPivot.rotation.x = -0.35;
      animateHeroJoints(hero, 'pillow', 0);

      teamTeammates.forEach((tm, idx) => {
        tm.root.position.set(ox - 2.85 - idx * 1.4, 0, idx % 2 === 0 ? 0.16 : -0.16);
        tm.root.rotation.set(0, Math.PI / 2, -lean);
        tm.leftArmPivot.rotation.set(-1.3, 0, 0.12);
        tm.rightArmPivot.rotation.set(-1.3, 0, -0.12);
        tm.leftLegPivot.rotation.x = 0.42;
        tm.rightLegPivot.rotation.x = -0.35;
      });

      furqatRivals.forEach((rv, idx) => {
        rv.root.position.set(ox + 1.45 + idx * 1.4, 0, idx % 2 === 0 ? -0.14 : 0.14);
        rv.root.rotation.set(0, -Math.PI / 2, 0.24);
        rv.leftArmPivot.rotation.set(-1.3, 0, 0.12);
        rv.rightArmPivot.rotation.set(-1.3, 0, -0.12);
        rv.leftLegPivot.rotation.x = 0.42;
        rv.rightLegPivot.rotation.x = -0.35;
      });
    };

    const startTugOfWar = () => {
      setTugLostModal(false);
      state.phase = 'tug_of_war';
      setPhaseLocal('tug_of_war');
      propsRef.current.onPhaseChange('tug_of_war');
      state.ropeOffset = 0;
      state.ropeVel = 0;
      state.powerPullCd = 0;
      state.tugScore = 0;
      state.shakeTimer = 0;
      layoutTugTeams();
      playSound('shout', propsRef.current.muted);
      propsRef.current.onToast('ARQON TORTISH! Tez-tez TORTISH bosing va yashil zonada KUCHLI SILTANISH qiling!');
      pushHudNow();
    };

    const pullRope = () => {
      if (state.phase !== 'tug_of_war') return;
      state.ropeVel -= 0.92;
      state.pullStrainAnim = 0.45;
      state.tugScore += 10;
      playSound('tug', propsRef.current.muted);
      triggerHaptic('pillow_light');
      for (let i = 0; i < 4; i++) {
        spawnParticle(state.ropeOffset - 1.5 - Math.random() * 2.5, 0.25, (Math.random() - 0.5) * 0.8, 0xd6b88d);
      }
      pushHudNow();
    };

    const powerPull = () => {
      if (state.phase !== 'tug_of_war' || state.powerPullCd > 0) return;
      const inGreen = state.powerMeter >= 38 && state.powerMeter <= 62;
      if (inGreen) {
        state.powerPullCd = 1.6;
        state.ropeVel -= 3.55;
        state.pullStrainAnim = 1.0;
        state.shakeTimer = 0.35;
        state.slowMoTimer = 0.24;
        state.tugScore += 55;
        propsRef.current.onCoinsDelta(15);
        triggerHaptic('pillow_heavy');
        playSound('dash', propsRef.current.muted);
        pushBadge(state.ropeOffset - 1.4, 2.5, 0, '⚡ KUCHLI SILTANISH! +15 🪙', '#34D399');
        for (let i = 0; i < 14; i++) {
          spawnParticle(state.ropeOffset - 1.2 - Math.random() * 3.0, 0.3, (Math.random() - 0.5) * 1.1, 0xfbbf24);
        }
      } else {
        state.powerPullCd = 0.9;
        state.ropeVel -= 0.4;
        triggerHaptic('hit');
        playSound('tug', propsRef.current.muted);
        pushBadge(state.ropeOffset - 1.4, 2.3, 0, 'Yashil zonani poylang!', '#FB7185');
      }
      pushHudNow();
    };

    const enterOqsoqolExam = () => {
      state.phase = 'oqsoqol_exam';
      setPhaseLocal('oqsoqol_exam');
      propsRef.current.onPhaseChange('oqsoqol_exam');
      state.examStep = 0;
      setExamStepLocal(0);
      tugArena.ropeGroup.visible = false;
      teamTeammates.forEach((t) => (t.root.visible = false));
      furqatRivals.forEach((r) => (r.root.visible = false));

      hero.root.position.set(-0.9, 0, -0.8);
      hero.root.rotation.set(0, Math.PI * 0.85, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      hero.leftLegPivot.rotation.set(0, 0, 0);
      hero.rightLegPivot.rotation.set(0, 0, 0);
      animateHeroJoints(hero, 'idle', 0);
      furqatOqsoqol.root.position.set(0.7, 0, -2.2);
      furqatOqsoqol.root.rotation.y = -0.35;

      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('G‘alaba! Endi Furqat Oqsoqolning donishmandlik sinovidan o‘ting!');
      pushHudNow();
    };

    const answerExam = (choiceIdx: number) => {
      if (state.phase !== 'oqsoqol_exam') return;
      const cur = EXAM_QUESTIONS[state.examStep];
      if (choiceIdx === cur.correct) {
        triggerHaptic('coin');
        playSound('coin', propsRef.current.muted);
        propsRef.current.onCoinsDelta(25);
        if (state.examStep + 1 < EXAM_QUESTIONS.length) {
          state.examStep++;
          setExamStepLocal(state.examStep);
          pushBadge(0.7, 2.2, -2.2, '✓ TO‘G‘RI! +25 🪙', '#34D399');
          pushHudNow();
        } else {
          // Passed exam -> Award Golden Key!
          state.phase = 'key_reward';
          setPhaseLocal('key_reward');
          propsRef.current.onPhaseChange('key_reward');
          goldenKey.visible = true;
          goldenKey.position.set(-0.1, 1.65, -1.4);
          propsRef.current.onCoinsDelta(50);
          triggerHaptic('win');
          playSound('win', propsRef.current.muted);
          propsRef.current.onToast('🔑 «BESHARIQ XAZINA KALITI» qo‘lga kiritildi! Yo‘l ochildi!');
          pushHudNow();
        }
      } else {
        triggerHaptic('hit');
        playSound('lose', propsRef.current.muted);
        propsRef.current.onToast('Biroz adashdingiz — Oqsoqol so‘ziga quloq solib qayta tanlang!');
      }
    };

    const startBeshariqRide = () => {
      state.phase = 'beshariq_escape';
      setPhaseLocal('beshariq_escape');
      propsRef.current.onPhaseChange('beshariq_escape');
      tugWorldGroup.visible = false;
      escapeWorldGroup.visible = true;
      buvimInteriorGroup.visible = false;
      beshariqParkGroup.visible = false;
      goldenKey.visible = false;
      hero.root.visible = true;
      heroBicycle.group.visible = true;
      goldenArrow.visible = true;

      state.px = 0;
      state.pz = 4;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.frontView = false;
      state.invuln = 0;
      state.hits = 0;
      state.health = 100;
      state.iceCreamBoostTimer = 0;
      state.patirBoostTimer = 0;
      state.iceCreamClaimed = false;
      state.clinicHealed = false;
      state.cityClinicHealed = false;
      state.buvijonBlessed = false;
      state.tomoshaAnnounced = false;
      state.schoolAnnounced = false;
      state.vatanAnnounced = false;
      state.beshariqCityAnnounced = false;
      state.currentLandmark = 'Tomosha mahallasi yo‘li';
      icePickupGroup.visible = true;
      healRing.visible = true;
      cityHealRing.visible = true;
      patirRing.visible = true;
      buvijon.patirBread.visible = true;
      state.roadCoins = 0;
      state.blockerSpawnTimer = 2.0;
      state.dogSpawnTimer = 4.5;
      policeState.active = false;
      policeState.respawnTimer = 9.0;
      policeCar.group.visible = false;
      state.pedalAngle = 0;
      state.wheelAngle = 0;
      state.steerAngle = 0;
      state.flashVal = 0.85;
      setFlashAlpha(0.85);
      setRoadBanner('Tomosha mahallasi va Buvimning uyi tomon haydang! YPX va itlardan qoching!');

      dogPool.forEach((d) => {
        d.active = false;
        d.rig.root.visible = false;
      });
      blockerPool.forEach((b) => {
        b.active = false;
        b.rig.root.visible = false;
      });
      escapeCoins.forEach((c) => {
        c.collected = false;
        c.mesh.visible = true;
      });

      hero.root.scale.set(1, 1, 1);
      hero.root.position.set(0, 0, 4);
      hero.root.rotation.set(0, Math.PI, 0);
      hero.bodyPivot.position.set(0, 1.12, -0.06);
      hero.bodyPivot.rotation.set(0.28, 0, 0);

      state.camPos.set(0, 3.0, 9.8);
      state.camLook.set(0, 1.4, -8);
      playSound('bell', propsRef.current.muted);
      propsRef.current.onToast('🚲 Beshariq yo‘liga chiqdingiz! Buvimning uyi, Gilamlar magazini va Bog‘ oldinda!');
      pushHudNow();
    };

    const enterBuvimVisit = () => {
      state.phase = 'buvim_visit';
      state.buvijonBlessed = true;
      setPhaseLocal('buvim_visit');
      propsRef.current.onPhaseChange('buvim_visit');
      escapeWorldGroup.visible = false;
      buvimInteriorGroup.visible = true;
      heroBicycle.group.visible = false;
      goldenArrow.visible = false;

      hero.root.position.set(-0.6, 0, -0.5);
      hero.root.rotation.set(0, Math.PI * 0.85, 0);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      hero.leftLegPivot.rotation.set(0, 0, 0);
      hero.rightLegPivot.rotation.set(0, 0, 0);
      animateHeroJoints(hero, 'idle', 0);
      triggerHaptic('win');
      playSound('duo', propsRef.current.muted);
    };

    const claimBuvimPatir = () => {
      if (state.phase !== 'buvim_visit') return;
      state.phase = 'beshariq_escape';
      setPhaseLocal('beshariq_escape');
      propsRef.current.onPhaseChange('beshariq_escape');
      buvimInteriorGroup.visible = false;
      escapeWorldGroup.visible = true;
      heroBicycle.group.visible = true;
      goldenArrow.visible = true;

      state.px = 0;
      state.pz = -265;
      state.health = 100;
      state.patirBoostTimer = 8.0;
      patirRing.visible = false;
      buvijon.patirBread.visible = false;
      propsRef.current.onCoinsDelta(50);
      triggerHaptic('win');
      playSound('duo', propsRef.current.muted);

      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, Math.PI, 0);
      hero.bodyPivot.position.set(0, 1.12, -0.06);
      hero.bodyPivot.rotation.set(0.28, 0, 0);
      state.camPos.set(0, 3.0, -259);
      state.camLook.set(0, 1.4, -276);
      setRoadBanner('🫓 Buvijon duo va issiq patir berdilar! Oldinda Beshariq shahri va Bog‘i!');
      propsRef.current.onToast('👵 Buvijoningiz issiq patir va oq fotiha berdilar (+50 🪙, Tezlik +8s)!');
      pushHudNow();
    };

    const enterBeshariqPark = () => {
      state.phase = 'beshariq_park';
      setPhaseLocal('beshariq_park');
      propsRef.current.onPhaseChange('beshariq_park');
      tugWorldGroup.visible = false;
      escapeWorldGroup.visible = false;
      buvimInteriorGroup.visible = false;
      beshariqParkGroup.visible = true;
      goldenArrow.visible = false;
      heroBicycle.group.visible = false;
      beshariqChest.lidPivot.rotation.x = 0;
      chestKeyHolo.visible = true;
      state.chestOpening = false;
      state.chestOpenProg = 0;

      state.oqPlayerRounds = 0;
      state.oqRivalRounds = 0;
      state.oqDashAnim = 0;
      setOqTerakState({
        playerRounds: 0,
        rivalRounds: 0,
        roundLog: '«Oq terakmi, ko‘k terak! Sizdan bizga kim kerak?» — Qanotni tanlab yorib o‘ting!',
        lostMatch: false,
      });

      hero.root.visible = true;
      hero.root.position.set(-4.5, 0, 0);
      hero.root.rotation.set(0, Math.PI / 2, 0);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      hero.leftLegPivot.rotation.set(0, 0, 0);
      hero.rightLegPivot.rotation.set(0, 0, 0);

      state.camPos.set(0, 5.2, 10.6);
      state.camLook.set(0, 1.3, -1.5);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('🌳 Beshariq Bog‘i! «Oq terakmi, ko‘k terak» o‘yinida 3 raund g‘olib bo‘ling!');
      pushHudNow();
    };

    const playOqTerakRound = (laneIdx: 0 | 1 | 2) => {
      if (state.phase !== 'beshariq_park' || state.oqDashAnim > 0) return;
      if (state.oqPlayerRounds >= 3 || state.oqRivalRounds >= 3) return;
      state.oqTargetLane = laneIdx;
      state.oqDashAnim = 0.95;

      // Green timing window boosts break-through rate!
      const inGreen = state.powerMeter >= 30 && state.powerMeter <= 70;
      const winChance = inGreen ? 0.84 : 0.45;
      const won = Math.random() < winChance;

      const laneName = laneIdx === 0 ? 'Chap qanot' : laneIdx === 1 ? 'Markaz' : 'O‘ng qanot';
      if (won) {
        state.oqPlayerRounds++;
        propsRef.current.onCoinsDelta(30);
        triggerHaptic('pillow_heavy');
        playSound('dash', propsRef.current.muted);
        pushBadge(2.5, 2.5, (laneIdx - 1) * 2.2, '💥 ZANJIR YORILDI! +30 🪙', '#34D399');
        for (let i = 0; i < 16; i++) {
          spawnParticle(4.2, 1.1, (laneIdx - 1) * 2.2, 0xfbbf24);
        }
      } else {
        state.oqRivalRounds++;
        triggerHaptic('hit');
        playSound('tug', propsRef.current.muted);
        pushBadge(2.5, 2.5, (laneIdx - 1) * 2.2, '🛡️ Zanjir ushlab qoldi!', '#FB7185');
      }

      const log = won
        ? `✅ ${laneName}dan yorib o‘tdingiz! (${state.oqPlayerRounds}:${state.oqRivalRounds})`
        : `😅 ${laneName} zanjiri mustahkam chiqdi! (${state.oqPlayerRounds}:${state.oqRivalRounds})`;

      setOqTerakState({
        playerRounds: state.oqPlayerRounds,
        rivalRounds: state.oqRivalRounds,
        roundLog: log,
        lostMatch: state.oqRivalRounds >= 3,
      });

      if (state.oqPlayerRounds >= 3) {
        propsRef.current.onUnlockSpeedBoost?.();
        propsRef.current.onToast('🏆 3 raundda g‘olib bo‘ldingiz! Xazina sandig‘i va Tezlik kuchi ochildi!');
        window.setTimeout(() => {
          if (state.phase === 'beshariq_park') {
            state.phase = 'beshariq_chest';
            setPhaseLocal('beshariq_chest');
            propsRef.current.onPhaseChange('beshariq_chest');
            hero.root.position.set(0, 0, -6.5);
            hero.root.rotation.set(0, Math.PI, 0);
            triggerHaptic('win');
            playSound('win', propsRef.current.muted);
            pushHudNow();
          }
        }, 700);
      }
      pushHudNow();
    };

    const retryOqTerak = () => {
      if (state.phase !== 'beshariq_park') return;
      state.oqPlayerRounds = 0;
      state.oqRivalRounds = 0;
      setOqTerakState({
        playerRounds: 0,
        rivalRounds: 0,
        roundLog: 'Yangi o‘yin! Yashil zonada qanotni tanlab zanjirni yoring!',
        lostMatch: false,
      });
    };

    const unlockBeshariqChest = () => {
      if (state.phase !== 'beshariq_chest' || state.chestOpening) return;
      state.chestOpening = true;
      state.chestOpenProg = 0;
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      for (let i = 0; i < 24; i++) {
        spawnParticle((Math.random() - 0.5) * 1.5, 1.2, -9.2, 0xfbbf24);
      }
      pushBadge(0, 2.3, -9.2, '🔑 XAZINA + TEZLIK + OQSOQOL DUOSI! +250 🪙', '#FBBF24');
    };

    const restartAll = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.dashCdTimer = 0;
      state.slowMoTimer = 0;
      state.camDragCooldown = 0;
      state.lastDashFx = 0;
      state.lastSlowMoFx = false;
      setDashFx(0);
      setSlowMoActive(false);
      setTugLostModal(false);
      propsRef.current.onDashCooldownChange(0);
      activeBadges.length = 0;
      setBadges([]);

      tugWorldGroup.visible = true;
      escapeWorldGroup.visible = false;
      buvimInteriorGroup.visible = false;
      beshariqParkGroup.visible = false;
      tugArena.ropeGroup.visible = true;
      teamTeammates.forEach((t) => (t.root.visible = true));
      furqatRivals.forEach((r) => (r.root.visible = true));
      furqatOqsoqol.root.position.set(0, 0, -3.1);
      furqatOqsoqol.root.rotation.y = 0;
      goldenKey.visible = false;
      goldenArrow.visible = false;
      heroBicycle.group.visible = false;
      beshariqChest.lidPivot.rotation.x = 0;
      chestKeyHolo.visible = true;

      state.phase = 'tug_intro';
      setPhaseLocal('tug_intro');
      propsRef.current.onPhaseChange('tug_intro');
      state.ropeOffset = 0;
      state.ropeVel = 0;
      state.examStep = 0;
      setExamStepLocal(0);
      state.chestOpenProg = 0;
      state.chestOpening = false;
      hero.root.scale.set(1, 1, 1);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      layoutTugTeams();
      state.camPos.set(0, 3.4, 9.6);
      state.camLook.set(0, 1.35, 0);
      pushHudNow();
      if (initialTargetRef.current === 'beshariq_escape') {
        startBeshariqRide();
      } else if (initialTargetRef.current === 'beshariq_park') {
        enterBeshariqPark();
      }
    };
    restartRef.current = restartAll;
    if (initialTargetRef.current === 'beshariq_escape') {
      startBeshariqRide();
    } else if (initialTargetRef.current === 'beshariq_park') {
      enterBeshariqPark();
    }

    const doJump = () => {
      if (state.phase === 'tug_intro') startTugOfWar();
      else if (state.phase === 'tug_of_war') pullRope();
      else if (state.phase === 'beshariq_escape') {
        if (state.py <= 0.06) {
          state.vy = 9.8;
          state.py = 0.08;
          triggerHaptic('jump');
          playSound('jump', propsRef.current.muted);
        }
      } else if (state.phase === 'key_reward') startBeshariqRide();
      else if (state.phase === 'buvim_visit') claimBuvimPatir();
      else if (state.phase === 'beshariq_park') playOqTerakRound(1);
      else if (state.phase === 'beshariq_chest') unlockBeshariqChest();
    };

    const doDash = () => {
      if (state.phase === 'tug_of_war') {
        powerPull();
        return;
      }
      if (state.dashCooldown > 0) return;
      if (state.phase === 'beshariq_escape') {
        state.dashTimer = 1.1;
        state.dashCooldown = 3;
        state.dashCdTimer = 1.0;
        propsRef.current.onDashCooldownChange(3);
        triggerHaptic('dash');
        playSound('dash', propsRef.current.muted);
        for (let i = 0; i < 8; i++) {
          spawnParticle(state.px, 0.8, state.pz, 0x38bdf8);
        }
      }
    };

    const toggleFrontView = () => {
      if (state.phase !== 'beshariq_escape') return;
      state.frontView = !state.frontView;
      state.camYaw = state.frontView ? state.playerYaw : 0;
    };

    const clearDirections = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
    };

    const adminComplete = () => {
      if (state.phase === 'finished') return;
      tugWorldGroup.visible = false;
      escapeWorldGroup.visible = false;
      buvimInteriorGroup.visible = false;
      beshariqParkGroup.visible = true;
      heroBicycle.group.visible = false;
      goldenKey.visible = false;
      goldenArrow.visible = false;
      dogPool.forEach((d) => {
        d.active = false;
        d.rig.root.visible = false;
      });
      blockerPool.forEach((b) => {
        b.active = false;
        b.rig.root.visible = false;
      });
      beshariqChest.lidPivot.rotation.x = -1.35;
      chestKeyHolo.visible = false;
      state.chestOpening = false;
      state.phase = 'finished';
      setPhaseLocal('finished');
      propsRef.current.onPhaseChange('finished');
      propsRef.current.onUnlockSpeedBoost?.();
      propsRef.current.onCoinsDelta(250);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('⚡ Admin: Furqat & Beshariq bosqichi yakunlandi (+250 🪙)!');
      pushHudNow();
    };

    controlsRef.current = {
      jump: doJump,
      dash: doDash,
      toggleHide: () => {},
      startTugOfWar,
      pullRope,
      powerPull,
      retryTugOfWar: startTugOfWar,
      answerExam,
      startBeshariqRide,
      claimBuvimPatir,
      playOqTerakRound,
      retryOqTerak,
      unlockBeshariqChest,
      toggleFrontView,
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
      state.camYaw -= dx * 0.007;
      state.camDragCooldown = 2.0;
      state.frontView = false;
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

    // Initialize initial arena arrangement
    layoutTugTeams();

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
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (state.slowMoTimer > 0) state.slowMoTimer = Math.max(0, state.slowMoTimer - rawDt);
      const timeScale = state.slowMoTimer > 0 ? 0.35 : 1.0;
      const dt = rawDt * timeScale;
      elapsed += dt;

      sunbeams.update(elapsed, state.px, state.pz);

      const {
        muted: isMuted,
        speedBoosted: hasTurbo,
        onPhaseChange: notifyPhase,
        onCoinsDelta: addCoins,
        onDashCooldownChange: notifyDashCd,
        onToast: toast,
      } = propsRef.current;

      if (state.flashVal > 0) {
        state.flashVal = Math.max(0, state.flashVal - rawDt * 1.4);
        setFlashAlpha(state.flashVal);
      }

      if (state.dashCooldown > 0) {
        state.dashCdTimer -= rawDt;
        if (state.dashCdTimer <= 0) {
          state.dashCdTimer += 1.0;
          state.dashCooldown = Math.max(0, state.dashCooldown - 1);
          notifyDashCd(state.dashCooldown);
        }
      }
      if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - rawDt);
      if (state.camDragCooldown > 0) state.camDragCooldown = Math.max(0, state.camDragCooldown - rawDt);

      // Crowd clapping animation in World A
      if (tugWorldGroup.visible) {
        for (const v of tugCrowd) {
          const t = elapsed * 9 + v.phase;
          v.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4 + v.phase)) * 0.05;
          v.leftArmPivot.rotation.x = -1.05;
          v.rightArmPivot.rotation.x = -1.05;
          v.leftArmPivot.rotation.y = 0.3 + Math.sin(t) * 0.28;
          v.rightArmPivot.rotation.y = -0.3 - Math.sin(t) * 0.28;
        }
      }

      if (state.phase === 'tug_intro') {
        _vCamTarget.set(Math.sin(elapsed * 0.4) * 3.0, 3.4, 9.6);
        _vLookTarget.set(0, 1.35, 0);
        state.camPos.lerp(_vCamTarget, Math.min(1, 5 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 5 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'tug_of_war') {
        // Oscillate Power Pull Green-Zone Meter
        state.powerMeter = 50 + Math.sin(elapsed * 3.6) * 48;
        if (state.powerPullCd > 0) state.powerPullCd = Math.max(0, state.powerPullCd - dt);
        if (state.pullStrainAnim > 0) state.pullStrainAnim = Math.max(0, state.pullStrainAnim - dt * 1.8);
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - rawDt);

        // Furqat AI constant pull + periodic surge toward +X
        const aiPullForce = 2.05 + Math.sin(elapsed * 2.8) * 0.65;
        state.ropeVel += aiPullForce * dt;
        state.ropeVel *= Math.exp(-3.4 * dt);
        state.ropeOffset = THREE.MathUtils.clamp(state.ropeOffset + state.ropeVel * dt, -3.1, 3.1);

        // Continuous dust particles under both teams' feet
        state.tugDustTimer -= dt;
        if (state.tugDustTimer <= 0) {
          state.tugDustTimer = 0.14;
          spawnParticle(state.ropeOffset - 1.5 - Math.random() * 2.4, 0.18, (Math.random() - 0.5) * 0.6, 0xd6b88d);
          spawnParticle(state.ropeOffset + 1.5 + Math.random() * 2.4, 0.18, (Math.random() - 0.5) * 0.6, 0xd6b88d);
        }

        layoutTugTeams();

        // Camera shake intensifies as red ribbon approaches winning line!
        const lineTension = Math.max(0, (-state.ropeOffset - 1.4) * 0.14);
        const shakeAmt = Math.max(lineTension, state.shakeTimer > 0 ? 0.18 : 0);
        const sx = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
        const sy = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt * 0.7 : 0;
        _vCamTarget.set(state.ropeOffset * 0.45 + sx, 3.15 + sy, 9.2);
        _vLookTarget.set(state.ropeOffset * 0.65, 1.35, 0);
        camera.fov = THREE.MathUtils.damp(camera.fov, state.slowMoTimer > 0 ? 48 : 56, 8, rawDt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 8 * rawDt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 8 * rawDt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        state.hudPushTimer += dt;
        if (state.hudPushTimer >= 0.08) {
          state.hudPushTimer = 0;
          pushHudNow();
        }

        if (state.ropeOffset <= -2.8) {
          addCoins(120);
          enterOqsoqolExam();
        } else if (state.ropeOffset >= 2.8 && !tugLostModal) {
          setTugLostModal(true);
          triggerHaptic('hit');
          playSound('lose', isMuted);
          toast('Furqat jamoasi tortib ketdi! Qaytadan kuchliroq torting!');
        }
      } else if (state.phase === 'oqsoqol_exam') {
        furqatOqsoqol.whisperArmPivot.rotation.x = -0.8 + Math.sin(elapsed * 4) * 0.2;
        _vCamTarget.set(-0.2, 2.05, 1.6);
        _vLookTarget.set(0.1, 1.45, -1.6);
        camera.fov = THREE.MathUtils.damp(camera.fov, 48, 6, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 6 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 6 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'key_reward') {
        goldenKey.rotation.y = elapsed * 2.2;
        goldenKey.position.y = 1.65 + Math.sin(elapsed * 3.5) * 0.14;
        _vCamTarget.set(0, 2.2, 2.1);
        _vLookTarget.set(-0.1, 1.55, -1.4);
        state.camPos.lerp(_vCamTarget, Math.min(1, 5 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 5 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'beshariq_escape') {
        // Realistic 50% Slower Bicycle Escape to Beshariq + Patrol Police + 7 City Landmarks!
        if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - rawDt);
        if (state.iceCreamBoostTimer > 0) state.iceCreamBoostTimer = Math.max(0, state.iceCreamBoostTimer - dt);
        if (state.patirBoostTimer > 0) state.patirBoostTimer = Math.max(0, state.patirBoostTimer - dt);

        // Animate Landmarks, Train, & Clinic Crosses
        school.flagMesh.rotation.y = Math.sin(elapsed * 4.5) * 0.22;
        for (const st of cheeringStudents) {
          const t = elapsed * 8.5 + st.phase;
          st.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4.5 + st.phase)) * 0.06;
          st.leftArmPivot.rotation.x = -1.35 + Math.sin(t) * 0.35;
          st.rightArmPivot.rotation.x = -1.35 - Math.sin(t) * 0.35;
        }
        iceVendor.leftArmPivot.rotation.x = -1.2 + Math.sin(elapsed * 5) * 0.3;
        iceConeHolo.rotation.y = elapsed * 2.4;
        iceConeHolo.position.y = 0.9 + Math.sin(elapsed * 3.5) * 0.14;
        clinic.spinCross.rotation.y = elapsed * 1.9;
        cityClinic.spinCross.rotation.y = elapsed * 1.9;
        buvijon.armPivot.rotation.x = -0.15 + Math.sin(elapsed * 3.2) * 0.12;
        if (state.patirBoostTimer > 0 && Math.random() < 0.35) {
          spawnParticle(state.px + (Math.random() - 0.5) * 0.6, 0.9, state.pz, 0xfbbf24);
        }

        // Animate Passing Train & Flashing Lights at Railway Crossing (z = -444)
        state.trainX += state.trainDir * 11 * dt;
        if (state.trainX < -42) state.trainX = 34;
        railway.trainGroup.position.x = state.trainX;
        const flashOn = Math.floor(elapsed * 4) % 2 === 0;
        railway.redLightA.visible = flashOn;
        railway.redLightB.visible = !flashOn;

        const moveStrafe =
          (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
          (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);
        const moveFwd = keys['w'] || keys['arrowup'] || state.dpad.up ? 1 : 0;
        const brakeSlow = keys['s'] || keys['arrowdown'] || state.dpad.down ? 0.65 : 1.0;

        const healthMult = state.health < 45 ? 0.85 : 1.0;
        const baseSpeed = (hasTurbo ? 13.2 : 11.6) * brakeSlow * healthMult;
        let speedMult = state.dashTimer > 0 ? 1.65 : 1.0;
        if (state.iceCreamBoostTimer > 0) speedMult = Math.max(speedMult, 1.38);
        if (state.patirBoostTimer > 0) speedMult = Math.max(speedMult, 1.56);
        const fwdSpeed = baseSpeed * speedMult;

        if (state.pz <= -578) {
          // Turn RIGHT at z = -584 into Beshariq Bog'i!
          state.vx = THREE.MathUtils.damp(
            state.vx,
            (moveStrafe > 0 || moveFwd > 0 ? 1 : moveStrafe < 0 ? -0.5 : 0.75) * fwdSpeed,
            10,
            dt
          );
          state.px = THREE.MathUtils.clamp(state.px + state.vx * dt, -3.9, 24.5);
          state.pz = THREE.MathUtils.damp(state.pz, -584, 5, dt);
        } else {
          state.vx = THREE.MathUtils.damp(state.vx, moveStrafe * 6.5, 11, dt);
          state.px = THREE.MathUtils.clamp(state.px + state.vx * dt, -3.9, 3.9);
          state.pz -= fwdSpeed * dt;
        }

        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 28 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
          }
        }

        state.pedalAngle += fwdSpeed * 0.72 * dt;
        state.wheelAngle += fwdSpeed * 2.8 * dt;
        state.steerAngle = THREE.MathUtils.damp(state.steerAngle, -moveStrafe * 0.3, 10, dt);

        hero.root.position.set(state.px, state.py, state.pz);
        const targetBikeYaw = state.pz <= -578 ? Math.PI / 2 : Math.PI;
        hero.root.rotation.set(
          0,
          lerpAngle(hero.root.rotation.y, targetBikeYaw - state.steerAngle * 0.35, Math.min(1, 8 * dt)),
          state.steerAngle * 0.45
        );
        hero.root.visible = state.invuln <= 0 || Math.floor(elapsed * 16) % 2 === 0;
        heroBicycle.frontWheel.rotation.x = state.wheelAngle;
        heroBicycle.rearWheel.rotation.x = state.wheelAngle;
        heroBicycle.crankPivot.rotation.x = state.pedalAngle;
        heroBicycle.forkPivot.rotation.y = state.steerAngle;

        hero.bodyPivot.position.set(0, 1.12, -0.06);
        hero.bodyPivot.rotation.set(0.28, 0, 0);
        hero.leftArmPivot.rotation.set(-0.98, 0, 0.08);
        hero.rightArmPivot.rotation.set(-0.98, 0, -0.08);
        hero.leftLegPivot.rotation.x = -0.45 + Math.sin(state.pedalAngle) * 0.42;
        hero.rightLegPivot.rotation.x = -0.45 - Math.sin(state.pedalAngle) * 0.42;
        animateHeroJoints(hero, state.py > 0.12 ? 'jump' : 'bike', state.pedalAngle);
        hero.contactShadow.position.y = -state.py + 0.025;

        // Landmark Progression & Authentic Interactive Stops
        if (!state.tomoshaAnnounced && state.pz <= -22) {
          state.tomoshaAnnounced = true;
          state.currentLandmark = 'Tomosha mahallasi';
          setRoadBanner('🏡 TOMOSHA MAHALLASIDASIZ! Oldinda ADN Zukko Maktabi va Buvimning uyi!');
          pushBadge(state.px, 2.2, state.pz, '🏡 TOMOSHA MAHALLASI!', '#34D399');
        }
        if (!state.schoolAnnounced && state.pz <= -60) {
          state.schoolAnnounced = true;
          state.currentLandmark = 'ADN Zukko Maktabi';
          setRoadBanner('🏫 ADN ZUKKO MAKTABI! Chap yo‘lakdan bonus tangalarni tering!');
          toast('🏫 ADN Zukko Maktabi o‘quvchilari sizni olqishlamoqda!');
        }
        if (!state.iceCreamClaimed && state.pz <= -120 && state.pz >= -129 && state.px >= 0.4) {
          state.iceCreamClaimed = true;
          state.currentLandmark = 'Muzqaymoq sotuvchisi';
          state.iceCreamBoostTimer = 6.0;
          state.dashCooldown = 0;
          notifyDashCd(0);
          state.health = Math.min(100, state.health + 15);
          icePickupGroup.visible = false;
          triggerHaptic('coin');
          playSound('coin', isMuted);
          for (let i = 0; i < 16; i++) {
            spawnParticle(state.px, 1.2, state.pz, 0xfb7185);
          }
          setRoadBanner('🍦 MUZQAYMOQ OLINDI! Energiya va tezlik +6 soniyaga oshdi!');
          pushBadge(state.px, 2.3, state.pz, '🍦 TEZLIK VA ENERGIYA +6s!', '#FB7185');
        }
        if (!state.vatanAnnounced && state.pz <= -156) {
          state.vatanAnnounced = true;
          state.currentLandmark = 'Vatan mahallasi';
          setRoadBanner('🏘️ VATAN MAHALLASI! Oldinda o‘ngda DOKTORXONA bor!');
          pushBadge(state.px, 2.2, state.pz, '🏘️ VATAN MAHALLASI!', '#38BDF8');
        }
        if (!state.clinicHealed && state.pz <= -196 && state.pz >= -208 && state.px >= -0.6) {
          state.clinicHealed = true;
          state.currentLandmark = 'Doktorxona';
          state.health = 100;
          healRing.visible = false;
          addCoins(20);
          triggerHaptic('win');
          playSound('win', isMuted);
          setRoadBanner('🏥 DOKTORXONA! Sog‘liq 100% tiklandi! Oldinda Buvimning uyi!');
          pushBadge(state.px, 2.35, state.pz, '🏥 SOG‘LIQ 100%! +20 🪙', '#10B981');
        }
        // Enter Buvimning Uyi to greet Buvijon!
        let stage4PhaseChanged = false;
        if (!state.buvijonBlessed && state.pz <= -252 && state.pz >= -263) {
          enterBuvimVisit();
          stage4PhaseChanged = true;
        }
        if (!stage4PhaseChanged && !state.beshariqCityAnnounced && state.pz <= -302) {
          state.beshariqCityAnnounced = true;
          state.currentLandmark = 'Beshariq · Gilamlar magazini';
          setRoadBanner('🏙️ BESHARIQQA XUSH KELIBSIZ! Gilamlar magazini, Musiqa maktabi va Poyezd yo‘li!');
          pushBadge(state.px, 2.4, state.pz, '🏁 BESHARIQ SHAHRI!', '#34D399');
        } else if (state.pz <= -570) {
          state.currentLandmark = 'O‘ngga buriling → Beshariq Bog‘i!';
          setRoadBanner('🌳 O‘NGGA BURILING → BESHARIQ BOG‘I («Oq terakmi, ko‘k terak»)!')
        } else if (state.pz <= -514) {
          state.currentLandmark = 'Ishonch Kredit va Doktorxona';
        } else if (state.pz <= -474) {
          state.currentLandmark = 'Beshariq Domlari';
        } else if (state.pz <= -438) {
          state.currentLandmark = 'Poyezd yo‘li (Temir yo‘l)';
        } else if (state.pz <= -400) {
          state.currentLandmark = 'Merhaba Kredit';
        } else if (state.pz <= -364) {
          state.currentLandmark = 'Musiqa maktabi';
        }

        if (!state.cityClinicHealed && state.pz <= -516 && state.pz >= -528 && state.px >= -0.6) {
          state.cityClinicHealed = true;
          state.health = 100;
          cityHealRing.visible = false;
          addCoins(20);
          triggerHaptic('win');
          playSound('win', isMuted);
          pushBadge(state.px, 2.35, state.pz, '🏥 SHAHAR DOKTORXONASI +100%!', '#10B981');
        }

        // Train hazard check at Railway Crossing (z = -444)
        if (Math.abs(state.pz + 444) < 1.35 && Math.abs(state.trainX + 6 - state.px) < 11.5 && state.py < 1.6 && state.invuln <= 0) {
          state.invuln = 1.6;
          state.health = Math.max(0, state.health - 30);
          state.shakeTimer = 0.4;
          triggerHaptic('hit');
          playSound('lose', isMuted);
          pushBadge(state.px, 2.3, state.pz, '🚂 POYEZD YO‘LI! -30%', '#FB7185');
        }

        // 1) Spawn & Update Barking Village Dogs chasing from behind!
        state.dogSpawnTimer -= dt;
        if (state.dogSpawnTimer <= 0 && state.pz > -555) {
          state.dogSpawnTimer = 7.5 + Math.random() * 3.5;
          const slot = dogPool.find((d) => !d.active);
          if (slot) {
            slot.active = true;
            slot.x = THREE.MathUtils.clamp(state.px + (Math.random() - 0.5) * 2.2, -3.2, 3.2);
            slot.z = state.pz + 14.5;
            slot.barkCd = 0;
            slot.rig.root.position.set(slot.x, 0, slot.z);
            slot.rig.root.visible = true;
            toast('🐕 Mahalla iti quvmoqda! TEZLANISH (Shift) bilan qoching!');
          }
        }
        for (const d of dogPool) {
          if (!d.active) continue;
          d.z -= 12.2 * dt;
          d.x = THREE.MathUtils.damp(d.x, state.px, 2.8, dt);
          d.rig.root.position.set(d.x, Math.abs(Math.sin(elapsed * 16)) * 0.14, d.z);
          const gallop = Math.sin(elapsed * 18) * 0.75;
          d.rig.legFL.rotation.x = gallop;
          d.rig.legFR.rotation.x = gallop * 0.9;
          d.rig.legBL.rotation.x = -gallop;
          d.rig.legBR.rotation.x = -gallop * 0.9;
          d.rig.tailPivot.rotation.z = Math.sin(elapsed * 20) * 0.3;

          d.barkCd -= dt;
          if (d.barkCd <= 0 && d.z - state.pz < 14) {
            d.barkCd = 1.05;
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              d.x,
              d.z
            );
            playSound('bark', isMuted, sp.pan, sp.distance);
          }

          if (d.z > state.pz + 22) {
            d.active = false;
            d.rig.root.visible = false;
            addCoins(15);
            pushBadge(state.px, 2.2, state.pz, '💨 ITDAN QUTULDINGIZ! +15 🪙', '#34D399');
          } else if (state.invuln <= 0 && Math.abs(d.z - state.pz) < 1.35 && Math.abs(d.x - state.px) < 1.15 && state.py < 0.9) {
            state.invuln = 1.6;
            state.hits++;
            state.health = Math.max(0, state.health - 20);
            state.shakeTimer = 0.35;
            d.z += 9.5;
            triggerHaptic('hit');
            playSound('bark', isMuted);
            pushBadge(state.px, 2.2, state.pz, '🐕 IT TISHLADI! -20% SOG‘LIQ', '#FB7185');
          }
        }

        // 2) Patrol Police Car (YPX) trying to pull player over! If caught -> restart Stage 5!
        if (!policeState.active && state.pz < -40 && state.pz > -550) {
          policeState.respawnTimer -= dt;
          if (policeState.respawnTimer <= 0) {
            policeState.active = true;
            policeState.x = state.px > 0 ? -2.2 : 2.2;
            policeState.z = state.pz + 18;
            policeState.sirenTimer = 0;
            policeCar.group.position.set(policeState.x, 0, policeState.z);
            policeCar.group.visible = true;
            toast('🚨 YPX Patrul mashinasi to‘xtatmoqchi! Chap bering yoki TEZLANISH bosing!');
          }
        }
        if (policeState.active) {
          policeState.z -= 12.8 * dt;
          policeState.x = THREE.MathUtils.damp(policeState.x, state.px, 1.85, dt);
          policeCar.group.position.set(policeState.x, 0, policeState.z);
          policeCar.redBeacon.visible = Math.floor(elapsed * 8) % 2 === 0;
          policeCar.blueBeacon.visible = !policeCar.redBeacon.visible;
          policeCar.wheels.forEach((w) => {
            w.rotation.x += 12 * dt;
          });
          policeState.sirenTimer -= dt;
          if (policeState.sirenTimer <= 0) {
            policeState.sirenTimer = 1.6;
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              policeState.x,
              policeState.z
            );
            playSound('siren', isMuted, sp.pan, sp.distance);
          }

          if (policeState.z < state.pz - 14 || policeState.z > state.pz + 26 || state.pz <= -572) {
            policeState.active = false;
            policeState.respawnTimer = 11.0;
            policeCar.group.visible = false;
            addCoins(25);
            pushBadge(state.px, 2.3, state.pz, '🚓 PATRULDAN QOCHDINGIZ! +25 🪙', '#38BDF8');
          } else if (
            !stage4PhaseChanged &&
            Math.abs(policeState.z - state.pz) < 2.1 &&
            Math.abs(policeState.x - state.px) < 1.35 &&
            state.py < 1.1
          ) {
            triggerHaptic('hit');
            playSound('lose', isMuted);
            toast('🚨 YPX Patruli ushlab oldi! 5-bosqich boshidan boshlandi!');
            startBeshariqRide();
            stage4PhaseChanged = true;
          }
        }

        // 3) Spawn & Update Mischievous Rival Kids running onto road to block path!
        state.blockerSpawnTimer -= dt;
        if (state.blockerSpawnTimer <= 0 && state.pz > -565) {
          state.blockerSpawnTimer = 1.55 + Math.random() * 0.9;
          const slot = blockerPool.find((b) => !b.active);
          if (slot) {
            slot.active = true;
            slot.baseX = (Math.random() - 0.5) * 4.8;
            slot.x = slot.baseX;
            slot.z = state.pz - 64;
            slot.swayAmp = 1.1 + Math.random() * 1.4;
            slot.dodged = false;
            slot.rig.root.position.set(slot.x, 0, slot.z);
            slot.rig.root.visible = true;
          }
        }
        for (const b of blockerPool) {
          if (!b.active) continue;
          b.x = THREE.MathUtils.clamp(
            b.baseX + Math.sin(elapsed * b.swayFreq + b.phase) * b.swayAmp,
            -3.7,
            3.7
          );
          b.rig.root.position.set(b.x, 0, b.z);
          b.rig.root.rotation.y = Math.cos(elapsed * b.swayFreq + b.phase) > 0 ? Math.PI * 0.35 : -Math.PI * 0.35;
          b.rig.leftArmPivot.rotation.x = -2.2 + Math.sin(elapsed * 10 + b.phase) * 0.3;
          b.rig.rightArmPivot.rotation.x = -2.2 - Math.sin(elapsed * 10 + b.phase) * 0.3;

          if (b.z > state.pz + 10) {
            b.active = false;
            b.rig.root.visible = false;
            continue;
          }
          if (!b.dodged && b.z > state.pz + 1.5 && Math.abs(b.x - state.px) >= 1.15) {
            b.dodged = true;
            addCoins(10);
            pushBadge(state.px, 2.0, state.pz, '✨ CHAP BERDINGIZ! +10 🪙', '#38BDF8');
          }
          if (state.invuln <= 0 && Math.abs(b.z - state.pz) < 1.25 && Math.abs(b.x - state.px) < 1.05 && state.py < 1.05) {
            state.invuln = 1.4;
            state.hits++;
            state.health = Math.max(0, state.health - 20);
            state.shakeTimer = 0.35;
            triggerHaptic('hit');
            playSound('lose', isMuted);
            spawnParticle(state.px, 1.0, state.pz, 0xef4444);
            pushBadge(state.px, 2.2, state.pz, '💥 TO‘SIQQA URILDI! -20%', '#FB7185');
          }
        }

        // Crash check: if health drops to 0, restart Stage 5!
        if (!stage4PhaseChanged && state.health <= 0) {
          triggerHaptic('hit');
          playSound('lose', isMuted);
          toast('💥 Energiya tugadi! 5-bosqich boshidan boshlandi!');
          startBeshariqRide();
          stage4PhaseChanged = true;
        }

        // Collect Escape Coins (Road & ADN Zukko Maktabi Sidewalk)
        for (const c of escapeCoins) {
          if (c.collected) continue;
          c.mesh.rotation.y = elapsed * 3.0 + c.phase;
          if (Math.hypot(state.px - c.x, state.pz - c.z) < 1.65 && state.py < 1.5) {
            c.collected = true;
            c.mesh.visible = false;
            state.roadCoins++;
            addCoins(10);
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              c.x,
              c.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            spawnParticle(c.x, 1.0, c.z, 0xfbbf24);
            pushBadge(c.x, 1.9, c.z, '+10 🪙', '#FBBF24');
          }
        }

        if (!stage4PhaseChanged) {
          const arrowTargetX = state.pz <= -575 ? 24 : 0;
          const arrowTargetZ = state.pz <= -575 ? -584 : -584;
          goldenArrow.visible = true;
          goldenArrow.position.set(state.px, state.py + 2.75 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
          goldenArrow.rotation.y = Math.atan2(arrowTargetX - state.px, arrowTargetZ - state.pz);

          if (!state.frontView && !dragging && state.camDragCooldown <= 0 && state.pz > -575) {
            state.camYaw = lerpAngle(state.camYaw, 0, Math.min(1, 3.2 * dt));
          }
          const sx = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.24 : 0;
          const sinCam = Math.sin(state.camYaw);
          const cosCam = Math.cos(state.camYaw);
          const distCam = state.frontView ? 3.5 : 5.8;
          if (state.pz <= -575) {
            _vCamTarget.set(state.px - 5.5, state.py + 3.0, state.pz + sx);
            _vLookTarget.set(state.px + 10, 1.45, -584);
          } else {
            _vCamTarget.set(
              state.px + sinCam * distCam + sx,
              state.py + (state.frontView ? 1.85 : 2.95),
              state.pz + cosCam * distCam
            );
            _vLookTarget.set(state.px * 0.65, 1.45, state.pz - (state.frontView ? -2 : 12));
          }
          const boostFov = state.dashTimer > 0 || state.patirBoostTimer > 0 ? 70 : state.iceCreamBoostTimer > 0 ? 66 : 60;
          camera.fov = THREE.MathUtils.damp(camera.fov, boostFov, 8, dt);
          camera.updateProjectionMatrix();
          state.camPos.lerp(_vCamTarget, Math.min(1, 10 * dt));
          state.camLook.lerp(_vLookTarget, Math.min(1, 12 * dt));
          camera.position.copy(state.camPos);
          camera.lookAt(state.camLook);

          sunLight.position.set(state.px + 14, 28, state.pz + 14);
          sunLight.target.position.set(state.px, 0, state.pz - 10);
          sunLight.target.updateMatrixWorld();

          state.hudPushTimer += dt;
          if (state.hudPushTimer >= 0.18) {
            state.hudPushTimer = 0;
            pushHudNow();
          }
        }

        // Reached Beshariq Bog'i on Right Turn!
        if (!stage4PhaseChanged && state.pz <= -575 && state.px >= 18) {
          dogPool.forEach((d) => {
            d.active = false;
            d.rig.root.visible = false;
          });
          blockerPool.forEach((b) => {
            b.active = false;
            b.rig.root.visible = false;
          });
          policeState.active = false;
          policeCar.group.visible = false;
          enterBeshariqPark();
        }
      } else if (state.phase === 'buvim_visit') {
        interiorBuvijon.armPivot.rotation.x = -0.25 + Math.sin(elapsed * 3.5) * 0.15;
        _vCamTarget.set(-1.1, 2.2, 2.3);
        _vLookTarget.set(0.2, 1.45, -2.5);
        camera.fov = THREE.MathUtils.damp(camera.fov, 50, 6, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 6 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 6 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'beshariq_park') {
        // Oscillate Timing Power Meter for "Oq terakmi, ko'k terak"
        state.powerMeter = 50 + Math.sin(elapsed * 3.8) * 48;
        if (powerNeedleRef.current) {
          powerNeedleRef.current.style.left = `${state.powerMeter.toFixed(1)}%`;
        }
        if (state.oqDashAnim > 0) {
          state.oqDashAnim = Math.max(0, state.oqDashAnim - dt);
          const p = 1 - state.oqDashAnim / 0.95;
          const arcX = -4.5 + Math.sin(p * Math.PI) * 8.6;
          const arcZ = (state.oqTargetLane - 1) * 2.2 * Math.sin(p * Math.PI);
          hero.root.position.set(arcX, 0, arcZ);
          hero.leftLegPivot.rotation.x = Math.sin(elapsed * 18) * 0.85;
          hero.rightLegPivot.rotation.x = -Math.sin(elapsed * 18) * 0.85;
          animateHeroJoints(hero, 'run', elapsed * 18);
        } else {
          hero.root.position.set(-4.5, 0, 0);
          hero.leftLegPivot.rotation.x = 0;
          hero.rightLegPivot.rotation.x = 0;
          animateHeroJoints(hero, 'idle', 0);
        }
        beshariqOqsoqol.whisperArmPivot.rotation.x = -0.7 + Math.sin(elapsed * 4) * 0.2;
        kokTeamRigs.forEach((kr, idx) => {
          kr.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4 + idx)) * 0.04;
        });

        _vCamTarget.set(0, 5.4, 10.6);
        _vLookTarget.set(0, 1.35, -1.5);
        camera.fov = THREE.MathUtils.damp(camera.fov, 54, 6, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 5 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 6 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        state.hudPushTimer += dt;
        if (state.hudPushTimer >= 0.08) {
          state.hudPushTimer = 0;
          pushHudNow();
        }
      } else if (state.phase === 'beshariq_chest') {
        chestKeyHolo.rotation.y = elapsed * 2.8;
        chestKeyHolo.position.y = 1.85 + Math.sin(elapsed * 4) * 0.14;
        if (state.chestOpening) {
          state.chestOpenProg = Math.min(1, state.chestOpenProg + dt * 1.4);
          beshariqChest.lidPivot.rotation.x = -state.chestOpenProg * 1.35;
          chestKeyHolo.visible = false;
          if (state.chestOpenProg >= 1) {
            state.chestOpening = false;
            state.phase = 'finished';
            setPhaseLocal('finished');
            notifyPhase('finished');
            propsRef.current.onUnlockSpeedBoost?.();
            addCoins(250);
            triggerHaptic('win');
            playSound('win', isMuted);
            toast('🏆 TABRIKLAYMIZ! Xazina, Tezlik Kuchi va Oqsoqol Duosi olindi (+250 🪙)!');
            pushHudNow();
          }
        }
        _vCamTarget.set(1.6, 2.5, -3.5);
        _vLookTarget.set(0, 1.35, -8.5);
        camera.fov = THREE.MathUtils.damp(camera.fov, 52, 6, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 5 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 5 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      }

      // Particles & Badges
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vy -= 7.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - p.life / p.maxLife;
      }

      badgeTick += rawDt;
      for (let i = activeBadges.length - 1; i >= 0; i--) {
        activeBadges[i].life -= dt;
        activeBadges[i].worldY += 1.3 * dt;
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

      const dashAmt = state.dashTimer > 0 ? Math.min(1, state.dashTimer / 1.1) : 0;
      const slowMoAmt = state.slowMoTimer > 0 ? Math.min(1, state.slowMoTimer / 0.25) : 0;
      const slowMoNow = slowMoAmt > 0.05;
      if (Math.abs(dashAmt - state.lastDashFx) > 0.05 || (dashAmt === 0 && state.lastDashFx !== 0)) {
        state.lastDashFx = dashAmt;
        setDashFx(dashAmt);
      }
      if (slowMoNow !== state.lastSlowMoFx) {
        state.lastSlowMoFx = slowMoNow;
        setSlowMoActive(slowMoNow);
      }

      ambient8D.update({
        muted: isMuted,
        waterGain: 0,
        windGain: state.phase === 'beshariq_escape' ? (state.dashTimer > 0 ? 0.14 : 0.06) : 0,
        windPan: 0,
        musicGain: state.phase === 'beshariq_escape' ? 0.015 : 0.028,
        musicPan: 0,
      });

      composer.setEffects(dashAmt, slowMoAmt);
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

  const activeExamQ = EXAM_QUESTIONS[examStepLocal] || EXAM_QUESTIONS[0];

  return (
    <div className="relative w-full h-full min-h-[360px] overflow-hidden bg-amber-950/40 select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <SensoryOverlay7D dashIntensity={dashFx} splashIntensity={0} slowMoActive={slowMoActive} />

      {phaseLocal === 'beshariq_escape' && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          className="pointer-events-none absolute top-3 inset-x-0 mx-auto w-fit max-w-[92%] z-10 rounded-xl border border-amber-400/60 px-4 py-1.5 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-amber-300">{roadBanner}</div>
        </div>
      )}

      {phaseLocal === 'tug_intro' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.8)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.96)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">🪢💪</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              Furqat · Navbahor Mahallasi: Arqon Tortish
            </h3>
            <p className="text-xs md:text-sm text-emerald-100 leading-relaxed">
              Furqat jamoasiga qarshi arqon tortishda g‘olib bo‘ling! Tez-tez <b>TORTISH</b> bosing
              va o‘lchagich <b>yashil zonaga</b> kirganda <b>KUCHLI SILTANISH</b> qiling!
            </p>
            <button
              onClick={() => controlsRef.current?.startTugOfWar()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              Arqon Tortishni Boshlash! 🪢 →
            </button>
          </div>
        </div>
      )}

      {tugLostModal && phaseLocal === 'tug_of_war' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.82)' }}
          className="absolute inset-0 z-20 flex items-center justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
            className="border-2 border-rose-400 rounded-3xl p-5 max-w-sm w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">😅🪢</div>
            <h3 className="text-lg font-black text-rose-300">Furqat jamoasi ustun keldi!</h3>
            <p className="text-xs text-stone-300">
              Yashil zonani poylab KUCHLI SILTANISH va tez TORTISHni uyg‘unlashtiring!
            </p>
            <button
              onClick={() => controlsRef.current?.retryTugOfWar()}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm"
            >
              Qaytadan urinish ↻
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'oqsoqol_exam' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.78)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-4"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.97)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-lg w-full space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between text-xs font-extrabold text-amber-300">
              <span>👴 Furqat Oqsoqoli Sinovi</span>
              <span>Savol {examStepLocal + 1} / {EXAM_QUESTIONS.length}</span>
            </div>
            <p className="text-sm md:text-base font-bold text-white leading-snug">{activeExamQ.q}</p>
            <div className="grid grid-cols-1 gap-2">
              {activeExamQ.options.map((opt, idx) => (
                <button
                  key={opt}
                  onClick={() => controlsRef.current?.answerExam(idx)}
                  className="w-full text-left px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/40 text-xs md:text-sm font-bold text-emerald-100 transition-colors"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phaseLocal === 'key_reward' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.8)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.96)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">🔑✨</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              «BESHARIQ XAZINA KALITI» SIZNIKI!
            </h3>
            <p className="text-xs md:text-sm text-emerald-100 leading-relaxed">
              Oqsoqol maxfiy yo‘lni ochdi (+50 🪙)! Beshariq yo‘lida mahalla itlaridan{' '}
              <b>TEZLANISH (Shift)</b> bilan qochib, sho‘x bolalarga <b>chap bering</b>!
            </p>
            <button
              onClick={() => controlsRef.current?.startBeshariqRide()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              🚲 Beshariqqa Yo‘l Olish! →
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'buvim_visit' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.8)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(120, 53, 15, 0.97)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">👵🫓🤲</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              Buvimning Uyi · Tomosha Mahallasi
            </h3>
            <p className="text-xs md:text-sm text-amber-100 leading-relaxed">
              «Keldingmi, bolajonim! Mana senga yangi yopilgan <b>issiq patir</b> va buvijoning
              duosi. Yo‘ling oq, qadaming dadil bo‘lsin! (+50 🪙, Tezlik +8s)»
            </p>
            <button
              onClick={() => controlsRef.current?.claimBuvimPatir()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              🫓 Issiq patir va duo olish →
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'beshariq_park' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-4"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.97)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-lg w-full space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between text-xs font-black">
              <span className="text-emerald-300">
                Sizning jamoa: {oqTerakState.playerRounds}/3
              </span>
              <span className="text-amber-300">🌳 OQ TERAKMI, KO‘K TERAK!</span>
              <span className="text-sky-300">Raqib: {oqTerakState.rivalRounds}/3</span>
            </div>

            <p className="text-xs md:text-sm font-bold text-white text-center">
              {oqTerakState.roundLog}
            </p>

            {/* Timing Zone Bar */}
            <div className="relative h-4 rounded-full bg-slate-900 border border-white/20 overflow-hidden">
              <div
                style={{ left: '30%', width: '40%' }}
                className="absolute inset-y-0 bg-emerald-500/45 border-x border-emerald-300"
              />
              <div
                ref={powerNeedleRef}
                style={{
                  left: '50%',
                  width: '10px',
                  transform: 'translateX(-50%)',
                }}
                className="absolute inset-y-0 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.95)]"
              />
            </div>

            {oqTerakState.lostMatch ? (
              <button
                onClick={() => controlsRef.current?.retryOqTerak()}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
              >
                Qaytadan o‘ynash ↻
              </button>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => controlsRef.current?.playOqTerakRound(0)}
                  className="py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs shadow-md"
                >
                  ⬅️ Chap qanot
                </button>
                <button
                  onClick={() => controlsRef.current?.playOqTerakRound(1)}
                  className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md"
                >
                  🏃 Markaz (Space)
                </button>
                <button
                  onClick={() => controlsRef.current?.playOqTerakRound(2)}
                  className="py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs shadow-md"
                >
                  O‘ng qanot ➡️
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {phaseLocal === 'beshariq_chest' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.78)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.96)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">🔑📦</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              Beshariq Bog‘i · Xazina Sandig‘i!
            </h3>
            <p className="text-xs md:text-sm text-emerald-100">
              «Oq terakmi, ko‘k terak» g‘alabasi bilan sandiqni ochib, <b>Beshariq Norin</b>, Tezlik
              Kuchi va Oqsoqol duosini oling!
            </p>
            <button
              onClick={() => controlsRef.current?.unlockBeshariqChest()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              🍜 Beshariq Norin va Xazinani Olish!
            </button>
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
