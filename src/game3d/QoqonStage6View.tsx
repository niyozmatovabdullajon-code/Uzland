import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gender, Outfit } from '../game/types';
import { Lang } from '../game/uzlandData';
import { triggerHaptic } from '../game/haptics';
import { computeStereoSpatial, createSpatial8DAmbient, playSound } from '../game/sound';
import { createCinematicComposer, createSunbeamRig3D } from './cinemaFx';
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
  createStreetLamp3D,
  VillagerRig3D,
} from './models';
import { createBicycle3D, createVillageHouse3D } from './furqatModels';
import {
  createKhudoyorKhanPalace3D,
  createQoqonLandmark3D,
  createSpecializedSchool3D,
  createVillageSignBoard3D,
} from './stage6Models';
import {
  createChoyxonaStall3D,
  createMovingUzbekCar3D,
  createNovvoyxonaStall3D,
} from './uzlandProps';
import { RoyalArcheryModal } from '../game/RoyalArcheryModal';
import { DirectionKey, Nursux3DControls } from './Nursux3DView';

export type Stage6Phase = 'highway' | 'bekobod_rest' | 'qoqon_city' | 'archery' | 'finished';

export type Stage6Target = 'highway' | 'bekobod_school' | 'qoqon_city';

export interface Stage6HudState {
  distanceLeft: number;
  roadCoins: number;
  currentLandmark: string;
  cheeringKidsCount: number;
  restedAtSchool: boolean;
}

export interface Stage6Controls extends Nursux3DControls {
  finishRest: () => void;
  passArchery: () => void;
  toggleFrontView: () => void;
  adminComplete: () => void;
}

interface QoqonStage6ViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
  muted: boolean;
  lang?: Lang;
  runKey: number;
  initialTarget?: Stage6Target;
  controlsRef: React.MutableRefObject<Stage6Controls | null>;
  onPhaseChange: (phase: Stage6Phase) => void;
  onHudChange: (hud: Stage6HudState) => void;
  onCoinsDelta: (delta: number) => void;
  onDashCooldownChange: (sec: number) => void;
  onToast: (msg: string) => void;
}

interface RoadCoin6 {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface CheeringKidFollower {
  rig: ChaserRig3D;
  offsetX: number;
  offsetZ: number;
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

const PALACE_TARGET_Z = -418;

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export const QoqonStage6View: React.FC<QoqonStage6ViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
  muted,
  lang = 'uz',
  runKey,
  initialTarget = 'highway',
  controlsRef,
  onPhaseChange,
  onHudChange,
  onCoinsDelta,
  onDashCooldownChange,
  onToast,
}) => {
  const initialTargetRef = useRef<Stage6Target>(initialTarget);
  initialTargetRef.current = initialTarget;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phaseLocal, setPhaseLocal] = useState<Stage6Phase>('highway');
  const [roadBanner, setRoadBanner] = useState(
    '6-Bosqich: Gorskiy → Ardaxshon → Qo‘qonboy → Bekobod → Qo‘qon!'
  );
  const [badges, setBadges] = useState<FloatingBadge[]>([]);
  const [dashFx, setDashFx] = useState(0);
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
      return /swiftshader|llvmpipe|software/i.test(gpu);
    })();

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(240, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 130, 350);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.1, 460);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Balanced Natural Daylight Lighting
    scene.add(new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48));
    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.42);
    sunLight.position.set(16, 28, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = isSoftwareGl ? 512 : 1024;
    sunLight.shadow.mapSize.height = isSoftwareGl ? 512 : 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    const d = 28;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(anisotropy);
    const extraTextures: THREE.Texture[] = [];

    // =========================================================================
    // STAGE 6 ROUTE: GORSKIY -> ARDAXSHON -> QO'QONBOY -> BEKOBOD -> QO'QON
    // =========================================================================
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x3f8f47,
      map: textures.grass,
      roughness: 0.88,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 560), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -235);
    ground.receiveShadow = true;
    worldGroup.add(ground);

    const regTex = <T extends THREE.Texture>(t: T): T => {
      extraTextures.push(t);
      return t;
    };

    const avenueAsphalt = regTex(cloneRepeatedTexture(textures.asphalt, 1.5, 48));
    const avenueAsphaltBump = regTex(cloneRepeatedTexture(textures.asphaltBump, 1.5, 48));
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: avenueAsphalt,
      bumpMap: avenueAsphaltBump,
      bumpScale: 0.032,
      roughness: 0.78,
    });
    const avenue = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 480), asphaltMat);
    avenue.rotation.x = -Math.PI / 2;
    avenue.position.set(0, 0.01, -210);
    avenue.receiveShadow = true;
    worldGroup.add(avenue);

    // Concrete Sidewalks & Crisp White Dashed Centerline
    const curbTex = regTex(cloneRepeatedTexture(textures.concrete, 1, 60));
    const curbBumpTex = regTex(cloneRepeatedTexture(textures.concreteBump, 1, 60));
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      bumpMap: curbBumpTex,
      bumpScale: 0.025,
      color: 0xe2e8f0,
      roughness: 0.8,
    });
    [-6.2, 6.2].forEach((cx) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 480), curbMat);
      curb.position.set(cx, 0.07, -210);
      curb.receiveShadow = true;
      worldGroup.add(curb);
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
    for (let z = 6; z >= -408; z -= 6.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 3.0), stripeMat);
      dash.position.set(0, 0.02, z);
      worldGroup.add(dash);
    }

    // Grand Paved Courtyard in front of Khudoyor Khan Palace (z = -408..-455)
    const plazaTex = regTex(cloneRepeatedTexture(textures.concrete, 8, 8));
    const plazaMat = new THREE.MeshStandardMaterial({
      map: plazaTex,
      color: 0xf5e8c7,
      roughness: 0.72,
    });
    const plaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 48), plazaMat);
    plaza.position.set(0, 0.05, -428);
    plaza.receiveShadow = true;
    worldGroup.add(plaza);

    // Roadside Mulberry / Poplar Trees, Organic Bushes, Streetlamps & Traditional Houses
    for (let z = -10; z >= -395; z -= 18) {
      const tL = createMulberryTree3D(textures);
      tL.position.set(-8.5, 0, z);
      worldGroup.add(tL);
      const tR = createMulberryTree3D(textures);
      tR.position.set(8.5, 0, z);
      worldGroup.add(tR);

      if (Math.abs(z + 196) > 12) {
        const bL = createBush3D(0.95);
        bL.position.set(-7.3, 0, z - 8);
        worldGroup.add(bL);
        const bR = createBush3D(0.95);
        bR.position.set(7.3, 0, z - 8);
        worldGroup.add(bR);
      }
    }
    for (let z = -12; z >= -398; z -= 36) {
      const lampL = createStreetLamp3D(false);
      lampL.position.set(-6.3, 0, z);
      worldGroup.add(lampL);
      const lampR = createStreetLamp3D(false);
      lampR.position.set(6.3, 0, z);
      lampR.rotation.y = Math.PI;
      worldGroup.add(lampR);
    }
    for (let z = -20; z >= -230; z -= 36) {
      const hL = createVillageHouse3D(textures);
      hL.position.set(-15, 0, z);
      hL.rotation.y = Math.PI / 2;
      worldGroup.add(hL);
      const hR = createVillageHouse3D(textures);
      hR.position.set(15, 0, z - 12);
      hR.rotation.y = -Math.PI / 2;
      worldGroup.add(hR);
    }

    // 1. Village Signs: Gorskiy, Ardaxshon, Qo'qonboy, Bekobod
    const gorskiySign = createVillageSignBoard3D('GORSKIY', 'Qishloq yo‘li · Qo‘qonga yo‘nalish', 0x0369a1, anisotropy);
    gorskiySign.group.position.set(7.4, 0, -28);
    gorskiySign.group.rotation.y = -0.35;
    worldGroup.add(gorskiySign.group);
    extraTextures.push(...gorskiySign.disposables);

    const ardaxshonSign = createVillageSignBoard3D('ARDAXSHON', 'Bog‘lar va shinam mahalla', 0x047857, anisotropy);
    ardaxshonSign.group.position.set(-7.4, 0, -72);
    ardaxshonSign.group.rotation.y = 0.35;
    worldGroup.add(ardaxshonSign.group);
    extraTextures.push(...ardaxshonSign.disposables);

    const qoqonboySign = createVillageSignBoard3D('QO‘QONBOY', 'Qo‘qon shahriga yaqin qishloq', 0xb45309, anisotropy);
    qoqonboySign.group.position.set(7.4, 0, -116);
    qoqonboySign.group.rotation.y = -0.35;
    worldGroup.add(qoqonboySign.group);
    extraTextures.push(...qoqonboySign.disposables);

    const bekobodSign = createVillageSignBoard3D('BEKOBOD', 'Ixtisoslashgan maktab maskani', 0x7c3aed, anisotropy);
    bekobodSign.group.position.set(-7.4, 0, -160);
    bekobodSign.group.rotation.y = 0.35;
    worldGroup.add(bekobodSign.group);
    extraTextures.push(...bekobodSign.disposables);

    // 2. Bekobod Rest Stop: Furqat tumani ixtisoslashgan maktabi (z = -196, left side)
    const specSchool = createSpecializedSchool3D(textures, anisotropy);
    specSchool.group.position.set(-14.2, 0, -196);
    specSchool.group.rotation.y = Math.PI / 2;
    worldGroup.add(specSchool.group);
    extraTextures.push(...specSchool.disposables);

    // Glowing Rest Zone Ring on road at z = -196
    const restRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const restRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 10, 28), restRingMat);
    restRing.rotation.x = Math.PI / 2;
    restRing.position.set(0, 0.1, -196);
    worldGroup.add(restRing);

    // Greeting Students in front of School
    const schoolStudents: VillagerRig3D[] = [
      createClappingVillager3D(textures, 0x1e3a8a, false, 0.4),
      createClappingVillager3D(textures, 0x0f766e, true, 1.5),
      createClappingVillager3D(textures, 0x0369a1, false, 2.6),
    ];
    schoolStudents.forEach((st, idx) => {
      st.root.position.set(-7.2, 0, -191 - idx * 4.5);
      st.root.rotation.y = Math.PI / 2;
      worldGroup.add(st.root);
    });

    // 4 Cheering Kids who run alongside the player after resting at the school!
    const cheeringKids: CheeringKidFollower[] = [
      { rig: createChaser3D(textures, 0x38bdf8, 0x0284c7), offsetX: -3.2, offsetZ: 1.5, phase: 0.2 },
      { rig: createChaser3D(textures, 0xfbbf24, 0xb45309), offsetX: 3.2, offsetZ: 1.8, phase: 1.3 },
      { rig: createChaser3D(textures, 0x34d399, 0x047857), offsetX: -3.8, offsetZ: 3.4, phase: 2.1 },
      { rig: createChaser3D(textures, 0xf472b6, 0xbe185d), offsetX: 3.8, offsetZ: 3.6, phase: 3.0 },
    ];
    cheeringKids.forEach((k) => {
      k.rig.root.scale.set(0.76, 0.76, 0.76);
      k.rig.root.visible = false;
      worldGroup.add(k.rig.root);
    });

    // 3. Qo'qon City Entrance Sign & Urban Landmarks
    const qoqonEntrySign = createVillageSignBoard3D(
      '6. QO‘QON SHAHRI',
      'Media Park · Sabum Group · KSPI · Xudoyorxon O‘rdasi',
      0x0f766e,
      anisotropy
    );
    qoqonEntrySign.group.position.set(7.6, 0, -242);
    qoqonEntrySign.group.rotation.y = -0.3;
    worldGroup.add(qoqonEntrySign.group);
    extraTextures.push(...qoqonEntrySign.disposables);

    const mediaPark = createQoqonLandmark3D('media_park', anisotropy, textures);
    mediaPark.group.position.set(-14.5, 0, -272);
    mediaPark.group.rotation.y = Math.PI / 2;
    worldGroup.add(mediaPark.group);
    extraTextures.push(...mediaPark.disposables);

    const sabumGroup = createQoqonLandmark3D('sabum_group', anisotropy, textures);
    sabumGroup.group.position.set(14.5, 0, -320);
    sabumGroup.group.rotation.y = -Math.PI / 2;
    worldGroup.add(sabumGroup.group);
    extraTextures.push(...sabumGroup.disposables);

    const kspiUni = createQoqonLandmark3D('kspi', anisotropy, textures);
    kspiUni.group.position.set(-15.5, 0, -370);
    kspiUni.group.rotation.y = Math.PI / 2;
    worldGroup.add(kspiUni.group);
    extraTextures.push(...kspiUni.disposables);

    // Lively roadside Choyxona teahouses & Novvoyxona bread/fruit stalls
    const choySpots: Array<[number, number, number]> = [
      [-11.8, -58, Math.PI / 2],
      [11.8, -148, -Math.PI / 2],
      [-12.2, -295, Math.PI / 2],
    ];
    choySpots.forEach(([x, z, ry]) => {
      const choy = createChoyxonaStall3D(textures);
      choy.position.set(x, 0, z);
      choy.rotation.y = ry;
      worldGroup.add(choy);
    });

    const novvoySpots: Array<[number, number, number]> = [
      [11.6, -86, -Math.PI / 2],
      [-11.6, -218, Math.PI / 2],
      [12.0, -346, -Math.PI / 2],
    ];
    novvoySpots.forEach(([x, z, ry]) => {
      const nov = createNovvoyxonaStall3D(textures);
      nov.position.set(x, 0, z);
      nov.rotation.y = ry;
      worldGroup.add(nov);
    });

    // Moving Uzbek street cars gliding along oncoming outer lanes
    const movingCars: Array<{ mesh: THREE.Group; speed: number; baseZ: number; dir: number }> = [];
    const carColors = [0xf8fafc, 0x0284c7, 0xdc2626, 0xe2e8f0];
    carColors.forEach((col, i) => {
      const car = createMovingUzbekCar3D(col);
      const laneX = i % 2 === 0 ? -4.8 : 4.8;
      const dir = i % 2 === 0 ? 1 : -1;
      const startZ = -60 - i * 88;
      car.position.set(laneX, 0, startZ);
      car.rotation.y = dir > 0 ? 0 : Math.PI;
      worldGroup.add(car);
      movingCars.push({ mesh: car, speed: 9 + (i % 3) * 2.5, baseZ: startZ, dir });
    });

    // 4. Grand Finale: Khudoyor Khan Palace (Xudoyorxon O'rdasi)
    const palace = createKhudoyorKhanPalace3D(textures, anisotropy);
    palace.group.position.set(0, 0.1, -438);
    worldGroup.add(palace.group);
    extraTextures.push(...palace.disposables);

    // Palace Crowd cheering at arrival plaza
    const palaceCrowd: VillagerRig3D[] = [
      createClappingVillager3D(textures, 0x0f766e, true, 0.1),
      createClappingVillager3D(textures, 0x7c2d12, false, 1.1),
      createClappingVillager3D(textures, 0x1e3a8a, true, 2.2),
      createClappingVillager3D(textures, 0x92400e, false, 3.0),
    ];
    palaceCrowd.forEach((v, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      v.root.position.set(side * (6.2 + Math.floor(idx / 2) * 2.2), 0.1, -419 - idx * 1.4);
      v.root.rotation.y = side < 0 ? Math.PI * 0.35 : -Math.PI * 0.35;
      worldGroup.add(v.root);
    });

    // Gold Coins along the route
    const coinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const coinsList: RoadCoin6[] = [];
    for (let z = -12; z >= -408; z -= 11) {
      const cx = Math.sin(z * 0.09) * 2.4;
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.rotation.z = Math.PI / 2;
      mesh.position.set(cx, 0.95, z);
      mesh.castShadow = true;
      worldGroup.add(mesh);
      coinsList.push({ mesh, x: cx, z, collected: false, phase: z * 0.2 });
    }

    // Shared Hero + Bicycle + Golden Arrow + Sunbeams
    const hero = createHero3D(textures);
    scene.add(hero.root);

    const heroBicycle = createBicycle3D();
    hero.root.add(heroBicycle.group);

    const goldenArrow = createGoldenArrow3D();
    scene.add(goldenArrow);

    const sunbeams = createSunbeamRig3D();
    scene.add(sunbeams.group);

    const composer = createCinematicComposer(renderer, scene, camera, initW, initH, isSoftwareGl);
    const ambient8D = createSpatial8DAmbient();

    const particles: Particle3D[] = [];
    const particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 45; i++) {
      const mesh = new THREE.Mesh(
        particleGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 })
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
          p.maxLife = 0.65;
          p.vx = (Math.random() - 0.5) * 4.2;
          p.vy = 1.6 + Math.random() * 2.8;
          p.vz = (Math.random() - 0.5) * 4.2;
          p.mesh.position.set(x, y, z);
          const m = p.mesh.material as THREE.MeshBasicMaterial;
          m.color.setHex(colorHex);
          m.opacity = 1;
          p.mesh.visible = true;
          return;
        }
      }
    };

    // Selfie Texture Sync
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

    const state = {
      phase: 'highway' as Stage6Phase,
      px: 0,
      pz: -4,
      py: 0,
      vy: 0,
      vx: 0,
      camYaw: 0,
      camDragCooldown: 0,
      frontView: false,
      camPos: new THREE.Vector3(0, 3.2, 2.5),
      camLook: new THREE.Vector3(0, 1.4, -14),
      dashTimer: 0,
      dashCooldown: 0,
      dashCdTimer: 0,
      roadCoins: 0,
      pedalAngle: 0,
      wheelAngle: 0,
      steerAngle: 0,
      restedAtSchool: false,
      kidsFollowing: false,
      currentLandmark: 'Gorskiy yo‘li',
      gorskiyDone: false,
      ardaxshonDone: false,
      qoqonboyDone: false,
      bekobodDone: false,
      qoqonDone: false,
      mediaDone: false,
      sabumDone: false,
      kspiDone: false,
      dpad: { up: false, down: false, left: false, right: false },
      hudPushTimer: 0,
      lastDashFx: 0,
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
      propsRef.current.onHudChange({
        distanceLeft: Math.max(0, Math.round(state.pz - PALACE_TARGET_Z)),
        roadCoins: state.roadCoins,
        currentLandmark: state.currentLandmark,
        cheeringKidsCount: state.kidsFollowing ? cheeringKids.length : 0,
        restedAtSchool: state.restedAtSchool,
      });
    };

    const applyTargetStart = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.dashCdTimer = 0;
      state.lastDashFx = 0;
      setDashFx(0);
      propsRef.current.onDashCooldownChange(0);
      activeBadges.length = 0;
      setBadges([]);

      coinsList.forEach((c) => {
        c.collected = false;
        c.mesh.visible = true;
      });
      restRing.visible = true;
      cheeringKids.forEach((k) => (k.rig.root.visible = false));

      state.roadCoins = 0;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.frontView = false;

      const t = initialTargetRef.current;
      if (t === 'bekobod_school') {
        state.px = 0;
        state.pz = -182;
        state.restedAtSchool = false;
        state.kidsFollowing = false;
        state.phase = 'highway';
        state.gorskiyDone = true;
        state.ardaxshonDone = true;
        state.qoqonboyDone = true;
        state.bekobodDone = true;
        state.qoqonDone = false;
        state.mediaDone = false;
        state.sabumDone = false;
        state.kspiDone = false;
        state.currentLandmark = 'Bekobod · Ixtisoslashgan maktab';
        setRoadBanner('🏫 Bekobod: Oldinda Furqat tumani ixtisoslashgan maktabi!');
      } else if (t === 'qoqon_city') {
        state.px = 0;
        state.pz = -244;
        state.restedAtSchool = true;
        state.kidsFollowing = true;
        restRing.visible = false;
        cheeringKids.forEach((k) => (k.rig.root.visible = true));
        state.phase = 'qoqon_city';
        state.gorskiyDone = true;
        state.ardaxshonDone = true;
        state.qoqonboyDone = true;
        state.bekobodDone = true;
        state.qoqonDone = true;
        state.mediaDone = false;
        state.sabumDone = false;
        state.kspiDone = false;
        state.currentLandmark = '6. Qo‘qon shahri';
        setRoadBanner('🏰 QO‘QONGA XUSH KELIBSIZ! Media Park → Sabum Group → KSPI → Xudoyorxon O‘rdasi!');
      } else {
        state.px = 0;
        state.pz = -4;
        state.restedAtSchool = false;
        state.kidsFollowing = false;
        state.phase = 'highway';
        state.gorskiyDone = false;
        state.ardaxshonDone = false;
        state.qoqonboyDone = false;
        state.bekobodDone = false;
        state.qoqonDone = false;
        state.mediaDone = false;
        state.sabumDone = false;
        state.kspiDone = false;
        state.currentLandmark = 'Gorskiy yo‘li';
        setRoadBanner('🚲 Gorskiy → Ardaxshon → Qo‘qonboy → Bekobod → Qo‘qon!');
      }

      heroBicycle.group.visible = true;
      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, Math.PI, 0);
      setPhaseLocal(state.phase);
      propsRef.current.onPhaseChange(state.phase);
      state.camPos.set(state.px, 3.1, state.pz + 6.0);
      state.camLook.set(state.px, 1.45, state.pz - 12);
      pushHudNow();
    };

    restartRef.current = applyTargetStart;
    applyTargetStart();

    const finishRest = () => {
      if (state.phase !== 'bekobod_rest') return;
      state.restedAtSchool = true;
      state.kidsFollowing = true;
      restRing.visible = false;
      cheeringKids.forEach((k) => {
        k.rig.root.visible = true;
        k.rig.root.position.set(state.px + k.offsetX, 0, state.pz + k.offsetZ);
      });
      state.phase = 'highway';
      setPhaseLocal('highway');
      propsRef.current.onPhaseChange('highway');
      propsRef.current.onCoinsDelta(40);
      state.dashCooldown = 0;
      propsRef.current.onDashCooldownChange(0);
      triggerHaptic('win');
      playSound('bell', propsRef.current.muted);
      setRoadBanner('🎉 Bekobod bolalari qiyqirib ergashmoqda! Oldinda Qo‘qon shahri!');
      propsRef.current.onToast('🏫 Maktabda dam oldingiz (+40 🪙)! Bolalar sizga ergashmoqda!');
      pushBadge(state.px, 2.35, state.pz, '🎉 YASHASIN! +40 🪙', '#34D399');
      pushHudNow();
    };

    const doJump = () => {
      if (state.phase === 'bekobod_rest') {
        finishRest();
        return;
      }
      if ((state.phase === 'highway' || state.phase === 'qoqon_city') && state.py <= 0.06) {
        state.vy = 9.5;
        state.py = 0.08;
        triggerHaptic('jump');
        playSound('jump', propsRef.current.muted);
      }
    };

    const doDash = () => {
      if (state.dashCooldown > 0) return;
      if (state.phase === 'highway' || state.phase === 'qoqon_city') {
        state.dashTimer = 1.1;
        state.dashCooldown = 3;
        state.dashCdTimer = 1.0;
        propsRef.current.onDashCooldownChange(3);
        triggerHaptic('dash');
        playSound('dash', propsRef.current.muted);
        for (let i = 0; i < 8; i++) spawnParticle(state.px, 0.8, state.pz, 0x38bdf8);
      }
    };

    const toggleFrontView = () => {
      state.frontView = !state.frontView;
      state.camYaw = state.frontView ? Math.PI : 0;
    };

    const clearDirections = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
    };

    const passArchery = () => {
      if (state.phase === 'finished') return;
      state.phase = 'finished';
      setPhaseLocal('finished');
      propsRef.current.onPhaseChange('finished');
      goldenArrow.visible = false;
      propsRef.current.onCoinsDelta(300);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      playSound('duo', propsRef.current.muted);
      for (let i = 0; i < 24; i++) {
        spawnParticle((Math.random() - 0.5) * 4, 1.8, -424, 0xfbbf24);
      }
      propsRef.current.onToast('🏆 Qo‘qon Patiri, Ko‘k choy va +300 tanga sizniki!');
      pushHudNow();
    };

    const adminComplete = () => {
      if (state.phase === 'finished') return;
      state.px = 0;
      state.pz = PALACE_TARGET_Z;
      state.phase = 'finished';
      setPhaseLocal('finished');
      propsRef.current.onPhaseChange('finished');
      propsRef.current.onCoinsDelta(300);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('⚡ Admin: 6-Bosqich — Xudoyorxon O‘rdasi & Kamondan otish yakunlandi (+300 🪙)!');
      pushHudNow();
    };

    controlsRef.current = {
      jump: doJump,
      dash: doDash,
      toggleHide: () => {},
      finishRest,
      passArchery,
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

      sunbeams.update(elapsed, state.px, state.pz);

      const {
        muted: isMuted,
        speedBoosted: hasTurbo,
        onPhaseChange: notifyPhase,
        onCoinsDelta: addCoins,
        onDashCooldownChange: notifyDashCd,
        onToast: toast,
      } = propsRef.current;

      if (state.dashCooldown > 0) {
        state.dashCdTimer -= dt;
        if (state.dashCdTimer <= 0) {
          state.dashCdTimer += 1.0;
          state.dashCooldown = Math.max(0, state.dashCooldown - 1);
          notifyDashCd(state.dashCooldown);
        }
      }
      if (state.dashTimer > 0) state.dashTimer = Math.max(0, state.dashTimer - dt);
      if (state.camDragCooldown > 0) state.camDragCooldown = Math.max(0, state.camDragCooldown - dt);

      specSchool.flagMesh.rotation.y = Math.sin(elapsed * 4.5) * 0.22;
      for (const st of schoolStudents) {
        const t = elapsed * 8 + st.phase;
        st.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4 + st.phase)) * 0.05;
        st.leftArmPivot.rotation.x = -1.35 + Math.sin(t) * 0.3;
        st.rightArmPivot.rotation.x = -1.35 - Math.sin(t) * 0.3;
      }
      for (const pv of palaceCrowd) {
        const t = elapsed * 8.5 + pv.phase;
        pv.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4.5 + pv.phase)) * 0.06;
        pv.leftArmPivot.rotation.x = -1.35 + Math.sin(t) * 0.3;
        pv.rightArmPivot.rotation.x = -1.35 - Math.sin(t) * 0.3;
      }

      if (state.phase === 'highway' || state.phase === 'qoqon_city') {
        const moveStrafe =
          (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
          (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);
        const moveFwd =
          (keys['w'] || keys['arrowup'] || state.dpad.up ? 1 : 0) -
          (keys['s'] || keys['arrowdown'] || state.dpad.down ? 1 : 0);

        const baseBikeSpeed = hasTurbo ? 13.1 : 11.5;
        const speedMult = state.dashTimer > 0 ? 1.58 : moveFwd > 0 ? 1.15 : moveFwd < 0 ? 0.45 : 1.0;
        const fwdSpeed = baseBikeSpeed * speedMult;

        state.vx = THREE.MathUtils.damp(state.vx, moveStrafe * 6.5, 11, dt);
        state.px = THREE.MathUtils.clamp(state.px + state.vx * dt, -4.5, 4.5);
        state.pz = Math.max(PALACE_TARGET_Z, state.pz - fwdSpeed * dt);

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
        hero.root.rotation.set(
          0,
          lerpAngle(hero.root.rotation.y, Math.PI - state.steerAngle * 0.35, Math.min(1, 8 * dt)),
          state.steerAngle * 0.45
        );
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

        // Animate 4 cheering Bekobod kids running alongside player!
        if (state.kidsFollowing) {
          if (state.pz <= -385) {
            state.kidsFollowing = false;
            cheeringKids.forEach((k) => (k.rig.root.visible = false));
          } else {
            cheeringKids.forEach((k) => {
              const targetX = THREE.MathUtils.clamp(
                state.px + k.offsetX + Math.sin(elapsed * 3.5 + k.phase) * 0.45,
                -5.6,
                5.6
              );
              const targetZ = state.pz + k.offsetZ + Math.cos(elapsed * 2.5 + k.phase) * 0.4;
              k.rig.root.position.set(targetX, 0, targetZ);
              k.rig.root.rotation.y = Math.PI;
              const runSwing = Math.sin(elapsed * 14 + k.phase) * 0.7;
              k.rig.leftLegPivot.rotation.x = runSwing;
              k.rig.rightLegPivot.rotation.x = -runSwing;
              k.rig.leftArmPivot.rotation.x = -2.35 + Math.sin(elapsed * 9 + k.phase) * 0.35;
              k.rig.rightArmPivot.rotation.x = -2.35 - Math.sin(elapsed * 9 + k.phase) * 0.35;
            });
          }
        }

        // Village & City Checkpoints
        if (!state.gorskiyDone && state.pz <= -26) {
          state.gorskiyDone = true;
          state.currentLandmark = 'Gorskiy qishlog‘i';
          setRoadBanner('🏡 GORSKIY qishlog‘idan o‘tmoqdasiz · Oldinda Ardaxshon!');
          pushBadge(state.px, 2.3, state.pz, '🏡 GORSKIY!', '#38BDF8');
        }
        if (!state.ardaxshonDone && state.pz <= -70) {
          state.ardaxshonDone = true;
          state.currentLandmark = 'Ardaxshon qishlog‘i';
          setRoadBanner('🌿 ARDAXSHON qishlog‘i · Oldinda Qo‘qonboy!');
          pushBadge(state.px, 2.3, state.pz, '🌿 ARDAXSHON!', '#34D399');
        }
        if (!state.qoqonboyDone && state.pz <= -114) {
          state.qoqonboyDone = true;
          state.currentLandmark = 'Qo‘qonboy qishlog‘i';
          setRoadBanner('🏘️ QO‘QONBOY qishlog‘i · Oldinda Bekobod!');
          pushBadge(state.px, 2.3, state.pz, '🏘️ QO‘QONBOY!', '#FBBF24');
        }
        if (!state.bekobodDone && state.pz <= -158) {
          state.bekobodDone = true;
          state.currentLandmark = 'Bekobod qishlog‘i';
          setRoadBanner('🏫 BEKOBOD! Oldinda «Furqat tumani ixtisoslashgan maktabi»!');
          pushBadge(state.px, 2.3, state.pz, '🏫 BEKOBOD!', '#A78BFA');
        }

        // Mandatory Rest Stop at Bekobod Specialized School (z = -196)
        if (!state.restedAtSchool && state.pz <= -194) {
          state.pz = -195;
          state.phase = 'bekobod_rest';
          setPhaseLocal('bekobod_rest');
          notifyPhase('bekobod_rest');
          state.currentLandmark = 'Furqat tumani ixtisoslashgan maktabi';
          playSound('alert', isMuted);
          pushHudNow();
        }

        if (!state.qoqonDone && state.pz <= -242) {
          state.qoqonDone = true;
          state.phase = 'qoqon_city';
          setPhaseLocal('qoqon_city');
          notifyPhase('qoqon_city');
          state.currentLandmark = '6. Qo‘qon shahri';
          playSound('bell', isMuted);
          setRoadBanner('🏰 QO‘QON SHAHRI! Media Park, Sabum Group, KSPI → Xudoyorxon O‘rdasi!');
          toast('🏰 Qo‘qon shahriga kirdingiz! Xudoyorxon saroyi · Qo‘qon Patiri & Holva!');
          pushBadge(state.px, 2.5, state.pz, '🏰 QO‘QON SHAHRI!', '#34D399');
        }
        if (!state.mediaDone && state.pz <= -270) {
          state.mediaDone = true;
          state.currentLandmark = 'Media Park · Qo‘qon';
          pushBadge(state.px, 2.3, state.pz, '🛍️ MEDIA PARK!', '#FB7185');
        }
        if (!state.sabumDone && state.pz <= -318) {
          state.sabumDone = true;
          state.currentLandmark = 'Sabum Group · Qo‘qon';
          pushBadge(state.px, 2.3, state.pz, '🏢 SABUM GROUP!', '#38BDF8');
        }
        if (!state.kspiDone && state.pz <= -368) {
          state.kspiDone = true;
          state.currentLandmark = 'Qo‘qon davlat universiteti';
          setRoadBanner('🎓 QO‘QON DAVLAT UNIVERSITETI! Oldinda buyuk Xudoyorxon O‘rdasi!');
          pushBadge(state.px, 2.4, state.pz, '🎓 QO‘QON UNIVERSITETI!', '#FBBF24');
        }

        // Collect Coins
        for (const c of coinsList) {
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

        // Golden Arrow -> Xudoyorxon O'rdasi
        goldenArrow.visible = true;
        goldenArrow.position.set(state.px, state.py + 2.75 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
        goldenArrow.rotation.y = Math.atan2(0 - state.px, PALACE_TARGET_Z - state.pz);

        // Behind-the-back Auto-Follow Camera
        if (!state.frontView && !dragging && state.camDragCooldown <= 0) {
          state.camYaw = lerpAngle(state.camYaw, 0, Math.min(1, 3.2 * dt));
        }
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const distCam = state.frontView ? 3.5 : 5.8;
        _vCamTarget.set(
          state.px + sinCam * distCam,
          state.py + (state.frontView ? 1.85 : 2.95),
          state.pz + cosCam * distCam
        );
        _vLookTarget.set(state.px * 0.65, 1.5, state.pz - (state.frontView ? -2 : 12));
        camera.fov = THREE.MathUtils.damp(camera.fov, state.dashTimer > 0 ? 68 : 58, 8, dt);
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

        // Animate oncoming Uzbek cars smoothly
        for (const mc of movingCars) {
          mc.mesh.position.z += mc.dir * mc.speed * dt;
          if (mc.dir > 0 && mc.mesh.position.z > 20) mc.mesh.position.z = -410;
          if (mc.dir < 0 && mc.mesh.position.z < -410) mc.mesh.position.z = 20;
        }

        // Arrived at Khudoyor Khan Palace Courtyard -> Trigger Royal Archery Trial!
        if (state.pz <= PALACE_TARGET_Z + 1.5) {
          state.phase = 'archery';
          setPhaseLocal('archery');
          notifyPhase('archery');
          goldenArrow.visible = false;
          playSound('bell', isMuted);
          setRoadBanner('🏹 Xudoyorxon O‘rdasi hovlisi! Kamondan o‘q uzish sinovini topshiring!');
          toast('🏹 Saroy qo‘riqchisi: 5 ta nishondan kamida 3 tasiga tekkizing!');
          pushHudNow();
        }
      } else if (state.phase === 'bekobod_rest') {
        _vCamTarget.set(-5.2, 2.8, -187);
        _vLookTarget.set(-12.5, 2.2, -196);
        camera.fov = THREE.MathUtils.damp(camera.fov, 54, 6, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 6 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 6 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'archery') {
        // Majestic framing of Khudoyor Khan Palace courtyard during Archery Trial
        _vCamTarget.set(Math.sin(elapsed * 0.18) * 1.4, 5.4, -396);
        _vLookTarget.set(0, 6.2, -438);
        camera.fov = THREE.MathUtils.damp(camera.fov, 52, 5, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 5 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 5 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'finished') {
        _vCamTarget.set(Math.sin(elapsed * 0.35) * 6.5, 6.4, -398);
        _vLookTarget.set(0, 5.5, -438);
        camera.fov = THREE.MathUtils.damp(camera.fov, 54, 5, dt);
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

      badgeTick += dt;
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
      if (Math.abs(dashAmt - state.lastDashFx) > 0.05 || (dashAmt === 0 && state.lastDashFx !== 0)) {
        state.lastDashFx = dashAmt;
        setDashFx(dashAmt);
      }

      ambient8D.update({
        muted: isMuted,
        waterGain: 0,
        windGain: state.phase === 'highway' || state.phase === 'qoqon_city' ? (state.dashTimer > 0 ? 0.12 : 0.05) : 0,
        windPan: 0,
        musicGain: state.phase === 'finished' ? 0.032 : 0.016,
        musicPan: 0,
      });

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
    <div className="relative w-full h-full min-h-[360px] overflow-hidden bg-sky-950/40 select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <SensoryOverlay7D dashIntensity={dashFx} splashIntensity={0} slowMoActive={false} />

      {(phaseLocal === 'highway' || phaseLocal === 'qoqon_city') && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          className="pointer-events-none absolute top-3 inset-x-0 mx-auto w-fit max-w-[92%] z-10 rounded-xl border border-amber-400/60 px-4 py-1.5 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-amber-300">{roadBanner}</div>
        </div>
      )}

      {phaseLocal === 'bekobod_rest' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.8)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
            className="border-2 border-sky-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">🏫🥤👏</div>
            <h3 className="text-lg md:text-xl font-black text-sky-300">
              Furqat tumani ixtisoslashgan maktabi · Bekobod
            </h3>
            <p className="text-xs md:text-sm text-sky-100 leading-relaxed">
              Maktab hovlisida biroz nafas rostlab, suv ichib oldingiz! Tashqarida Bekobod bolalari
              sizni qiyqirib kutib olib, Qo‘qongacha ergashishmoqchi! (+40 🪙)
            </p>
            <button
              onClick={() => controlsRef.current?.finishRest()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              Dam olib, suv ichib yo‘lni davom ettirish →
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'archery' && (
        <RoyalArcheryModal
          lang={lang}
          muted={muted}
          onPass={() => controlsRef.current?.passArchery()}
        />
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
