import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gender, Outfit } from '../game/types';
import { triggerHaptic } from '../game/haptics';
import { computeStereoSpatial, createSpatial8DAmbient, playSound } from '../game/sound';
import {
  createAnimatedWaterMaterial,
  createCinematicComposer,
  createFeatherBurstPool,
  createSunbeamRig3D,
} from './cinemaFx';
import { SensoryOverlay7D } from './SensoryOverlay7D';
import { cloneRepeatedTexture, createProceduralTextures } from './textures';
import {
  animateHeroJoints,
  createBush3D,
  createChaser3D,
  createClappingVillager3D,
  createGoldenArrow3D,
  createHero3D,
  createMulberryTree3D,
  createOqsoqol3D,
  createStreetLamp3D,
  VillagerRig3D,
} from './models';
import {
  createMasjid3D,
  createMoyka3D,
  createPillow3D,
  createPillowBeamArena3D,
  createSchool7Maktab3D,
  createTemirxona3D,
  createVehicleOrBarrier3D,
  HighwayObstacleKind,
  makeStage3SignTexture,
} from './stage3Models';
import {
  createBicycle3D,
  createClassroomInterior3D,
  createDistrictBorderArch3D,
  createIceCreamCart3D,
  createIceCreamCone3D,
  createMonumentStatue3D,
  createNavbahorCrossroadsSign3D,
  createParkBench3D,
  createTrafficLight3D,
  createUsmonovSchool3D,
  createUsmonovSharedMaterials,
  createVillageHouse3D,
} from './furqatModels';
import { createChoyxonaStall3D, createNovvoyxonaStall3D } from './uzlandProps';
import { DirectionKey, Nursux3DControls } from './Nursux3DView';

export type Stage3Phase =
  | 'village_road'
  | 'highway'
  | 'park_explore'
  | 'ice_cream'
  | 'park_welcome'
  | 'pillow_fight'
  | 'bicycle_reward'
  | 'bicycle_furqat'
  | 'usmonov_classroom'
  | 'finished';

export interface Stage3HudState {
  roadCoins: number;
  highwayTimeLeft: number;
  highwayScore: number;
  highwayHits: number;
  pillowTimeLeft: number;
  playerBalance: number;
  opponentBalance: number;
  playerScore: number;
  knockdowns: number;
  opponentName: string;
  currentLandmark: string;
  nearIceCream: boolean;
  iceCreamBoostSec: number;
  counterReady: boolean;
  trafficLightColor: 'red' | 'yellow' | 'green';
  bikeDistanceLeft: number;
}

export type Stage3Target = 'village_road' | 'highway' | 'park_explore' | 'bicycle_furqat';

export interface Stage3Controls extends Nursux3DControls {
  toggleFrontView: () => void;
  swingPillow: () => void;
  powerSmash: () => void;
  counterAttack: () => void;
  setGuard: (active: boolean) => void;
  eatIceCream: () => void;
  startPillowFight: () => void;
  mountBicycleJourney: () => void;
  exitUsmonovSchool: () => void;
  stepLane: (delta: -1 | 1) => void;
  slideAction: () => void;
  adminComplete: () => void;
}

interface YaypanStage3ViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
  muted: boolean;
  runKey: number;
  initialTarget?: Stage3Target;
  controlsRef: React.MutableRefObject<Stage3Controls | null>;
  onPhaseChange: (phase: Stage3Phase) => void;
  onHudChange: (hud: Stage3HudState) => void;
  onCoinsDelta: (delta: number) => void;
  onDashCooldownChange: (sec: number) => void;
  onToast: (msg: string) => void;
}

interface RoadCoin {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface HighwayObstacle {
  active: boolean;
  kind: HighwayObstacleKind;
  mesh: THREE.Group;
  lane: number;
  z: number;
  speed: number;
  honked: boolean;
}

interface HighwayCoin {
  active: boolean;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  phase: number;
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

const HIGHWAY_LANES = [2.2, 5.2, 8.2];
const CHUNK_LEN = 80;
const CHUNK_COUNT = 3;
const OPPONENT_NAMES = ['Botir', 'Dilshod', 'Polvon Rustam'];

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

export const YaypanStage3View: React.FC<YaypanStage3ViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
  muted,
  runKey,
  initialTarget = 'village_road',
  controlsRef,
  onPhaseChange,
  onHudChange,
  onCoinsDelta,
  onDashCooldownChange,
  onToast,
}) => {
  const initialTargetRef = useRef<Stage3Target>(initialTarget);
  initialTargetRef.current = initialTarget;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [phaseLocal, setPhaseLocal] = useState<Stage3Phase>('village_road');
  const [roadBanner, setRoadBanner] = useState(
    'Oqmasjiddan chapga buriling — 7-Maktab, Moyka, Masjid va Temirxona yonidan Yaypanga yuring!'
  );
  const [badges, setBadges] = useState<FloatingBadge[]>([]);
  const [flashAlpha, setFlashAlpha] = useState(0);
  const [dashFx, setDashFx] = useState(0);
  const [splashFx, setSplashFx] = useState(0);
  const [slowMoActive, setSlowMoActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [usmonovDialogOpen, setUsmonovDialogOpen] = useState(false);
  const [ustozCountdown, setUstozCountdown] = useState(3);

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

    const camera = new THREE.PerspectiveCamera(58, initW / initH, 0.2, 300);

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
    textures.grass.repeat.set(48, 48);
    textures.road.repeat.set(10, 26);
    textures.roadBump.repeat.set(10, 26);
    textures.paxsaBump.repeat.set(2, 1);

    const extraTextures: THREE.Texture[] = [];
    const registerTex = <T extends THREE.Texture>(t: T): T => {
      extraTextures.push(t);
      return t;
    };

    // =========================================================================
    // WORLD A: VILLAGE ROAD (LEFT TURN -> 7-MAKTAB -> MOYKA -> MASJID -> TEMIRXONA -> YAYPAN GATE)
    // =========================================================================
    const villageRoadGroup = new THREE.Group();
    scene.add(villageRoadGroup);

    const vGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(440, 440),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    vGrass.rotation.x = -Math.PI / 2;
    vGrass.position.set(-70, 0, -10);
    vGrass.receiveShadow = true;
    villageRoadGroup.add(vGrass);

    const asphaltStartMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.asphalt, 1.3, 4)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.asphaltBump, 1.3, 4)),
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const asphaltWestMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.asphalt, 24, 1.3)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.asphaltBump, 24, 1.3)),
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const asphaltHwMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.asphalt, 2.6, 10)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.asphaltBump, 2.6, 10)),
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const asphaltEastMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.asphalt, 9.5, 1.3)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.asphaltBump, 9.5, 1.3)),
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const asphaltFurqatMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.asphalt, 1.3, 24)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.asphaltBump, 1.3, 24)),
      bumpScale: 0.032,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const concreteCurbMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.concrete, 1, 16)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.concreteBump, 1, 16)),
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

    // Start Road (z: +16..-8)
    const startShoulder = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 28), shoulderMat);
    startShoulder.rotation.x = -Math.PI / 2;
    startShoulder.position.set(0, 0.014, 3);
    startShoulder.receiveShadow = true;
    const startRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 26), asphaltStartMat);
    startRoad.rotation.x = -Math.PI / 2;
    startRoad.position.set(0, 0.028, 3);
    startRoad.receiveShadow = true;
    villageRoadGroup.add(startShoulder, startRoad);

    // Long Left-Turn Rural Road heading West (x: +6..-156 at z = -4)
    const westShoulder = new THREE.Mesh(new THREE.PlaneGeometry(168, 12.2), shoulderMat);
    westShoulder.rotation.x = -Math.PI / 2;
    westShoulder.position.set(-75, 0.015, -4);
    westShoulder.receiveShadow = true;
    const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(164, 8.2), asphaltWestMat);
    westRoad.rotation.x = -Math.PI / 2;
    westRoad.position.set(-75, 0.03, -4);
    westRoad.receiveShadow = true;
    const westCurbN = new THREE.Mesh(new THREE.BoxGeometry(156, 0.14, 0.42), concreteCurbMat);
    westCurbN.position.set(-78, 0.07, -8.3);
    westCurbN.receiveShadow = true;
    const westCurbS = new THREE.Mesh(new THREE.BoxGeometry(144, 0.14, 0.42), concreteCurbMat);
    westCurbS.position.set(-77, 0.07, 0.3);
    westCurbS.receiveShadow = true;
    villageRoadGroup.add(westShoulder, westRoad, westCurbN, westCurbS);

    for (let x = -4; x >= -148; x -= 5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.24), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.044, -4);
      villageRoadGroup.add(dash);
    }
    for (let x = -14; x >= -134; x -= 26) {
      const lamp = createStreetLamp3D(false);
      lamp.position.set(x, 0, -8.55);
      lamp.rotation.y = -Math.PI / 2;
      villageRoadGroup.add(lamp);
    }
    for (let x = -10; x >= -134; x -= 18) {
      if (Math.abs(x + 26) > 8 && Math.abs(x + 88) > 8) {
        const bushN = createBush3D(0.95);
        bushN.position.set(x, 0, -9.6);
        villageRoadGroup.add(bushN);
      }
      if (Math.abs(x + 56) > 8 && Math.abs(x + 118) > 8) {
        const bushS = createBush3D(0.95);
        bushS.position.set(x - 6, 0, 1.5);
        villageRoadGroup.add(bushS);
      }
    }

    // Turn Sign at Crossroads ("← YAYPAN YO‘LI")
    const turnSignTex = registerTex(
      makeStage3SignTexture(
        '← YAYPAN SHAHRI',
        '7-Maktab · Moyka · Masjid · Temirxona',
        '#0F766E',
        '#064E3B',
        '#FBBF24',
        '#FFFFFF',
        maxAnisotropy,
        640,
        190
      )
    );
    const turnPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
    );
    turnPost.position.set(4.5, 1.6, -10.5);
    const turnBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.0, 0.14),
      new THREE.MeshStandardMaterial({ map: turnSignTex, roughness: 0.35 })
    );
    turnBoard.position.set(4.5, 2.8, -10.5);
    villageRoadGroup.add(turnPost, turnBoard);

    // 4 Realistic Landmarks along the route
    const maktab = createSchool7Maktab3D(textures, maxAnisotropy);
    maktab.disposables.forEach(registerTex);
    maktab.group.position.set(-26, 0, -13.5);
    villageRoadGroup.add(maktab.group);

    const animatedWater = createAnimatedWaterMaterial(textures.water);

    const moyka = createMoyka3D(maxAnisotropy);
    moyka.disposables.forEach(registerTex);
    moyka.group.position.set(-56, 0, 5.5);
    moyka.group.rotation.y = Math.PI;
    villageRoadGroup.add(moyka.group);

    // Wet reflective Moyka car-wash runoff puddle across road shoulder
    const moykaPuddle = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 5.2, 16, 8),
      animatedWater.material
    );
    moykaPuddle.rotation.x = -Math.PI / 2;
    moykaPuddle.position.set(-56, 0.046, 0.2);
    moykaPuddle.receiveShadow = true;
    villageRoadGroup.add(moykaPuddle);

    const masjid = createMasjid3D(textures, maxAnisotropy);
    masjid.disposables.forEach(registerTex);
    masjid.group.position.set(-88, 0, -14.5);
    villageRoadGroup.add(masjid.group);

    const temirxona = createTemirxona3D(textures, maxAnisotropy);
    temirxona.disposables.forEach(registerTex);
    temirxona.group.position.set(-118, 0, 5.5);
    temirxona.group.rotation.y = Math.PI;
    villageRoadGroup.add(temirxona.group);

    // Yaypan Avenue Entry Portal at x = -142, z = -4
    const yaypanEntryTex = registerTex(
      makeStage3SignTexture(
        'YAYPAN SHOH KO‘CHASI!',
        '60s Tezkor Yugurish · Avtomobillardan qoching!',
        '#1D4ED8',
        '#1E3A8A',
        '#FBBF24',
        '#FFFFFF',
        maxAnisotropy,
        1024,
        256
      )
    );
    const archTealMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.35 });
    const archGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 });
    for (const sz of [-9.4, 1.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.6, 1.4), archTealMat);
      col.position.set(-142, 2.8, sz);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), archGoldMat);
      cap.position.set(-142, 6.0, sz);
      villageRoadGroup.add(col, cap);
    }
    const yBeam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 12.2), archTealMat);
    yBeam.position.set(-142, 5.3, -4);
    const ySign = new THREE.Mesh(
      new THREE.PlaneGeometry(10.2, 1.75),
      new THREE.MeshStandardMaterial({ map: yaypanEntryTex, roughness: 0.32 })
    );
    ySign.rotation.y = Math.PI / 2;
    ySign.position.set(-141.2, 5.3, -4);
    villageRoadGroup.add(yBeam, ySign);

    // Instanced Poplar Trees along the village road
    const vPoplarCoords: [number, number][] = [];
    for (let x = -8; x >= -138; x -= 7) {
      if (Math.abs(x + 26) > 8 && Math.abs(x + 88) > 8) vPoplarCoords.push([x, -10.8]);
      if (Math.abs(x + 56) > 7 && Math.abs(x + 118) > 7) vPoplarCoords.push([x, 2.8]);
    }
    const vTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x9ca3af, roughness: 0.86 }),
      vPoplarCoords.length
    );
    const vCrowns = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.1, 5.8, 9),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
      vPoplarCoords.length
    );
    vPoplarCoords.forEach(([px, pz], i) => {
      const sc = 0.88 + (i % 3) * 0.1;
      _dummyPos.set(px, 1.7 * sc, pz);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc, sc);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      vTrunks.setMatrixAt(i, _dummyMat);

      _dummyPos.set(px, 4.9 * sc, pz);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      vCrowns.setMatrixAt(i, _dummyMat);
      _dummyColor.setHex(i % 2 === 0 ? 0x15803d : 0x22c55e);
      vCrowns.setColorAt(i, _dummyColor);
    });
    vTrunks.instanceMatrix.needsUpdate = true;
    vCrowns.instanceMatrix.needsUpdate = true;
    if (vCrowns.instanceColor) vCrowns.instanceColor.needsUpdate = true;
    vTrunks.computeBoundingSphere();
    vCrowns.computeBoundingSphere();
    vTrunks.castShadow = true;
    vCrowns.castShadow = true;
    villageRoadGroup.add(vTrunks, vCrowns);

    // 26 Collectible Gold Coins along Village Road
    const goldCoinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14);
    const goldCoinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const roadCoins: RoadCoin[] = [];
    const coinCoords: [number, number][] = [
      [0, 7],
      [0, 2],
      [-4, -4],
    ];
    for (let x = -11; x >= -135; x -= 5.4) {
      coinCoords.push([x, Math.round(x) % 2 === 0 ? -2.8 : -5.2]);
    }
    coinCoords.forEach(([cx, cz], idx) => {
      const m = new THREE.Mesh(goldCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(cx, 0.95, cz);
      m.castShadow = true;
      villageRoadGroup.add(m);
      roadCoins.push({ mesh: m, x: cx, z: cz, collected: false, phase: idx * 0.45 });
    });

    // =========================================================================
    // WORLD B: YAYPAN 60-SECOND SUBWAY SURFERS STYLE HIGHWAY (DIVIDED BY WIRE FENCE)
    // =========================================================================
    const highwayGroup = new THREE.Group();
    highwayGroup.visible = false;
    scene.add(highwayGroup);

    // Wide ground plane following heroZ in highway mode
    const hGround = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    hGround.rotation.x = -Math.PI / 2;
    hGround.receiveShadow = true;
    highwayGroup.add(hGround);

    // 3 Leapfrogging Modular Highway Chunks (80m each = 240m continuous avenue!)
    const highwayChunks: THREE.Group[] = [];
    const fencePostMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.28,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.25,
    });
    const curbMat = concreteCurbMat;
    const hwWallMatA = new THREE.MeshStandardMaterial({
      map: textures.modernFacade,
      bumpMap: textures.concreteBump,
      bumpScale: 0.015,
      color: 0xfef9c3,
      roughness: 0.72,
    });
    const hwWallMatB = new THREE.MeshStandardMaterial({
      map: textures.brickWall,
      bumpMap: textures.brickBump,
      bumpScale: 0.028,
      color: 0xe2e8f0,
      roughness: 0.78,
    });
    const hwWallMatC = new THREE.MeshStandardMaterial({
      map: textures.modernFacade,
      bumpMap: textures.concreteBump,
      bumpScale: 0.015,
      color: 0xe0f2fe,
      roughness: 0.7,
    });
    const hwGlassMat = new THREE.MeshStandardMaterial({
      map: textures.modernGlass,
      roughness: 0.16,
      metalness: 0.55,
    });
    const hwTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const hwWallMats = [hwWallMatA, hwWallMatB, hwWallMatC];

    for (let cIdx = 0; cIdx < CHUNK_COUNT; cIdx++) {
      const chunk = new THREE.Group();

      // 6-lane Asphalt (Right playable lanes x: +0.7..+9.7, Opposing lanes x: -9.7..-0.7)
      const roadSlab = new THREE.Mesh(new THREE.PlaneGeometry(20.6, CHUNK_LEN), asphaltHwMat);
      roadSlab.rotation.x = -Math.PI / 2;
      roadSlab.position.y = 0.025;
      roadSlab.receiveShadow = true;
      chunk.add(roadSlab);

      // Left & Right concrete sidewalks
      for (const sx of [-11.5, 11.5]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, CHUNK_LEN), curbMat);
        sw.position.set(sx, 0.08, 0);
        sw.receiveShadow = true;
        chunk.add(sw);
      }

      // Dashed lane dividers on playable side (between lanes 0-1 at x=3.7, and 1-2 at x=6.7) & opposing side (-3.7, -6.7)
      for (let z = -CHUNK_LEN / 2 + 2; z < CHUNK_LEN / 2; z += 5) {
        for (const lx of [3.7, 6.7, -3.7, -6.7]) {
          const d = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 2.3), stripeMat);
          d.rotation.x = -Math.PI / 2;
          d.position.set(lx, 0.04, z);
          chunk.add(d);
        }
      }

      // Center Metal Wire Fence Divider ("sim to'siq") at x = 0!
      const fencePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, CHUNK_LEN), curbMat);
      fencePlinth.position.set(0, 0.09, 0);
      chunk.add(fencePlinth);

      for (const ry of [0.42, 0.8, 1.18]) {
        const wireRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, CHUNK_LEN, 6), wireMat);
        wireRail.rotation.x = Math.PI / 2;
        wireRail.position.set(0, ry, 0);
        chunk.add(wireRail);
      }
      // Semi-transparent wire diamond mesh curtain
      const wireCurtain = new THREE.Mesh(
        new THREE.PlaneGeometry(CHUNK_LEN, 1.0),
        new THREE.MeshBasicMaterial({
          color: 0xcbd5e1,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        })
      );
      wireCurtain.rotation.y = Math.PI / 2;
      wireCurtain.position.set(0, 0.72, 0);
      chunk.add(wireCurtain);

      for (let z = -CHUNK_LEN / 2 + 2; z < CHUNK_LEN / 2; z += 4) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.32, 8), fencePostMat);
        post.position.set(0, 0.66, z);
        post.castShadow = true;
        chunk.add(post);
      }

      // Sidewalk Streetlamps, Bushes & Realistic Yaypan Town Buildings
      for (let z = -CHUNK_LEN / 2 + 10; z < CHUNK_LEN / 2; z += 20) {
        for (const side of [-1, 1]) {
          const lamp = createStreetLamp3D(false);
          lamp.position.set(side * 10.6, 0, z);
          if (side > 0) lamp.rotation.y = Math.PI;
          chunk.add(lamp);

          const bush = createBush3D(0.85);
          bush.position.set(side * 12.6, 0, z + 6);
          chunk.add(bush);

          const bHeight = 6.2 + (Math.abs(z) % 3) * 1.4;
          const bMat = hwWallMats[Math.abs(Math.round(z + cIdx + side)) % hwWallMats.length];
          const bldg = new THREE.Mesh(new THREE.BoxGeometry(7.2, bHeight, 12.2), bMat);
          bldg.position.set(side * 17.5, bHeight / 2, z);
          bldg.castShadow = true;
          bldg.receiveShadow = true;
          const bRoof = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.38, 12.5), hwTrimMat);
          bRoof.position.set(side * 17.5, bHeight + 0.19, z);
          const winStrip = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, bHeight * 0.48, 9.6),
            hwGlassMat
          );
          winStrip.position.set(side * 13.86, bHeight * 0.56, z);
          chunk.add(bldg, bRoof, winStrip);
        }
      }

      chunk.position.z = -cIdx * CHUNK_LEN;
      highwayGroup.add(chunk);
      highwayChunks.push(chunk);
    }

    // Yaypan Markaziy Bog'i Gate Banner on LEFT side of road (shown near end of 60s highway run!)
    const parkGateGroup = new THREE.Group();
    const parkGateTex = registerTex(
      makeStage3SignTexture(
        '← YAYPAN MARKAZIY BOG‘I',
        'Xush kelibsiz! Yostiq Jangi maydoni',
        '#065F46',
        '#047857',
        '#FBBF24',
        '#FEF3C7',
        maxAnisotropy,
        1024,
        256
      )
    );
    const pColL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.1), archTealMat);
    pColL.position.set(-12.5, 2.6, -4.5);
    const pColR = pColL.clone();
    pColR.position.z = 4.5;
    const pBanner = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 1.8, 10.4),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45 })
    );
    pBanner.position.set(-12.5, 5.1, 0);
    const pFace = new THREE.Mesh(
      new THREE.PlaneGeometry(9.4, 1.55),
      new THREE.MeshStandardMaterial({ map: parkGateTex, roughness: 0.32 })
    );
    pFace.rotation.y = Math.PI / 2;
    pFace.position.set(-11.9, 5.1, 0);
    parkGateGroup.add(pColL, pColR, pBanner, pFace);
    parkGateGroup.visible = false;
    highwayGroup.add(parkGateGroup);

    // Pooled Highway Obstacles (Damas, Nexia, Truck, Jumpable Road Barrier)
    const obstaclePool: HighwayObstacle[] = [];
    const kindsCycle: HighwayObstacleKind[] = [
      'damas',
      'barrier',
      'nexia',
      'truck',
      'barrier',
      'damas',
      'nexia',
      'barrier',
      'nexia',
      'truck',
      'damas',
      'barrier',
    ];
    const carColors = [0xf8fafc, 0x38bdf8, 0xf43f5e, 0x0ea5e9, 0xf59e0b, 0x94a3b8];
    for (let i = 0; i < kindsCycle.length; i++) {
      const kind = kindsCycle[i];
      const mesh = createVehicleOrBarrier3D(
        kind,
        kind === 'damas' ? 0xf8fafc : carColors[i % carColors.length]
      );
      mesh.visible = false;
      highwayGroup.add(mesh);
      obstaclePool.push({
        active: false,
        kind,
        mesh,
        lane: 0,
        z: 0,
        speed: kind === 'barrier' ? 0 : kind === 'truck' ? 8.8 : 11.2,
        honked: false,
      });
    }

    // Opposing Decorative Traffic on Left Side of Wire Fence
    const oppTraffic: { mesh: THREE.Group; laneX: number; z: number; speed: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const k: HighwayObstacleKind = i % 2 === 0 ? 'nexia' : 'damas';
      const m = createVehicleOrBarrier3D(k, carColors[(i + 1) % carColors.length]);
      m.rotation.y = Math.PI;
      highwayGroup.add(m);
      oppTraffic.push({
        mesh: m,
        laneX: -HIGHWAY_LANES[i % 3],
        z: -i * 34 - 20,
        speed: 12.0,
      });
    }

    // Pooled Highway Coins (32)
    const hwCoins: HighwayCoin[] = [];
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(goldCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.visible = false;
      highwayGroup.add(m);
      hwCoins.push({ active: false, mesh: m, x: 0, y: 0.9, z: 0, phase: i * 0.4 });
    }

    // =========================================================================
    // WORLD C: YAYPAN MARKAZIY BOG'I (EXPLORE + ICE CREAM + HAYKAL + 3-OPPONENT PILLOW FIGHT)
    // =========================================================================
    const parkGroup = new THREE.Group();
    parkGroup.visible = false;
    scene.add(parkGroup);

    const pGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 })
    );
    pGrass.rotation.x = -Math.PI / 2;
    pGrass.receiveShadow = true;
    parkGroup.add(pGrass);

    const plazaMat = new THREE.MeshStandardMaterial({
      map: registerTex(cloneRepeatedTexture(textures.concrete, 4, 14)),
      bumpMap: registerTex(cloneRepeatedTexture(textures.concreteBump, 4, 14)),
      bumpScale: 0.025,
      color: 0xe2e8f0,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    // Long Park Avenue Promenade (z: +28..-22) + Central Plaza
    const parkWalkway = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 52), plazaMat);
    parkWalkway.rotation.x = -Math.PI / 2;
    parkWalkway.position.set(0, 0.018, 2);
    parkWalkway.receiveShadow = true;
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(14.5, 32), plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.022, -8);
    plaza.receiveShadow = true;
    parkGroup.add(parkWalkway, plaza);

    for (const pz of [20, 8]) {
      const pLampL = createStreetLamp3D(false);
      pLampL.position.set(-5.2, 0, pz);
      parkGroup.add(pLampL);
      const pLampR = createStreetLamp3D(false);
      pLampR.position.set(5.2, 0, pz);
      pLampR.rotation.y = Math.PI;
      parkGroup.add(pLampR);
    }
    for (const [bx, bz] of [
      [-6.5, 13.5],
      [6.5, 13.5],
      [-6.8, -5.5],
      [6.8, -5.5],
    ] as [number, number][]) {
      const pBush = createBush3D(0.95);
      pBush.position.set(bx, 0, bz);
      parkGroup.add(pBush);
    }

    // Park South Entrance Arch ("YAYPAN MARKAZIY BOG'I") at z = +25
    const parkEntryTex = registerTex(
      makeStage3SignTexture(
        'YAYPAN MARKAZIY BOG‘I',
        'Muzqaymoq yeb, Haykal yonidagi Oqsoqolga boring!',
        '#065F46',
        '#047857',
        '#FBBF24',
        '#FFFFFF',
        maxAnisotropy,
        1024,
        240
      )
    );
    for (const gx of [-5.2, 5.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.8, 1.1), archTealMat);
      col.position.set(gx, 2.4, 25);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), archGoldMat);
      cap.position.set(gx, 5.1, 25);
      parkGroup.add(col, cap);
    }
    const pEntBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.65, 1.1), archTealMat);
    pEntBeam.position.set(0, 4.6, 25);
    const pEntSign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 1.45),
      new THREE.MeshStandardMaterial({ map: parkEntryTex, roughness: 0.3 })
    );
    pEntSign.rotation.y = Math.PI;
    pEntSign.position.set(0, 4.6, 24.4);
    parkGroup.add(pEntBeam, pEntSign);

    // Entrance Ice Cream Cart ("MUZQAYMOQCHI") at (-4.8, 0, 17.5) + Trigger Ring
    const iceCreamCart = createIceCreamCart3D(textures, maxAnisotropy);
    iceCreamCart.disposables.forEach(registerTex);
    iceCreamCart.group.position.set(-4.8, 0, 17.5);
    iceCreamCart.group.rotation.y = Math.PI * 0.38;
    parkGroup.add(iceCreamCart.group);

    const iceCreamRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide })
    );
    iceCreamRing.rotation.x = -Math.PI / 2;
    iceCreamRing.position.set(-2.9, 0.04, 17.5);
    parkGroup.add(iceCreamRing);

    // Park Benches along the Avenue
    for (const [bx, bz, ry] of [
      [5.4, 17.5, -Math.PI / 2],
      [-5.4, 9.5, Math.PI / 2],
      [5.4, 9.5, -Math.PI / 2],
    ] as [number, number, number][]) {
      const bench = createParkBench3D(textures);
      bench.position.set(bx, 0, bz);
      bench.rotation.y = ry;
      parkGroup.add(bench);
    }

    // Animated Reflective Park Fountain at (+7.4, 0, 3.5)
    const fPool = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 0.45, 20),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 })
    );
    fPool.position.set(7.4, 0.225, 3.5);
    const fWater = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 28),
      animatedWater.material
    );
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.set(7.4, 0.46, 3.5);
    const fSpire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.45, 1.8, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    );
    fSpire.position.set(7.4, 0.95, 3.5);
    parkGroup.add(fPool, fWater, fSpire);

    // Grand Central Monument Statue ("HAYKAL") at (0, 0, -1.8)
    const monument = createMonumentStatue3D(textures, maxAnisotropy);
    monument.disposables.forEach(registerTex);
    monument.group.position.set(0, 0, -1.8);
    parkGroup.add(monument.group);

    // Suspended Wooden Beam & Straw Hay Arena at z = -14.5
    const ARENA_Z = -14.5;
    const arena = createPillowBeamArena3D(textures, maxAnisotropy);
    registerTex(arena.signTexture);
    arena.group.position.set(0, 0, ARENA_Z);
    parkGroup.add(arena.group);

    // Park Trees flanking Avenue & Arena
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rad = 18.0 + (i % 3) * 3.5;
      const tx = Math.cos(ang) * rad;
      const tz = -4 + Math.sin(ang) * (rad + 6);
      if (Math.abs(tx) < 6 && tz > 18) continue;
      const tr = createMulberryTree3D(textures, i % 5 === 0);
      tr.position.set(tx, 0, tz);
      parkGroup.add(tr);
    }

    // Cultural Choyxona teahouse & Novvoyxona (Tandir Somsa) stall inside Yaypan Park
    const parkChoyxona = createChoyxonaStall3D(textures);
    parkChoyxona.position.set(-10.8, 0, 12.5);
    parkChoyxona.rotation.y = Math.PI / 2;
    parkGroup.add(parkChoyxona);

    const parkNovvoyxona = createNovvoyxonaStall3D(textures);
    parkNovvoyxona.position.set(10.8, 0, 12.5);
    parkNovvoyxona.rotation.y = -Math.PI / 2;
    parkGroup.add(parkNovvoyxona);

    // Welcoming Yaypan Oqsoqol standing by the Haykal Statue (-2.6, 0, 2.2)
    const yaypanOqsoqol = createOqsoqol3D(textures);
    yaypanOqsoqol.root.position.set(-2.6, 0, 2.2);
    yaypanOqsoqol.root.rotation.y = 0.25;
    parkGroup.add(yaypanOqsoqol.root);

    const oqsoqolRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    oqsoqolRing.rotation.x = -Math.PI / 2;
    oqsoqolRing.position.set(-2.6, 0.04, 2.2);
    parkGroup.add(oqsoqolRing);

    const parkCrowd: VillagerRig3D[] = [];
    const crowdCols = [0x0f766e, 0x7c3aed, 0x0284c7, 0xd97706, 0xbe123c, 0x15803d];
    for (let i = 0; i < 8; i++) {
      const ang = -Math.PI * 0.15 - (i / 7) * Math.PI * 0.7;
      const vx = Math.cos(ang) * 7.8;
      const vz = ARENA_Z - Math.sin(ang) * 4.5 + 1.5;
      const vr = createClappingVillager3D(textures, crowdCols[i % crowdCols.length], i % 2 === 1, i * 0.8);
      vr.root.position.set(vx, 0, vz);
      vr.root.rotation.y = Math.atan2(-vx, ARENA_Z - vz);
      parkGroup.add(vr.root);
      parkCrowd.push(vr);
    }

    // Pillow Fight Opponent Rig (stands on +X side of wooden beam facing -X)
    const opponentRig = createChaser3D(textures, 0xef4444, 0x991b1b);
    opponentRig.root.position.set(1.65, 1.5, ARENA_Z);
    opponentRig.root.rotation.y = -Math.PI / 2;
    parkGroup.add(opponentRig.root);

    const oppPillow = createPillow3D(textures, 0xfef3c7);
    oppPillow.position.set(0, -0.44, 0.18);
    opponentRig.rightArmPivot.add(oppPillow);

    // =========================================================================
    // WORLD D: BICYCLE JOURNEY ("YAYPAN -> SVETOFOR -> FURQAT -> NAVBAHOR")
    // =========================================================================
    const bikeGroup = new THREE.Group();
    bikeGroup.visible = false;
    scene.add(bikeGroup);

    const bGrass = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94 })
    );
    bGrass.rotation.x = -Math.PI / 2;
    bGrass.position.set(40, 0, -70);
    bGrass.receiveShadow = true;
    bikeGroup.add(bGrass);

    // 1. Yaypan Park Exit Segment (x = 0, z: +22..-4)
    const parkExitShoulder = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 28), shoulderMat);
    parkExitShoulder.rotation.x = -Math.PI / 2;
    parkExitShoulder.position.set(0, 0.014, 9);
    parkExitShoulder.receiveShadow = true;
    const parkExitRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 26), asphaltStartMat);
    parkExitRoad.rotation.x = -Math.PI / 2;
    parkExitRoad.position.set(0, 0.028, 9);
    parkExitRoad.receiveShadow = true;
    const exitCurbL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 24), concreteCurbMat);
    exitCurbL.position.set(-4.3, 0.07, 10);
    const exitCurbR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 18), concreteCurbMat);
    exitCurbR.position.set(4.3, 0.07, 13);
    bikeGroup.add(parkExitShoulder, parkExitRoad, exitCurbL, exitCurbR);

    // Turn RIGHT Sign ("O'NGGA → SVETOFOR") at (0, 0, -6)
    const rightSignTex = registerTex(
      makeStage3SignTexture(
        'O‘NGGA BURILING →',
        'Svetofor chorrahasi · Furqat yo‘li',
        '#0F766E',
        '#064E3B',
        '#FBBF24',
        '#FFFFFF',
        maxAnisotropy,
        640,
        180
      )
    );
    const rightPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
    );
    rightPost.position.set(0, 1.6, -6.2);
    const rightBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.0, 0.14),
      new THREE.MeshStandardMaterial({ map: rightSignTex, roughness: 0.35 })
    );
    rightBoard.position.set(0, 2.8, -6.2);
    bikeGroup.add(rightPost, rightBoard);

    // 2. Main Yaypan Street Eastbound (x: -4..+64 at z = 0)
    const eastShoulder = new THREE.Mesh(new THREE.PlaneGeometry(70, 12.2), shoulderMat);
    eastShoulder.rotation.x = -Math.PI / 2;
    eastShoulder.position.set(30, 0.015, 0);
    eastShoulder.receiveShadow = true;
    const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(66, 8.4), asphaltEastMat);
    eastRoad.rotation.x = -Math.PI / 2;
    eastRoad.position.set(30, 0.03, 0);
    eastRoad.receiveShadow = true;
    const eastCurbN = new THREE.Mesh(new THREE.BoxGeometry(58, 0.14, 0.42), concreteCurbMat);
    eastCurbN.position.set(25, 0.07, -4.4);
    const eastCurbS = new THREE.Mesh(new THREE.BoxGeometry(58, 0.14, 0.42), concreteCurbMat);
    eastCurbS.position.set(33, 0.07, 4.4);
    bikeGroup.add(eastShoulder, eastRoad, eastCurbN, eastCurbS);
    for (let x = 2; x <= 56; x += 5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.24), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.044, 0);
      bikeGroup.add(dash);
    }
    for (const lx of [14, 34, 50]) {
      const bLamp = createStreetLamp3D(false);
      bLamp.position.set(lx, 0, -4.65);
      bLamp.rotation.y = -Math.PI / 2;
      bikeGroup.add(bLamp);
      const bBush = createBush3D(0.95);
      bBush.position.set(lx + 4, 0, 5.6);
      bikeGroup.add(bBush);
    }

    // Working 3D Traffic Light ("Svetofor") at Intersection (x = 58, z = 0)
    const trafficLight = createTrafficLight3D(maxAnisotropy);
    trafficLight.disposables.forEach(registerTex);
    trafficLight.group.position.set(62.5, 0, 0);
    bikeGroup.add(trafficLight.group);

    // 3. Inter-District Road Northbound (x = 58, z: +5..-182)
    const furqatShoulder = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 188), shoulderMat);
    furqatShoulder.rotation.x = -Math.PI / 2;
    furqatShoulder.position.set(58, 0.016, -88);
    furqatShoulder.receiveShadow = true;
    const furqatRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 184), asphaltFurqatMat);
    furqatRoad.rotation.x = -Math.PI / 2;
    furqatRoad.position.set(58, 0.031, -88);
    furqatRoad.receiveShadow = true;
    const furqatCurbL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 176), concreteCurbMat);
    furqatCurbL.position.set(53.6, 0.07, -92);
    const furqatCurbR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 184), concreteCurbMat);
    furqatCurbR.position.set(62.4, 0.07, -88);
    bikeGroup.add(furqatShoulder, furqatRoad, furqatCurbL, furqatCurbR);
    for (let z = -6; z >= -172; z -= 5) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 2.4), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(58, 0.045, z);
      bikeGroup.add(dash);
    }
    for (let z = -18; z >= -162; z -= 36) {
      const fLampL = createStreetLamp3D(false);
      fLampL.position.set(53.4, 0, z);
      bikeGroup.add(fLampL);
      const fLampR = createStreetLamp3D(false);
      fLampR.position.set(62.6, 0, z);
      fLampR.rotation.y = Math.PI;
      bikeGroup.add(fLampR);
      if (Math.abs(z + 38) > 10) {
        const fBush = createBush3D(0.95);
        fBush.position.set(52.2, 0, z - 12);
        bikeGroup.add(fBush);
      }
    }

    // Green Fields ("Dala va Ekinzor") along Inter-District Road
    const fieldMatA = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.92 });
    const fieldMatB = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.92 });
    for (let i = 0; i < 6; i++) {
      const fz = -24 - i * 11;
      const fldL = new THREE.Mesh(new THREE.PlaneGeometry(24, 9.5), i % 2 === 0 ? fieldMatA : fieldMatB);
      fldL.rotation.x = -Math.PI / 2;
      fldL.position.set(38, 0.02, fz);
      fldL.receiveShadow = true;
      const fldR = new THREE.Mesh(new THREE.PlaneGeometry(24, 9.5), i % 2 === 1 ? fieldMatA : fieldMatB);
      fldR.rotation.x = -Math.PI / 2;
      fldR.position.set(78, 0.02, fz);
      fldR.receiveShadow = true;
      bikeGroup.add(fldL, fldR);
    }

    // Modern 2-Story "Usmonov's School" Mandatory Checkpoint (x = 41.5, z = -38, left side of Furqat road)
    const usmonovSharedMats = createUsmonovSharedMaterials(textures);
    const usmonovSchool = createUsmonovSchool3D(textures, maxAnisotropy, usmonovSharedMats);
    usmonovSchool.disposables.forEach(registerTex);
    usmonovSchool.group.position.set(41.5, 0, -38);
    usmonovSchool.group.rotation.y = Math.PI / 2;
    bikeGroup.add(usmonovSchool.group);

    const usmonovCheckpointRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.95, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    usmonovCheckpointRing.rotation.x = -Math.PI / 2;
    usmonovCheckpointRing.position.set(58, 0.055, -38);
    bikeGroup.add(usmonovCheckpointRing);

    // WORLD D2: USMONOV'S SCHOOL INTERIOR & "ONA TILI" CLASSROOM WITH ABDULLAJON USTOZ
    const usmonovInteriorGroup = new THREE.Group();
    usmonovInteriorGroup.visible = false;
    scene.add(usmonovInteriorGroup);

    const classroomInterior = createClassroomInterior3D(textures, maxAnisotropy, usmonovSharedMats);
    classroomInterior.disposables.forEach(registerTex);
    usmonovInteriorGroup.add(classroomInterior.group);

    const ustozRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    ustozRing.rotation.x = -Math.PI / 2;
    ustozRing.position.set(0.4, 0.04, -3.5);
    usmonovInteriorGroup.add(ustozRing);

    // Two-Sided District Border Arch at (x = 58, z = -88)
    const borderArch = createDistrictBorderArch3D(maxAnisotropy);
    borderArch.disposables.forEach(registerTex);
    borderArch.group.position.set(58, 0, -88);
    bikeGroup.add(borderArch.group);

    // Uzbek Village Houses along Yaypan street & Furqat Navbahor road
    const houseConfigs: [number, number, number, number, number][] = [
      [18, -10.5, 0, 0xfef3c7, 0x0f766e],
      [38, 10.5, Math.PI, 0xe0f2fe, 0xb91c1c],
      [69, -62, -Math.PI / 2, 0xfce7f3, 0x0284c7],
      [48, -106, Math.PI / 2, 0xfef3c7, 0x15803d],
      [68, -118, -Math.PI / 2, 0xe0f2fe, 0x0f766e],
      [48, -134, Math.PI / 2, 0xfef9c3, 0xb91c1c],
      [68, -146, -Math.PI / 2, 0xd1fae5, 0x047857],
    ];
    for (const [hx, hz, ry, wc, rc] of houseConfigs) {
      const h = createVillageHouse3D(textures, wc, rc);
      h.position.set(hx, 0, hz);
      h.rotation.y = ry;
      bikeGroup.add(h);
    }

    // Lively Waving Villagers in Furqat District (z = -96..-156)
    const furqatVillagers: VillagerRig3D[] = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = 58 + side * 6.2;
      const vz = -98 - i * 10.5;
      const vr = createClappingVillager3D(textures, crowdCols[i % crowdCols.length], i % 2 === 1, i * 0.9);
      vr.root.position.set(vx, 0, vz);
      vr.root.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      bikeGroup.add(vr.root);
      furqatVillagers.push(vr);
    }

    // Instanced Poplar Trees along the Bicycle Route
    const bikePoplarCoords: [number, number][] = [];
    for (let x = 10; x <= 50; x += 8) {
      bikePoplarCoords.push([x, -7.8], [x, 7.8]);
    }
    for (let z = -12; z >= -164; z -= 9) {
      if (Math.abs(z + 88) > 6) {
        if (z < -56 || z > -20) bikePoplarCoords.push([51.5, z]);
        bikePoplarCoords.push([64.5, z]);
      }
    }
    const bTrunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8),
      new THREE.MeshStandardMaterial({ map: textures.wood, color: 0x9ca3af, roughness: 0.86 }),
      bikePoplarCoords.length
    );
    const bCrowns = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.1, 5.8, 9),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
      bikePoplarCoords.length
    );
    bikePoplarCoords.forEach(([px, pz], i) => {
      const sc = 0.88 + (i % 3) * 0.1;
      _dummyPos.set(px, 1.7 * sc, pz);
      _dummyQuat.identity();
      _dummyScale.set(sc, sc, sc);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      bTrunks.setMatrixAt(i, _dummyMat);
      _dummyPos.set(px, 4.9 * sc, pz);
      _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
      bCrowns.setMatrixAt(i, _dummyMat);
      _dummyColor.setHex(i % 2 === 0 ? 0x15803d : 0x22c55e);
      bCrowns.setColorAt(i, _dummyColor);
    });
    bTrunks.instanceMatrix.needsUpdate = true;
    bCrowns.instanceMatrix.needsUpdate = true;
    if (bCrowns.instanceColor) bCrowns.instanceColor.needsUpdate = true;
    bTrunks.computeBoundingSphere();
    bCrowns.computeBoundingSphere();
    bTrunks.castShadow = true;
    bCrowns.castShadow = true;
    bikeGroup.add(bTrunks, bCrowns);

    // Navbahor Mahallasi Crossroads Sign + Furqat Oqsoqol at (x = 58, z = -168)
    const navbahorSign = createNavbahorCrossroadsSign3D(maxAnisotropy);
    navbahorSign.disposables.forEach(registerTex);
    navbahorSign.group.position.set(58, 0, -172);
    bikeGroup.add(navbahorSign.group);

    const furqatOqsoqol = createOqsoqol3D(textures);
    furqatOqsoqol.root.position.set(58, 0, -166);
    furqatOqsoqol.root.rotation.y = 0;
    bikeGroup.add(furqatOqsoqol.root);

    const navbahorRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    navbahorRing.rotation.x = -Math.PI / 2;
    navbahorRing.position.set(58, 0.05, -166);
    bikeGroup.add(navbahorRing);

    // Collectible Gold Coins along the Bicycle Route
    const bikeCoins: RoadCoin[] = [];
    const bikeCoinCoords: [number, number][] = [
      [0, 12],
      [0, 5],
    ];
    for (let x = 8; x <= 52; x += 6) {
      bikeCoinCoords.push([x, x % 12 === 0 ? 1.4 : -1.4]);
    }
    for (let z = -10; z >= -156; z -= 8) {
      bikeCoinCoords.push([58 + (Math.round(z) % 16 === 0 ? 1.5 : -1.5), z]);
    }
    bikeCoinCoords.forEach(([cx, cz], idx) => {
      const m = new THREE.Mesh(goldCoinGeo, goldCoinMat);
      m.rotation.z = Math.PI / 2;
      m.position.set(cx, 0.95, cz);
      m.castShadow = true;
      bikeGroup.add(m);
      bikeCoins.push({ mesh: m, x: cx, z: cz, collected: false, phase: idx * 0.4 });
    });

    // =========================================================================
    // SHARED HERO, PILLOW, ICE CREAM CONE, BICYCLE, GOLDEN ARROW & PARTICLES
    // =========================================================================
    const hero = createHero3D(textures);
    hero.root.position.set(0, 0, 12);
    hero.root.rotation.y = Math.PI;
    scene.add(hero.root);

    const heroPillow = createPillow3D(textures, 0xffffff);
    heroPillow.position.set(0, -0.5, 0.2);
    heroPillow.visible = false;
    hero.rightArmPivot.add(heroPillow);

    const heroIceCream = createIceCreamCone3D();
    heroIceCream.position.set(0, -0.5, 0.12);
    heroIceCream.visible = false;
    hero.rightArmPivot.add(heroIceCream);

    const heroBicycle = createBicycle3D();
    heroBicycle.group.visible = false;
    hero.root.add(heroBicycle.group);

    const goldenArrow = createGoldenArrow3D();
    goldenArrow.position.set(0, 2.55, 12);
    scene.add(goldenArrow);

    const sunbeams = createSunbeamRig3D();
    scene.add(sunbeams.group);

    const featherPool = createFeatherBurstPool(scene, 36);
    const composer = createCinematicComposer(
      renderer,
      scene,
      camera,
      initW,
      initH,
      isSoftwareGl
    );
    const ambient8D = createSpatial8DAmbient();

    const particles: Particle3D[] = [];
    const particleGeo = new THREE.SphereGeometry(0.09, 6, 6);
    for (let i = 0; i < 65; i++) {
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
          p.maxLife = 0.58;
          p.vx = (Math.random() - 0.5) * 5.2;
          p.vy = 2.0 + Math.random() * 3.8;
          p.vz = (Math.random() - 0.5) * 5.2;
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
      highwayGroup.visible = true;
      parkGroup.visible = true;
      bikeGroup.visible = true;
      usmonovInteriorGroup.visible = true;
      renderer.compile(scene, camera);
      highwayGroup.visible = false;
      parkGroup.visible = false;
      bikeGroup.visible = false;
      usmonovInteriorGroup.visible = false;
    }

    // =========================================================================
    // RUNTIME STATE MACHINE
    // =========================================================================
    const state = {
      phase: 'village_road' as Stage3Phase,
      // Shared hero motion
      px: 0,
      pz: 12,
      py: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      playerYaw: Math.PI,
      camYaw: 0,
      camDragCooldown: 0,
      camDist: 5.4,
      frontView: false,
      camPos: new THREE.Vector3(0, 2.8, 17.4),
      camLook: new THREE.Vector3(0, 1.35, 10),
      runPhase: 0,
      stepDist: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashCdTimer: 0,
      roadCoins: 0,
      currentLandmark: 'Oqmasjid chiqishi',
      // Highway 60s Subway Surfers state
      highwayTimeLeft: 60,
      highwayScore: 0,
      highwayHits: 0,
      laneIdx: 1,
      hwZ: 0,
      hwSpawnTimer: 0.7,
      hwCoinTimer: 0.4,
      hwInvuln: 0,
      slideTimer: 0,
      shakeTimer: 0,
      parkGateSpawned: false,
      // Park & Ice Cream state
      nearIceCream: false,
      iceCreamEaten: false,
      iceCreamTimer: 0,
      iceCreamBoostSec: 0,
      // 3-Opponent Pillow Fight state
      pillowTimeLeft: 120,
      playerXBeam: -1.65,
      oppXBeam: 1.65,
      playerBalance: 100,
      oppBalance: 100,
      playerScore: 0,
      knockdowns: 0,
      oppIdx: 0,
      playerSwingTimer: 0,
      playerSwingDur: 0.3,
      playerAttackStyle: 'jab' as 'jab' | 'spin' | 'counter',
      playerGuarding: false,
      guardBtnHeld: false,
      autoGuardTimer: 0,
      counterReadyTimer: 0,
      oppWindupTimer: 0,
      oppSwingTimer: 0,
      oppDecisionTimer: 0.9,
      roundResetTimer: 0,
      playerKnocked: false,
      oppKnocked: false,
      // Bicycle Journey to Furqat & Usmonov's School Checkpoint state
      trafficLightTimer: 0,
      trafficLightColor: 'green' as 'red' | 'yellow' | 'green',
      svetoforChecked: false,
      usmonovVisited: false,
      ustozGreeted: false,
      ustozAutoExitTimer: 0,
      furqatArchCrossed: false,
      pedalAngle: 0,
      wheelAngle: 0,
      steerAngle: 0,
      dpad: { up: false, down: false, left: false, right: false },
      flashVal: 0,
      hudPushTimer: 0,
      slowMoTimer: 0,
      splashFx: 0,
      moykaSplashCool: 0,
      lastDashFx: 0,
      lastSplashFx: 0,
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
        life: 0.95,
      });
    };

    const getBikeDistLeft = (): number => {
      if (state.phase !== 'bicycle_furqat') return 225;
      if (state.pz > 5) {
        return Math.round(state.pz + 58 + 166);
      }
      if (state.px < 54) {
        return Math.round(58 - state.px + 166);
      }
      return Math.max(0, Math.round(state.pz + 166));
    };

    const pushHudNow = () => {
      propsRef.current.onHudChange({
        roadCoins: state.roadCoins,
        highwayTimeLeft: Math.ceil(state.highwayTimeLeft),
        highwayScore: state.highwayScore,
        highwayHits: state.highwayHits,
        pillowTimeLeft: Math.ceil(state.pillowTimeLeft),
        playerBalance: Math.max(0, Math.round(state.playerBalance)),
        opponentBalance: Math.max(0, Math.round(state.oppBalance)),
        playerScore: state.playerScore,
        knockdowns: state.knockdowns,
        opponentName: OPPONENT_NAMES[state.oppIdx % OPPONENT_NAMES.length],
        currentLandmark: state.currentLandmark,
        nearIceCream: state.nearIceCream,
        iceCreamBoostSec: Math.ceil(state.iceCreamBoostSec),
        counterReady: state.counterReadyTimer > 0,
        trafficLightColor: state.trafficLightColor,
        bikeDistanceLeft: getBikeDistLeft(),
      });
    };

    const enterHighwayPhase = () => {
      state.phase = 'highway';
      setPhaseLocal('highway');
      propsRef.current.onPhaseChange('highway');
      villageRoadGroup.visible = false;
      highwayGroup.visible = true;
      parkGroup.visible = false;
      bikeGroup.visible = false;
      usmonovInteriorGroup.visible = false;
      goldenArrow.visible = false;
      heroPillow.visible = false;
      heroIceCream.visible = false;
      heroBicycle.group.visible = false;

      state.highwayTimeLeft = 60;
      state.highwayScore = 0;
      state.highwayHits = 0;
      state.laneIdx = 1;
      state.px = HIGHWAY_LANES[1];
      state.py = 0;
      state.vy = 0;
      state.hwZ = 0;
      state.playerYaw = Math.PI;
      state.hwInvuln = 0;
      state.slideTimer = 0;
      state.hwSpawnTimer = 0.6;
      state.hwCoinTimer = 0.3;
      state.parkGateSpawned = false;
      state.flashVal = 0.8;
      setFlashAlpha(0.8);

      parkGateGroup.visible = false;
      highwayChunks.forEach((c, idx) => {
        c.position.z = -idx * CHUNK_LEN;
      });
      obstaclePool.forEach((o) => {
        o.active = false;
        o.mesh.visible = false;
      });
      hwCoins.forEach((hc) => {
        hc.active = false;
        hc.mesh.visible = false;
      });

      state.camPos.set(state.px, 3.8, 7.2);
      state.camLook.set(state.px, 1.5, -10);
      playSound('alert', propsRef.current.muted);
      propsRef.current.onToast(
        'Yaypan shoh ko‘chasi! 60 soniya mashinalardan qochib tanga yig‘ing (◀/▶ va Space)!'
      );
      pushHudNow();
    };

    const enterParkExplore = () => {
      state.phase = 'park_explore';
      setPhaseLocal('park_explore');
      propsRef.current.onPhaseChange('park_explore');
      villageRoadGroup.visible = false;
      highwayGroup.visible = false;
      parkGroup.visible = true;
      bikeGroup.visible = false;
      usmonovInteriorGroup.visible = false;
      goldenArrow.visible = true;
      heroPillow.visible = false;
      heroIceCream.visible = false;
      heroBicycle.group.visible = false;

      state.px = 0;
      state.pz = 21.5;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.frontView = false;
      state.nearIceCream = false;
      state.iceCreamEaten = false;
      state.iceCreamTimer = 0;
      state.currentLandmark = 'Yaypan Bog‘i kirishi · Muzqaymoqchi oldida';
      state.flashVal = 0.85;
      setFlashAlpha(0.85);
      setRoadBanner('Chapda Muzqaymoqchidan muzqaymoq oling, so‘ng to‘g‘ri Haykal yonidagi Oqsoqolga boring!');

      hero.root.scale.set(1, 1, 1);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, state.playerYaw, 0);
      opponentRig.root.position.set(1.65, 1.5, ARENA_Z);
      opponentRig.root.rotation.set(0, -Math.PI / 2, 0);
      opponentRig.root.visible = true;

      state.camPos.set(0, 2.7, 27.0);
      state.camLook.set(0, 1.35, 18.0);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('Yaypan Markaziy Bog‘i! Muzqaymoq yeb, Haykal yonidagi Oqsoqolga boring!');
      pushHudNow();
    };

    const eatIceCream = () => {
      if (state.phase !== 'park_explore' || !state.nearIceCream || state.iceCreamEaten) return;
      state.phase = 'ice_cream';
      setPhaseLocal('ice_cream');
      propsRef.current.onPhaseChange('ice_cream');
      state.iceCreamTimer = 2.6;
      state.iceCreamEaten = true;
      state.nearIceCream = false;
      state.iceCreamBoostSec = 35;
      heroIceCream.visible = true;
      goldenArrow.visible = false;
      hero.root.rotation.y = Math.PI * 0.15;
      propsRef.current.onCoinsDelta(15);
      triggerHaptic('win');
      playSound('coin', propsRef.current.muted);
      pushBadge(state.px, 2.2, state.pz, '🍦 ENERGIYA +100% · +15 🪙', '#FB7185');
      propsRef.current.onToast('🍦 Mazali muzqaymoq! Tezlik va Yostiq Jangi kuchi oshdi!');
      pushHudNow();
    };

    const enterParkWelcome = () => {
      state.phase = 'park_welcome';
      setPhaseLocal('park_welcome');
      propsRef.current.onPhaseChange('park_welcome');
      goldenArrow.visible = false;
      heroPillow.visible = true;
      heroIceCream.visible = false;

      state.px = -0.8;
      state.pz = 3.2;
      state.py = 0;
      state.vy = 0;
      state.playerYaw = -Math.PI * 0.72;
      state.flashVal = 0.65;
      setFlashAlpha(0.65);

      hero.root.scale.set(1, 1, 1);
      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, state.playerYaw, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      hero.leftLegPivot.rotation.set(0, 0, 0);
      hero.rightLegPivot.rotation.set(0, 0, 0);

      state.camPos.set(1.2, 2.6, 8.2);
      state.camLook.set(-1.6, 1.8, 0.4);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('Haykal yonidagi Yaypan Oqsoqoli 3 bosqichli Yostiq Jangini boshlamoqda!');
      pushHudNow();
    };

    const startPillowFight = () => {
      if (state.phase !== 'park_welcome') return;
      state.phase = 'pillow_fight';
      setPhaseLocal('pillow_fight');
      propsRef.current.onPhaseChange('pillow_fight');
      state.pillowTimeLeft = 120;
      state.playerXBeam = -1.75;
      state.oppXBeam = 1.75;
      state.playerBalance = 100;
      state.oppBalance = 100;
      state.playerScore = 0;
      state.knockdowns = 0;
      state.oppIdx = 0;
      state.playerSwingTimer = 0;
      state.playerSwingDur = 0.3;
      state.playerAttackStyle = 'jab';
      state.playerGuarding = false;
      state.autoGuardTimer = 0;
      state.counterReadyTimer = 0;
      state.oppWindupTimer = 0;
      state.oppSwingTimer = 0;
      state.oppDecisionTimer = 0.9;
      state.roundResetTimer = 0;
      state.playerKnocked = false;
      state.oppKnocked = false;

      hero.root.position.set(state.playerXBeam, 1.5, ARENA_Z);
      hero.root.rotation.set(0, Math.PI / 2, 0);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      heroPillow.visible = true;
      heroIceCream.visible = false;
      opponentRig.root.position.set(state.oppXBeam, 1.5, ARENA_Z);
      opponentRig.root.rotation.set(0, -Math.PI / 2, 0);

      playSound('shout', propsRef.current.muted);
      propsRef.current.onToast('3 nafar Yaypan polvonini yiqitib VELOSIPED yutib oling!');
      pushHudNow();
    };

    const mountBicycleJourney = () => {
      state.phase = 'bicycle_furqat';
      setPhaseLocal('bicycle_furqat');
      propsRef.current.onPhaseChange('bicycle_furqat');
      villageRoadGroup.visible = false;
      highwayGroup.visible = false;
      parkGroup.visible = false;
      bikeGroup.visible = true;
      usmonovInteriorGroup.visible = false;
      goldenArrow.visible = true;
      heroPillow.visible = false;
      heroIceCream.visible = false;
      heroBicycle.group.visible = true;

      state.px = 0;
      state.pz = 19;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.frontView = false;
      state.trafficLightTimer = 0;
      state.trafficLightColor = 'green';
      trafficLight.setPhase('green');
      state.svetoforChecked = false;
      state.usmonovVisited = false;
      state.ustozGreeted = false;
      state.ustozAutoExitTimer = 0;
      usmonovCheckpointRing.visible = true;
      setUsmonovDialogOpen(false);
      setUstozCountdown(3);
      state.furqatArchCrossed = false;
      state.pedalAngle = 0;
      state.wheelAngle = 0;
      state.steerAngle = 0;
      state.currentLandmark = 'Bog‘dan chiqish · O‘ngga buriling';
      state.flashVal = 0.85;
      setFlashAlpha(0.85);
      setRoadBanner('Bog‘dan chiqib O‘NGGA → Svetofordan CHAPGA → Usmonov maktabiga haydang!');

      bikeCoins.forEach((bc) => {
        bc.collected = false;
        bc.mesh.visible = true;
      });

      hero.root.scale.set(1, 1, 1);
      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, state.playerYaw, 0);
      hero.bodyPivot.position.set(0, 1.12, -0.06);
      hero.bodyPivot.rotation.set(0.28, 0, 0);

      state.camPos.set(0, 3.0, 24.5);
      state.camLook.set(0, 1.4, 15);
      triggerHaptic('win');
      playSound('bell', propsRef.current.muted);
      propsRef.current.onToast("🚲 Velosipedda yo'lga chiqdingiz! Svetofordan chapga Usmonov's Schoolga boring!");
      pushHudNow();
    };

    const enterUsmonovClassroom = () => {
      state.phase = 'usmonov_classroom';
      state.usmonovVisited = true;
      state.ustozGreeted = false;
      state.ustozAutoExitTimer = 0;
      usmonovCheckpointRing.visible = false;
      setUsmonovDialogOpen(false);
      setUstozCountdown(3);
      setPhaseLocal('usmonov_classroom');
      propsRef.current.onPhaseChange('usmonov_classroom');
      clearDirections();

      bikeGroup.visible = false;
      usmonovInteriorGroup.visible = true;
      heroBicycle.group.visible = false;
      goldenArrow.visible = true;

      state.px = -4.2;
      state.pz = 4.6;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.frontView = false;
      state.currentLandmark = "Usmonov's School · Ona tili xonasi";
      state.flashVal = 0.75;
      setFlashAlpha(0.75);
      setRoadBanner("Usmonov's School ichidasiz! Ona tili xonasiga kirib Abdullajon ustoz bilan ko‘rishing!");

      hero.root.scale.set(1, 1, 1);
      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, state.playerYaw, 0);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      hero.leftLegPivot.rotation.set(0, 0, 0);
      hero.rightLegPivot.rotation.set(0, 0, 0);
      animateHeroJoints(hero, 'idle', 0);

      state.camPos.set(-4.2, 2.7, 9.6);
      state.camLook.set(0.2, 1.4, -2.5);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast("🏫 Usmonov's School! Ona tili xonasida Abdullajon ustoz kutmoqda!");
      pushHudNow();
    };

    const exitUsmonovSchool = () => {
      if (state.phase !== 'usmonov_classroom') return;
      state.ustozAutoExitTimer = 0;
      setUsmonovDialogOpen(false);
      state.phase = 'bicycle_furqat';
      setPhaseLocal('bicycle_furqat');
      propsRef.current.onPhaseChange('bicycle_furqat');
      usmonovInteriorGroup.visible = false;
      bikeGroup.visible = true;
      heroBicycle.group.visible = true;
      goldenArrow.visible = true;

      state.px = 58;
      state.pz = -41.5;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.frontView = false;
      state.flashVal = 0.75;
      setFlashAlpha(0.75);
      state.currentLandmark = 'Furqat chegara darvozasiga yo‘l';
      setRoadBanner('Abdullajon ustoz oq fotiha berdilar! Furqat chegarasi → Navbahorga olg‘a!');

      hero.root.position.set(state.px, 0, state.pz);
      hero.root.rotation.set(0, state.playerYaw, 0);
      hero.bodyPivot.position.set(0, 1.12, -0.06);
      hero.bodyPivot.rotation.set(0.28, 0, 0);
      animateHeroJoints(hero, 'bike', 0);

      state.camPos.set(58, 3.0, -35.8);
      state.camLook.set(58, 1.4, -46.0);
      playSound('win', propsRef.current.muted);
      pushHudNow();
    };

    const restartAll = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
      state.dashTimer = 0;
      state.dashCooldown = 0;
      state.dashCdTimer = 0;
      state.roadCoins = 0;
      state.currentLandmark = 'Oqmasjid chiqishi';
      state.highwayTimeLeft = 60;
      state.highwayScore = 0;
      state.highwayHits = 0;
      state.pillowTimeLeft = 120;
      state.playerScore = 0;
      state.knockdowns = 0;
      state.nearIceCream = false;
      state.iceCreamEaten = false;
      state.iceCreamTimer = 0;
      state.iceCreamBoostSec = 0;
      state.counterReadyTimer = 0;
      state.svetoforChecked = false;
      state.usmonovVisited = false;
      state.ustozGreeted = false;
      state.ustozAutoExitTimer = 0;
      usmonovCheckpointRing.visible = true;
      setUsmonovDialogOpen(false);
      setUstozCountdown(3);
      state.furqatArchCrossed = false;
      state.frontView = false;
      state.camDist = 5.4;
      state.slowMoTimer = 0;
      state.splashFx = 0;
      state.moykaSplashCool = 0;
      state.lastDashFx = 0;
      state.lastSplashFx = 0;
      state.lastSlowMoFx = false;
      setDashFx(0);
      setSplashFx(0);
      setSlowMoActive(false);

      propsRef.current.onDashCooldownChange(0);
      activeBadges.length = 0;
      setBadges([]);

      state.phase = 'village_road';
      setPhaseLocal('village_road');
      propsRef.current.onPhaseChange('village_road');
      setRoadBanner(
        'Oqmasjiddan chapga buriling — 7-Maktab, Moyka, Masjid va Temirxona yonidan Yaypanga yuring!'
      );

      villageRoadGroup.visible = true;
      highwayGroup.visible = false;
      parkGroup.visible = false;
      bikeGroup.visible = false;
      usmonovInteriorGroup.visible = false;
      goldenArrow.visible = true;
      heroPillow.visible = false;
      heroIceCream.visible = false;
      heroBicycle.group.visible = false;

      roadCoins.forEach((rc) => {
        rc.collected = false;
        rc.mesh.visible = true;
      });
      hero.root.scale.set(1, 1, 1);
      hero.bodyPivot.position.set(0, 0.88, 0);
      hero.bodyPivot.rotation.set(0, 0, 0);
      hero.root.rotation.set(0, Math.PI, 0);
      hero.leftArmPivot.rotation.set(0, 0, 0);
      hero.rightArmPivot.rotation.set(0, 0, 0);
      state.px = 0;
      state.pz = 12;
      state.py = 0;
      state.vy = 0;
      state.vx = 0;
      state.vz = 0;
      state.playerYaw = Math.PI;
      state.camYaw = 0;
      state.camDragCooldown = 0;
      state.camPos.set(0, 2.8, 17.4);
      state.camLook.set(0, 1.35, 10);
      pushHudNow();
      if (initialTargetRef.current === 'highway') enterHighwayPhase();
      else if (initialTargetRef.current === 'park_explore') enterParkExplore();
      else if (initialTargetRef.current === 'bicycle_furqat') mountBicycleJourney();
    };
    restartRef.current = restartAll;
    if (initialTargetRef.current === 'highway') enterHighwayPhase();
    else if (initialTargetRef.current === 'park_explore') enterParkExplore();
    else if (initialTargetRef.current === 'bicycle_furqat') mountBicycleJourney();

    // Actions
    const clearDirections = () => {
      state.dpad = { up: false, down: false, left: false, right: false };
      state.guardBtnHeld = false;
      state.playerGuarding = false;
    };

    const stepLane = (delta: -1 | 1) => {
      if (state.phase === 'highway') {
        state.laneIdx = Math.max(0, Math.min(2, state.laneIdx + delta));
      }
    };

    const slideAction = () => {
      if (state.phase === 'highway') {
        if (state.py > 0.1) {
          state.vy = -19;
        } else {
          state.slideTimer = 0.55;
          triggerHaptic('dash');
          playSound('dash', propsRef.current.muted);
        }
      }
    };

    const doJump = () => {
      if (state.phase === 'village_road' || state.phase === 'park_explore' || state.phase === 'bicycle_furqat') {
        if (state.py <= 0.06) {
          state.vy = 9.0;
          state.py = 0.08;
          triggerHaptic('jump');
          playSound('jump', propsRef.current.muted);
        }
      } else if (state.phase === 'highway') {
        if (state.py <= 0.06) {
          state.vy = 10.8;
          state.py = 0.08;
          state.slideTimer = 0;
          triggerHaptic('jump');
          playSound('jump', propsRef.current.muted);
        }
      } else if (state.phase === 'park_welcome') {
        startPillowFight();
      } else if (state.phase === 'pillow_fight') {
        swingPillow('jab');
      } else if (state.phase === 'bicycle_reward') {
        mountBicycleJourney();
      }
    };

    const swingPillow = (style: 'jab' | 'spin' | 'counter' = 'jab') => {
      if (state.phase !== 'pillow_fight' || state.roundResetTimer > 0 || state.playerSwingTimer > 0)
        return;

      if (style === 'counter' && state.counterReadyTimer <= 0) {
        // Guard-Parry stance: raise shield briefly and wait for incoming swing or bash lightly
        state.autoGuardTimer = 0.75;
        state.playerGuarding = true;
        pushBadge(state.playerXBeam, 3.05, ARENA_Z, '🛡️ QARSHI TURISH!', '#38BDF8');
        return;
      }

      const dur = style === 'spin' ? 0.48 : style === 'counter' ? 0.36 : 0.28;
      state.playerSwingTimer = dur;
      state.playerSwingDur = dur;
      state.playerAttackStyle = style;
      state.playerGuarding = false;
      state.autoGuardTimer = 0;
      if (style === 'counter') state.counterReadyTimer = 0;

      playSound(style === 'jab' ? 'pillow' : 'dash', propsRef.current.muted);

      const dist = Math.abs(state.oppXBeam - state.playerXBeam);
      const reach = style === 'spin' ? 2.95 : style === 'counter' ? 2.85 : 2.55;
      if (dist < reach) {
        const boostBonus = state.iceCreamBoostSec > 0 ? 5 : 0;
        const baseDmg = style === 'spin' ? 38 : style === 'counter' ? 36 : 18;
        const dmg = baseDmg + boostBonus;
        const knock = style === 'spin' ? 0.92 : style === 'counter' ? 0.95 : 0.45;
        const pts = style === 'spin' ? 35 : style === 'counter' ? 50 : 15;

        state.oppBalance = Math.max(0, state.oppBalance - dmg);
        state.oppXBeam = Math.min(4.05, state.oppXBeam + knock);
        state.playerScore += pts;
        playSound('pillow', propsRef.current.muted);
        triggerHaptic(style === 'jab' ? 'pillow_light' : 'pillow_heavy');
        featherPool.spawnBurst(state.oppXBeam, 2.5, ARENA_Z, style === 'jab' ? 8 : 20);
        if (style !== 'jab') {
          state.slowMoTimer = 0.36;
          state.shakeTimer = 0.25;
        }
        for (let i = 0; i < (style === 'jab' ? 7 : 15); i++) {
          spawnParticle(
            state.oppXBeam,
            2.5,
            ARENA_Z,
            style === 'counter' ? 0x34d399 : i % 2 === 0 ? 0xffffff : 0xfbbf24
          );
        }
        pushBadge(
          state.oppXBeam,
          3.2,
          ARENA_Z,
          style === 'spin'
            ? '🌀 AYLANMA ZARB!'
            : style === 'counter'
            ? '⚡ QARSHI ZARB! +50'
            : `+${pts} 💥`,
          style === 'counter' ? '#34D399' : '#FBBF24'
        );

        if (state.oppBalance <= 0 || state.oppXBeam >= 3.95) {
          state.oppKnocked = true;
          state.roundResetTimer = 1.65;
          state.slowMoTimer = 0.48;
          state.knockdowns++;
          state.playerScore += 100;
          propsRef.current.onCoinsDelta(25);
          triggerHaptic('win');
          featherPool.spawnBurst(state.oppXBeam, 2.4, ARENA_Z, 26);
          playSound('win', propsRef.current.muted);
          pushBadge(state.oppXBeam, 3.4, ARENA_Z, `+100 (${state.knockdowns}/3) YIQITILDI!`, '#34D399');
          propsRef.current.onToast(
            `${OPPONENT_NAMES[state.oppIdx % OPPONENT_NAMES.length]} somonga quladi! (${state.knockdowns}/3)`
          );
        }
        pushHudNow();
      }
    };

    const doDash = () => {
      if (state.dashCooldown > 0) return;
      if (state.phase === 'pillow_fight') {
        state.dashCooldown = 3;
        state.dashCdTimer = 1.0;
        propsRef.current.onDashCooldownChange(3);
        swingPillow('spin');
        return;
      }
      if (
        state.phase === 'village_road' ||
        state.phase === 'highway' ||
        state.phase === 'park_explore' ||
        state.phase === 'bicycle_furqat'
      ) {
        state.dashTimer = 0.95;
        state.dashCooldown = 3;
        state.dashCdTimer = 1.0;
        propsRef.current.onDashCooldownChange(3);
        triggerHaptic('dash');
        playSound('dash', propsRef.current.muted);
        for (let i = 0; i < 8; i++) {
          spawnParticle(state.px, 0.9, state.phase === 'highway' ? state.hwZ : state.pz, 0x38bdf8);
        }
      }
    };

    const toggleFrontView = () => {
      if (
        state.phase !== 'village_road' &&
        state.phase !== 'park_explore' &&
        state.phase !== 'bicycle_furqat' &&
        state.phase !== 'usmonov_classroom'
      )
        return;
      state.frontView = !state.frontView;
      if (state.frontView) {
        state.camYaw = state.playerYaw;
        state.camDist = 3.2;
      } else {
        state.camYaw = state.playerYaw + Math.PI;
        state.camDist = state.phase === 'bicycle_furqat' ? 5.8 : 5.4;
      }
    };

    const adminComplete = () => {
      if (state.phase === 'finished') return;
      state.knockdowns = 3;
      state.phase = 'finished';
      setPhaseLocal('finished');
      propsRef.current.onPhaseChange('finished');
      propsRef.current.onCoinsDelta(100);
      triggerHaptic('win');
      playSound('win', propsRef.current.muted);
      propsRef.current.onToast('⚡ Admin: 3-bosqich (Yaypan → Navbahor) yakunlandi (+100 🪙)!');
      pushHudNow();
    };

    controlsRef.current = {
      jump: doJump,
      dash: doDash,
      toggleHide: () => {
        if (state.phase === 'village_road') enterHighwayPhase();
        else if (state.phase === 'park_explore') eatIceCream();
      },
      toggleFrontView,
      swingPillow: () => swingPillow('jab'),
      powerSmash: doDash,
      counterAttack: () => swingPillow('counter'),
      setGuard: (active: boolean) => {
        state.guardBtnHeld = active;
        state.playerGuarding = active;
      },
      eatIceCream,
      startPillowFight,
      mountBicycleJourney,
      exitUsmonovSchool,
      stepLane,
      slideAction,
      adminComplete,
      setDirection: (dir: DirectionKey, active: boolean) => {
        state.dpad[dir] = active;
        if (active && state.phase === 'highway') {
          if (dir === 'left') stepLane(-1);
          else if (dir === 'right') stepLane(1);
          else if (dir === 'up') doJump();
          else if (dir === 'down') slideAction();
        }
        if (state.phase === 'pillow_fight' && dir === 'up') {
          state.playerGuarding = active;
        }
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
      const firstPress = !keys[k];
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
      if (firstPress && state.phase === 'highway') {
        if (k === 'a' || e.code === 'ArrowLeft') stepLane(-1);
        else if (k === 'd' || e.code === 'ArrowRight') stepLane(1);
        else if (k === 'w' || e.code === 'ArrowUp') doJump();
        else if (k === 's' || e.code === 'ArrowDown') slideAction();
      }
      if (e.code === 'Space') doJump();
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doDash();
      else if (k === 'c') toggleFrontView();
      else if (k === 'f') {
        if (state.phase === 'park_explore') eatIceCream();
        else if (state.phase === 'pillow_fight') swingPillow('counter');
      } else if (e.code === 'Enter' && state.phase === 'usmonov_classroom' && state.ustozGreeted) {
        exitUsmonovSchool();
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
      state.camYaw -= dx * 0.0075;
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
      const timeScale = state.phase === 'pillow_fight' && state.slowMoTimer > 0 ? 0.28 : 1.0;
      const dt = rawDt * timeScale;
      elapsed += dt;

      textures.water.offset.x = (elapsed * 0.42) % 1;
      animatedWater.update(elapsed);
      sunbeams.update(
        elapsed,
        state.px,
        state.phase === 'highway' ? state.hwZ - 6 : state.pz
      );
      if (state.splashFx > 0) state.splashFx = Math.max(0, state.splashFx - rawDt * 1.15);
      if (state.moykaSplashCool > 0)
        state.moykaSplashCool = Math.max(0, state.moykaSplashCool - rawDt);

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

      if (state.phase === 'village_road') {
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

        const baseSpeed = hasTurbo ? 8.2 : 7.3;
        const mult = state.dashTimer > 0 ? 1.65 : 1.0;
        state.vx = THREE.MathUtils.damp(state.vx, dirX * baseSpeed * mult, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * baseSpeed * mult, 12, dt);

        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.2) {
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 11 * dt));
          let nx = state.px + state.vx * dt;
          let nz = state.pz + state.vz * dt;
          if (nz > 1.5) {
            nx = Math.max(-4.8, Math.min(4.8, nx));
            nz = Math.min(14, nz);
          } else {
            nx = Math.max(-146, Math.min(4.8, nx));
            nz = Math.max(-9.2, Math.min(1.5, nz));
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
          0.88 + (speed > 0.35 ? Math.abs(Math.sin(state.runPhase)) * 0.05 : Math.sin(elapsed * 2.5) * 0.01);
        animateHeroJoints(
          hero,
          state.py > 0.12 ? 'jump' : speed > 0.35 ? (state.dashTimer > 0 ? 'run' : 'walk') : 'idle',
          state.runPhase
        );
        hero.contactShadow.position.y = -state.py + 0.025;

        // Moyka water runoff splash effect when running past x = -56, z ~ 0.2
        if (
          Math.abs(state.px + 56) < 4.5 &&
          state.pz > -2.5 &&
          state.moykaSplashCool <= 0
        ) {
          state.moykaSplashCool = 0.9;
          state.splashFx = 0.95;
          triggerHaptic('splash');
          const sp = computeStereoSpatial(
            state.camPos.x,
            state.camPos.z,
            state.camLook.x,
            state.camLook.z,
            -56,
            5.5
          );
          playSound('splash', isMuted, sp.pan, sp.distance);
        }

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
          }
        }

        // Update current landmark HUD & guidance arrow
        let landmark = 'Oqmasjid chiqishi';
        if (state.px < -105) landmark = 'Temirxona → Yaypan shoh ko‘chasi';
        else if (state.px < -72) landmark = 'Masjid yonidan o‘tilmoqda';
        else if (state.px < -42) landmark = 'Moyka yonidan o‘tilmoqda';
        else if (state.px < -12) landmark = '7-Maktab yonidan o‘tilmoqda';
        if (landmark !== state.currentLandmark) {
          state.currentLandmark = landmark;
          setRoadBanner(landmark);
          pushHudNow();
        }

        const guideX = state.pz > 1.5 ? 0 : -142;
        const guideZ = -4;
        goldenArrow.visible = true;
        goldenArrow.position.set(state.px, state.py + 2.55 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
        goldenArrow.rotation.y = Math.atan2(guideX - state.px, guideZ - state.pz);

        if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.25) {
          state.camYaw = lerpAngle(state.camYaw, state.playerYaw + Math.PI, Math.min(1, 2.8 * dt));
        }
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const shoulder = state.frontView ? 0 : 0.48;
        _vCamTarget.set(
          state.px + sinCam * state.camDist + cosCam * shoulder,
          state.py + (state.frontView ? 1.65 : 2.55),
          state.pz + cosCam * state.camDist - sinCam * shoulder
        );
        _vLookTarget.set(
          state.px - sinCam * (state.frontView ? 0 : 1.5),
          state.py + (state.frontView ? 1.38 : 1.32),
          state.pz - cosCam * (state.frontView ? 0 : 1.5)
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

        sunLight.position.set(state.px + 14, 26, state.pz + 16);
        sunLight.target.position.set(state.px, 0, state.pz);
        sunLight.target.updateMatrixWorld();

        if (state.px <= -140) {
          enterHighwayPhase();
        }
      } else if (state.phase === 'highway') {
        // 60-Second Subway Surfers Style Yaypan Main Avenue!
        state.highwayTimeLeft = Math.max(0, state.highwayTimeLeft - dt);
        if (state.hwInvuln > 0) state.hwInvuln = Math.max(0, state.hwInvuln - dt);
        if (state.slideTimer > 0) state.slideTimer = Math.max(0, state.slideTimer - dt);
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

        const runSpeed = (hasTurbo ? 18.8 : 16.8) * (state.dashTimer > 0 ? 1.32 : 1.0);
        state.hwZ -= runSpeed * dt;
        state.highwayScore += Math.round(runSpeed * dt * 1.4);

        // Smooth Lane Switch
        const targetX = HIGHWAY_LANES[state.laneIdx];
        const prevX = state.px;
        state.px = THREE.MathUtils.damp(state.px, targetX, 15, dt);
        const leanRoll = THREE.MathUtils.clamp((prevX - state.px) * 1.4, -0.35, 0.35);

        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 28 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
          }
        }

        // Hero Running & Slide Animation
        state.runPhase += runSpeed * 0.72 * dt;
        hero.root.position.set(state.px, state.py, state.hwZ);
        hero.root.rotation.set(state.slideTimer > 0 ? -0.45 : 0, Math.PI, leanRoll);
        hero.root.scale.set(1, state.slideTimer > 0 ? 0.65 : 1, 1);
        hero.root.visible = state.hwInvuln <= 0 || Math.floor(elapsed * 16) % 2 === 0;
        const swing = Math.sin(state.runPhase) * 0.82;
        hero.leftLegPivot.rotation.x = swing;
        hero.rightLegPivot.rotation.x = -swing;
        hero.leftArmPivot.rotation.x = -swing * 0.9;
        hero.rightArmPivot.rotation.x = swing * 0.9;
        animateHeroJoints(hero, state.py > 0.12 ? 'jump' : 'run', state.runPhase);
        hero.contactShadow.position.y = -state.py + 0.025;

        // Leapfrog Highway Chunks + Ground Plane
        hGround.position.set(0, 0, state.hwZ - 40);
        for (const chunk of highwayChunks) {
          if (chunk.position.z > state.hwZ + CHUNK_LEN * 0.75) {
            chunk.position.z -= CHUNK_COUNT * CHUNK_LEN;
          }
        }

        // Opposing Traffic on Left Side of Wire Fence
        for (const ot of oppTraffic) {
          ot.z += ot.speed * dt;
          if (ot.z > state.hwZ + 18) {
            ot.z = state.hwZ - 110 - Math.random() * 45;
          }
          ot.mesh.position.set(ot.laneX, 0, ot.z);
        }

        // Spawn Oncoming Cars (Damas, Nexia, Truck) & Jumpable Barriers in 3 Playable Lanes
        state.hwSpawnTimer -= dt;
        if (state.hwSpawnTimer <= 0 && state.highwayTimeLeft > 3.0) {
          state.hwSpawnTimer = 0.85 + Math.random() * 0.45;
          const freeLane = Math.floor(Math.random() * 3);
          const countInWave = Math.random() < 0.65 ? 2 : 1;
          let placed = 0;
          for (let lane = 0; lane < 3 && placed < countInWave; lane++) {
            if (lane === freeLane) continue;
            const slot = obstaclePool.find((o) => !o.active);
            if (!slot) break;
            slot.active = true;
            slot.lane = lane;
            slot.z = state.hwZ - 95 - placed * 4;
            slot.honked = false;
            slot.mesh.position.set(HIGHWAY_LANES[lane], 0, slot.z);
            slot.mesh.visible = true;
            placed++;
          }
        }

        // Spawn Gold Coin Trails
        state.hwCoinTimer -= dt;
        if (state.hwCoinTimer <= 0 && state.highwayTimeLeft > 2.5) {
          state.hwCoinTimer = 1.25;
          const coinLane = Math.floor(Math.random() * 3);
          let spawned = 0;
          for (const hc of hwCoins) {
            if (hc.active) continue;
            hc.active = true;
            hc.x = HIGHWAY_LANES[coinLane];
            hc.y = 0.9;
            hc.z = state.hwZ - 76 - spawned * 2.7;
            hc.mesh.position.set(hc.x, hc.y, hc.z);
            hc.mesh.visible = true;
            spawned++;
            if (spawned >= 5) break;
          }
        }

        // Update Obstacles & Collisions
        for (const obs of obstaclePool) {
          if (!obs.active) continue;
          obs.z += obs.speed * dt;
          obs.mesh.position.z = obs.z;

          if (obs.z > state.hwZ + 12) {
            obs.active = false;
            obs.mesh.visible = false;
            continue;
          }

          const dx = Math.abs(state.px - HIGHWAY_LANES[obs.lane]);
          const dz = Math.abs(state.hwZ - obs.z);
          const hitHalfZ = obs.kind === 'truck' ? 3.1 : obs.kind === 'barrier' ? 0.8 : 2.1;

          if (!obs.honked && obs.kind !== 'barrier' && dz < 14 && dx < 4.5) {
            obs.honked = true;
            if (Math.random() < 0.55) {
              const sp = computeStereoSpatial(
                state.camPos.x,
                state.camPos.z,
                state.camLook.x,
                state.camLook.z,
                HIGHWAY_LANES[obs.lane],
                obs.z
              );
              playSound('honk', isMuted, sp.pan, sp.distance);
            }
          }

          if (state.hwInvuln <= 0 && dx < 1.1 && dz < hitHalfZ) {
            const clearedBarrier = obs.kind === 'barrier' && state.py > 0.95;
            if (!clearedBarrier) {
              state.hwInvuln = 1.4;
              state.shakeTimer = 0.35;
              state.highwayHits++;
              state.highwayScore = Math.max(0, state.highwayScore - 15);
              triggerHaptic('hit');
              playSound('lose', isMuted);
              spawnParticle(state.px, 1.1, state.hwZ, 0xef4444);
              pushBadge(state.px, 2.0, state.hwZ, 'TO‘QNASHUV! -15', '#FB7185');
            }
          }
        }

        // Collect Highway Gold Coins
        for (const hc of hwCoins) {
          if (!hc.active) continue;
          hc.mesh.rotation.y = elapsed * 3.5 + hc.phase;
          if (hc.z > state.hwZ + 10) {
            hc.active = false;
            hc.mesh.visible = false;
            continue;
          }
          if (
            Math.abs(state.px - hc.x) < 1.25 &&
            Math.abs(state.hwZ - hc.z) < 1.35 &&
            Math.abs(state.py + 0.85 - hc.y) < 1.4
          ) {
            hc.active = false;
            hc.mesh.visible = false;
            state.roadCoins++;
            state.highwayScore += 15;
            addCoins(10);
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              hc.x,
              hc.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            spawnParticle(hc.x, hc.y, hc.z, 0xfbbf24);
            pushBadge(hc.x, 1.8, hc.z, '+10 🪙', '#FBBF24');
          }
        }

        // Show Yaypan Central Park Gate on LEFT side of avenue near the end of 60s!
        if (state.highwayTimeLeft <= 4.0 && !state.parkGateSpawned) {
          state.parkGateSpawned = true;
          parkGateGroup.position.set(0, 0, state.hwZ - 78);
          parkGateGroup.visible = true;
        }

        // Camera behind runner with optional subtle shake
        const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.25 : 0;
        const shakeY = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.2 : 0;
        _vCamTarget.set(state.px * 0.82 + shakeX, 3.6 + state.py * 0.4 + shakeY, state.hwZ + 6.8);
        _vLookTarget.set(state.px * 0.6, 1.45, state.hwZ - 14);
        camera.fov = THREE.MathUtils.damp(camera.fov, state.dashTimer > 0 ? 68 : 60, 8, dt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 10 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 12 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        sunLight.position.set(18, 28, state.hwZ + 14);
        sunLight.target.position.set(state.px, 0, state.hwZ - 10);
        sunLight.target.updateMatrixWorld();

        state.hudPushTimer += dt;
        if (state.hudPushTimer >= 0.2) {
          state.hudPushTimer = 0;
          pushHudNow();
        }

        if (state.highwayTimeLeft <= 0) {
          hero.root.visible = true;
          hero.root.scale.set(1, 1, 1);
          enterParkExplore();
        }
      } else if (state.phase === 'park_explore') {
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
        if (state.iceCreamBoostSec > 0) {
          state.iceCreamBoostSec = Math.max(0, state.iceCreamBoostSec - dt);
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

        const baseSpeed = (hasTurbo ? 6.6 : 5.85) * (state.iceCreamBoostSec > 0 ? 1.25 : 1.0);
        const mult = state.dashTimer > 0 ? 1.65 : 1.0;
        state.vx = THREE.MathUtils.damp(state.vx, dirX * baseSpeed * mult, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * baseSpeed * mult, 12, dt);

        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.2) {
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 11 * dt));
          let nx = THREE.MathUtils.clamp(state.px + state.vx * dt, -10.5, 10.5);
          let nz = THREE.MathUtils.clamp(state.pz + state.vz * dt, -5.5, 24.5);
          // Collide gently with Haykal pedestal & Fountain
          if (Math.abs(nx) < 3.0 && nz < 1.2 && nz > -4.8) {
            if (Math.abs(state.px) >= 3.0) nx = state.px;
            else nz = state.pz;
          }
          if (Math.hypot(nx - 7.4, nz - 3.5) < 3.15) {
            nx = state.px;
            nz = state.pz;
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
          0.88 + (speed > 0.35 ? Math.abs(Math.sin(state.runPhase)) * 0.05 : Math.sin(elapsed * 2.5) * 0.01);
        animateHeroJoints(
          hero,
          state.py > 0.12 ? 'jump' : speed > 0.35 ? (state.dashTimer > 0 ? 'run' : 'walk') : 'idle',
          state.runPhase
        );
        hero.contactShadow.position.y = -state.py + 0.025;

        // Check proximity to Ice Cream Cart
        const distIce = Math.hypot(state.px + 2.9, state.pz - 17.5);
        const nowNearIce = !state.iceCreamEaten && distIce < 3.4;
        if (nowNearIce !== state.nearIceCream) {
          state.nearIceCream = nowNearIce;
          pushHudNow();
        }
        iceCreamRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);
        oqsoqolRing.scale.setScalar(1 + Math.sin(elapsed * 5 + 1) * 0.08);

        // Animate Oqsoqol & Crowd
        yaypanOqsoqol.whisperArmPivot.rotation.x = -0.8 + Math.sin(elapsed * 4) * 0.25;
        for (const v of parkCrowd) {
          const t = elapsed * 8 + v.phase;
          v.leftArmPivot.rotation.x = -1.05;
          v.rightArmPivot.rotation.x = -1.05;
          v.leftArmPivot.rotation.y = 0.3 + Math.sin(t) * 0.26;
          v.rightArmPivot.rotation.y = -0.3 - Math.sin(t) * 0.26;
        }

        // Golden Arrow points to Ice Cream first (if nearby/not eaten yet and still south), then Oqsoqol
        const targetX = !state.iceCreamEaten && state.pz > 13 ? -2.9 : -2.6;
        const targetZ = !state.iceCreamEaten && state.pz > 13 ? 17.5 : 2.2;
        goldenArrow.visible = true;
        goldenArrow.position.set(state.px, state.py + 2.55 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
        goldenArrow.rotation.y = Math.atan2(targetX - state.px, targetZ - state.pz);

        if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.25) {
          state.camYaw = lerpAngle(state.camYaw, state.playerYaw + Math.PI, Math.min(1, 2.6 * dt));
        }
        const sinCam = Math.sin(state.camYaw);
        const cosCam = Math.cos(state.camYaw);
        const shoulder = state.frontView ? 0 : 0.48;
        _vCamTarget.set(
          state.px + sinCam * state.camDist + cosCam * shoulder,
          state.py + (state.frontView ? 1.65 : 2.55),
          state.pz + cosCam * state.camDist - sinCam * shoulder
        );
        _vLookTarget.set(
          state.px - sinCam * (state.frontView ? 0 : 1.5),
          state.py + (state.frontView ? 1.38 : 1.32),
          state.pz - cosCam * (state.frontView ? 0 : 1.5)
        );
        camera.fov = THREE.MathUtils.damp(
          camera.fov,
          state.dashTimer > 0 ? 66 : state.frontView ? 48 : 58,
          8,
          dt
        );
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 10 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 12 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        sunLight.position.set(state.px + 14, 26, state.pz + 16);
        sunLight.target.position.set(state.px, 0, state.pz);
        sunLight.target.updateMatrixWorld();

        // Check arrival at Yaypan Oqsoqol & Haykal Statue
        if (Math.hypot(state.px + 2.6, state.pz - 2.2) < 3.4) {
          enterParkWelcome();
        }
      } else if (state.phase === 'ice_cream') {
        state.iceCreamTimer -= rawDt;
        const eatProg = 1 - Math.max(0, state.iceCreamTimer) / 2.6;
        hero.leftLegPivot.rotation.x = 0;
        hero.rightLegPivot.rotation.x = 0;
        hero.leftArmPivot.rotation.x = -0.15;
        hero.rightArmPivot.rotation.x = -1.65 + Math.sin(eatProg * Math.PI * 6) * 0.28;
        hero.rightArmPivot.rotation.y = 0.48;
        hero.headPivot.rotation.x = 0.14 + Math.sin(eatProg * Math.PI * 6) * 0.08;
        animateHeroJoints(hero, 'idle', 0);

        const faceDirX = Math.sin(hero.root.rotation.y);
        const faceDirZ = Math.cos(hero.root.rotation.y);
        _vCamTarget.set(state.px + faceDirX * 2.25, 1.72, state.pz + faceDirZ * 2.25);
        _vLookTarget.set(state.px, 1.48, state.pz);
        camera.fov = THREE.MathUtils.damp(camera.fov, 46, 8, rawDt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 8 * rawDt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 10 * rawDt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        if (state.iceCreamTimer <= 0) {
          heroIceCream.visible = false;
          hero.rightArmPivot.rotation.set(0, 0, 0);
          hero.headPivot.rotation.set(0, 0, 0);
          state.phase = 'park_explore';
          setPhaseLocal('park_explore');
          notifyPhase('park_explore');
          goldenArrow.visible = true;
          setRoadBanner('Energiya to‘ldi! Endi to‘g‘ri Haykal yonidagi Oqsoqolga boring!');
          pushHudNow();
        }
      } else if (state.phase === 'park_welcome') {
        // Yaypan Oqsoqol & local kids welcome hero in front of Haykal!
        yaypanOqsoqol.whisperArmPivot.rotation.x = -0.8 + Math.sin(elapsed * 4) * 0.25;
        for (const v of parkCrowd) {
          const t = elapsed * 9 + v.phase;
          v.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 3.8 + v.phase)) * 0.06;
          v.leftArmPivot.rotation.x = -1.05;
          v.rightArmPivot.rotation.x = -1.05;
          v.leftArmPivot.rotation.y = 0.3 + Math.sin(t) * 0.28;
          v.rightArmPivot.rotation.y = -0.3 - Math.sin(t) * 0.28;
        }
        _vCamTarget.set(1.2, 2.6, 8.2);
        _vLookTarget.set(-1.6, 1.8, 0.4);
        state.camPos.lerp(_vCamTarget, Math.min(1, 4 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 5 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'pillow_fight') {
        // 3-Opponent 3D Pillow Fight on Suspended Wooden Beam over Hay!
        state.pillowTimeLeft = Math.max(0, state.pillowTimeLeft - dt);
        if (state.iceCreamBoostSec > 0) state.iceCreamBoostSec = Math.max(0, state.iceCreamBoostSec - dt);
        if (state.counterReadyTimer > 0) {
          state.counterReadyTimer = Math.max(0, state.counterReadyTimer - dt);
        }
        if (state.autoGuardTimer > 0) {
          state.autoGuardTimer = Math.max(0, state.autoGuardTimer - dt);
        }

        // Animate clapping spectators
        for (const v of parkCrowd) {
          const t = elapsed * 10 + v.phase;
          v.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 4.2 + v.phase)) * 0.07;
          v.leftArmPivot.rotation.x = -1.05;
          v.rightArmPivot.rotation.x = -1.05;
          v.leftArmPivot.rotation.y = 0.32 + Math.sin(t) * 0.3;
          v.rightArmPivot.rotation.y = -0.32 - Math.sin(t) * 0.3;
        }

        if (state.roundResetTimer > 0) {
          state.roundResetTimer -= dt;
          if (state.oppKnocked) {
            opponentRig.root.position.y = THREE.MathUtils.damp(opponentRig.root.position.y, 0.35, 8, dt);
            opponentRig.root.rotation.z = THREE.MathUtils.damp(opponentRig.root.rotation.z, -1.2, 8, dt);
          }
          if (state.playerKnocked) {
            hero.root.position.y = THREE.MathUtils.damp(hero.root.position.y, 0.35, 8, dt);
            hero.root.rotation.z = THREE.MathUtils.damp(hero.root.rotation.z, 1.2, 8, dt);
          }

          if (state.roundResetTimer <= 0) {
            if (state.oppKnocked && state.knockdowns >= 3) {
              // All 3 Yaypan fighters defeated -> Award 3D Bicycle!
              state.oppKnocked = false;
              state.phase = 'bicycle_reward';
              setPhaseLocal('bicycle_reward');
              notifyPhase('bicycle_reward');
              addCoins(150);
              triggerHaptic('win');
              playSound('win', isMuted);
              toast('🏆 3 nafar polvonning barchasi yiqitildi! Yangi 3D VELOSIPED yutib oldingiz (+150 🪙)!');
              pushHudNow();
            } else {
              if (state.oppKnocked) state.oppIdx++;
              state.oppKnocked = false;
              state.playerKnocked = false;
              state.playerXBeam = -1.75;
              state.oppXBeam = 1.75;
              state.playerBalance = 100;
              state.oppBalance = 100;
              state.counterReadyTimer = 0;
              hero.root.position.set(state.playerXBeam, 1.5, ARENA_Z);
              hero.root.rotation.set(0, Math.PI / 2, 0);
              opponentRig.root.position.set(state.oppXBeam, 1.5, ARENA_Z);
              opponentRig.root.rotation.set(0, -Math.PI / 2, 0);
              pushBadge(
                0,
                3.0,
                ARENA_Z,
                `Keyingi raqib (${state.knockdowns + 1}/3): ${OPPONENT_NAMES[state.oppIdx % 3]}!`,
                '#38BDF8'
              );
              pushHudNow();
            }
          }
        } else {
          // Player Movement along Wooden Beam
          const moveRight =
            (keys['d'] || keys['arrowright'] || state.dpad.right ? 1 : 0) -
            (keys['a'] || keys['arrowleft'] || state.dpad.left ? 1 : 0);
          state.playerGuarding = Boolean(
            keys['w'] || keys['arrowup'] || state.dpad.up || state.guardBtnHeld || state.autoGuardTimer > 0
          );
          const hopping = Boolean(keys['s'] || keys['arrowdown'] || state.dpad.down);

          state.playerXBeam = THREE.MathUtils.clamp(
            state.playerXBeam + moveRight * 4.0 * dt,
            -3.85,
            state.oppXBeam - 1.05
          );

          let swingRotY = Math.PI / 2;
          if (state.playerSwingTimer > 0) {
            state.playerSwingTimer = Math.max(0, state.playerSwingTimer - dt);
            const prog = 1 - state.playerSwingTimer / state.playerSwingDur;
            if (state.playerAttackStyle === 'spin') {
              swingRotY = Math.PI / 2 + prog * Math.PI * 2;
              hero.rightArmPivot.rotation.x = -1.55;
              hero.rightArmPivot.rotation.y = 1.25;
            } else if (state.playerAttackStyle === 'counter') {
              hero.rightArmPivot.rotation.x = -1.8 - Math.sin(prog * Math.PI) * 1.2;
              hero.rightArmPivot.rotation.y = Math.sin(prog * Math.PI) * 1.1;
            } else {
              hero.rightArmPivot.rotation.x = -1.4 - Math.sin(prog * Math.PI) * 1.1;
              hero.rightArmPivot.rotation.y = Math.sin(prog * Math.PI) * 0.9;
            }
          } else if (state.playerGuarding) {
            hero.rightArmPivot.rotation.x = -1.25;
            hero.rightArmPivot.rotation.y = 0.55;
          } else {
            hero.rightArmPivot.rotation.x = -0.35;
            hero.rightArmPivot.rotation.y = 0;
          }

          hero.root.position.set(
            state.playerXBeam,
            1.5 + (hopping ? 0.35 : Math.abs(Math.sin(elapsed * 5)) * 0.03),
            ARENA_Z
          );
          hero.root.rotation.set(0, swingRotY, state.playerGuarding ? -0.08 : 0);
          animateHeroJoints(hero, 'pillow', 0);

          // Opponent AI on the beam
          const dist = state.oppXBeam - state.playerXBeam;
          if (state.oppWindupTimer > 0) {
            state.oppWindupTimer -= dt;
            opponentRig.rightArmPivot.rotation.x = -2.25;
            if (state.oppWindupTimer <= 0) {
              state.oppSwingTimer = 0.35;
              if (dist < 2.55 && !hopping) {
                const blocked = state.playerGuarding;
                const dmg = blocked ? 4 : 18 + state.oppIdx * 2;
                state.playerBalance = Math.max(0, state.playerBalance - dmg);
                state.playerXBeam = Math.max(-3.95, state.playerXBeam - (blocked ? 0.16 : 0.62));
                if (blocked) {
                  state.counterReadyTimer = 2.0;
                  state.autoGuardTimer = 0;
                }
                playSound('pillow', isMuted);
                triggerHaptic(blocked ? 'pillow_light' : 'hit');
                featherPool.spawnBurst(state.playerXBeam, 2.4, ARENA_Z, blocked ? 5 : 11);
                for (let i = 0; i < 6; i++) {
                  spawnParticle(state.playerXBeam, 2.4, ARENA_Z, blocked ? 0x38bdf8 : 0xffffff);
                }
                pushBadge(
                  state.playerXBeam,
                  3.1,
                  ARENA_Z,
                  blocked ? '🛡️ BLOK! QARSHI ZARB TAYYOR!' : `-${dmg}`,
                  blocked ? '#38BDF8' : '#FB7185'
                );
                if (state.playerBalance <= 0 || state.playerXBeam <= -3.9) {
                  state.playerKnocked = true;
                  state.roundResetTimer = 1.75;
                  state.slowMoTimer = 0.45;
                  triggerHaptic('hit');
                  featherPool.spawnBurst(state.playerXBeam, 2.3, ARENA_Z, 20);
                  playSound('lose', isMuted);
                  pushBadge(state.playerXBeam, 3.2, ARENA_Z, 'SOMONGA TUSHDINGIZ!', '#FB7185');
                }
                pushHudNow();
              }
            }
          } else if (state.oppSwingTimer > 0) {
            state.oppSwingTimer -= dt;
            opponentRig.rightArmPivot.rotation.x = -0.6;
          } else {
            opponentRig.rightArmPivot.rotation.x = -0.35;
            state.oppDecisionTimer -= dt;
            if (dist > 2.15) {
              state.oppXBeam = Math.max(state.playerXBeam + 1.1, state.oppXBeam - 2.2 * dt);
            } else if (dist < 1.35) {
              state.oppXBeam = Math.min(3.8, state.oppXBeam + 1.5 * dt);
            }
            if (state.oppDecisionTimer <= 0) {
              state.oppDecisionTimer = Math.max(0.62, 1.3 - state.oppIdx * 0.2);
              if (dist < 2.45) {
                state.oppWindupTimer = 0.48;
                pushBadge(state.oppXBeam, 3.3, ARENA_Z, '⚠️ ZARB!', '#F59E0B');
              }
            }
          }
          opponentRig.root.position.set(
            state.oppXBeam,
            1.5 + Math.abs(Math.sin(elapsed * 4.5 + 1)) * 0.03,
            ARENA_Z
          );
          opponentRig.root.rotation.set(0, -Math.PI / 2, 0);
        }

        // Side Arena Camera framing both duelists on the suspended wooden beam over hay
        const shakeX = state.shakeTimer > 0 ? (Math.random() - 0.5) * 0.18 : 0;
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - rawDt);
        _vCamTarget.set(
          (state.playerXBeam + state.oppXBeam) * 0.25 + shakeX,
          state.slowMoTimer > 0 ? 2.95 : 3.25,
          ARENA_Z + (state.slowMoTimer > 0 ? 6.6 : 7.8)
        );
        _vLookTarget.set((state.playerXBeam + state.oppXBeam) * 0.4, 2.05, ARENA_Z);
        camera.fov = THREE.MathUtils.damp(camera.fov, state.slowMoTimer > 0 ? 48 : 54, 8, rawDt);
        camera.updateProjectionMatrix();
        state.camPos.lerp(_vCamTarget, Math.min(1, 7 * rawDt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 8 * rawDt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);

        sunLight.position.set(12, 26, ARENA_Z + 14);
        sunLight.target.position.set(0, 1.5, ARENA_Z);
        sunLight.target.updateMatrixWorld();

        state.hudPushTimer += dt;
        if (state.hudPushTimer >= 0.2) {
          state.hudPushTimer = 0;
          pushHudNow();
        }

        if (state.pillowTimeLeft <= 0) {
          // Time up: grant extra 30s sudden-death or award bike if >= 2 KOs, else extend round cleanly
          state.pillowTimeLeft = 45;
          toast('⏱️ Qo‘shimcha 45 soniya! Barcha 3 polvonni yiqiting!');
        }
      } else if (state.phase === 'bicycle_reward') {
        // Gentle celebratory orbit around the arena while reward modal is open
        _vCamTarget.set(Math.sin(elapsed * 0.5) * 6.5, 3.6, ARENA_Z + Math.cos(elapsed * 0.5) * 6.5);
        _vLookTarget.set(0, 1.8, ARENA_Z);
        state.camPos.lerp(_vCamTarget, Math.min(1, 3 * dt));
        state.camLook.lerp(_vLookTarget, Math.min(1, 4 * dt));
        camera.position.copy(state.camPos);
        camera.lookAt(state.camLook);
      } else if (state.phase === 'bicycle_furqat') {
        // Player-Controlled 3D Bicycle Journey: Park Exit -> Right -> Svetofor -> Left -> Border Arch -> Navbahor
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

        // Cycle Working 3D Traffic Light ("Svetofor")
        state.trafficLightTimer = (state.trafficLightTimer + dt) % 9.0;
        const tlColor: 'red' | 'yellow' | 'green' =
          state.trafficLightTimer < 4.5
            ? 'green'
            : state.trafficLightTimer < 6.0
            ? 'yellow'
            : 'red';
        if (tlColor !== state.trafficLightColor) {
          state.trafficLightColor = tlColor;
          trafficLight.setPhase(tlColor);
          pushHudNow();
        }

        // Animate Furqat Waving Villagers
        for (const v of furqatVillagers) {
          v.bodyPivot.position.y = 0.8 + Math.abs(Math.sin(elapsed * 3.5 + v.phase)) * 0.04;
          v.rightArmPivot.rotation.x = -2.55;
          v.rightArmPivot.rotation.z = -0.35 + Math.sin(elapsed * 7 + v.phase) * 0.35;
          v.leftArmPivot.rotation.x = -0.3;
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

        const bikeSpeed = (hasTurbo ? 11.6 : 10.4) * (state.iceCreamBoostSec > 0 ? 1.15 : 1.0);
        const mult = state.dashTimer > 0 ? 1.55 : 1.0;
        state.vx = THREE.MathUtils.damp(state.vx, dirX * bikeSpeed * mult, 9, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * bikeSpeed * mult, 9, dt);

        const speed = Math.hypot(state.vx, state.vz);
        const insideBikeRoad = (x: number, z: number): boolean =>
          (x >= -4.2 && x <= 4.2 && z >= -4.2 && z <= 21.0) ||
          (x >= -4.2 && x <= 62.2 && z >= -4.2 && z <= 4.2) ||
          (x >= 53.8 && x <= 62.2 && z >= -170.0 && z <= 4.2);

        let steerDelta = 0;
        if (speed > 0.25) {
          const desiredYaw = Math.atan2(state.vx, state.vz);
          const prevYaw = state.playerYaw;
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 9 * dt));
          steerDelta = THREE.MathUtils.clamp((desiredYaw - prevYaw) * 1.4, -0.35, 0.35);

          const nx = state.px + state.vx * dt;
          const nz = state.pz + state.vz * dt;
          if (insideBikeRoad(nx, nz)) {
            state.px = nx;
            state.pz = nz;
          } else if (insideBikeRoad(nx, state.pz)) {
            state.px = nx;
          } else if (insideBikeRoad(state.px, nz)) {
            state.pz = nz;
          }
          state.pedalAngle += speed * 0.68 * dt;
          state.wheelAngle += speed * 2.8 * dt;
        }

        if (state.py > 0 || state.vy > 0) {
          state.py += state.vy * dt;
          state.vy -= 26 * dt;
          if (state.py <= 0) {
            state.py = 0;
            state.vy = 0;
            playSound('land', isMuted);
          }
        }

        // Animate Hero Pedaling & Steering 3D Bicycle
        state.steerAngle = THREE.MathUtils.damp(state.steerAngle, steerDelta, 10, dt);
        hero.root.position.set(state.px, state.py, state.pz);
        hero.root.rotation.set(0, state.playerYaw, -state.steerAngle * 0.4);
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

        // Collect Bicycle Road Coins
        for (const bc of bikeCoins) {
          if (bc.collected) continue;
          bc.mesh.rotation.y = elapsed * 2.8 + bc.phase;
          bc.mesh.position.y = 0.9 + Math.sin(elapsed * 3.5 + bc.phase) * 0.12;
          if (Math.hypot(state.px - bc.x, state.pz - bc.z) < 1.55) {
            bc.collected = true;
            bc.mesh.visible = false;
            state.roadCoins++;
            addCoins(10);
            triggerHaptic('coin');
            const sp = computeStereoSpatial(
              state.camPos.x,
              state.camPos.z,
              state.camLook.x,
              state.camLook.z,
              bc.x,
              bc.z
            );
            playSound('coin', isMuted, sp.pan, sp.distance);
            spawnParticle(bc.x, 1.0, bc.z, 0xfbbf24);
            pushBadge(bc.x, 2.0, bc.z, '+10 🪙', '#FBBF24');
          }
        }

        // Check Svetofor Intersection Crossing
        if (state.px >= 52 && !state.svetoforChecked) {
          state.svetoforChecked = true;
          if (state.trafficLightColor === 'green') {
            addCoins(25);
            triggerHaptic('coin');
            playSound('bell', isMuted);
            pushBadge(58, 2.6, 0, '🟢 YASHIL CHIROQ +25 🪙', '#34D399');
            toast('🟢 Yashil chiroqdan namunali o‘tdingiz (+25 🪙)! Endi CHAPGA buriling!');
          } else if (state.trafficLightColor === 'yellow') {
            addCoins(10);
            pushBadge(58, 2.6, 0, '🟡 SARIQ — EHTIYOT!', '#FACC15');
          } else {
            triggerHaptic('hit');
            pushBadge(58, 2.6, 0, '🔴 QIZIL CHIROQ!', '#FB7185');
            toast('⚠️ Qizil chiroq yongan edi — ehtiyot bo‘ling!');
          }
        }

        // Animate Usmonov's School Flag & Check Mandatory Checkpoint Stop
        usmonovSchool.flagMesh.rotation.y = Math.sin(elapsed * 4.5) * 0.22;
        usmonovCheckpointRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);
        if (!state.usmonovVisited && state.px >= 52 && state.pz <= -36) {
          enterUsmonovClassroom();
        } else {
          // Check Two-Sided District Border Arch Crossing
          if (state.pz <= -88 && !state.furqatArchCrossed) {
            state.furqatArchCrossed = true;
            addCoins(30);
            triggerHaptic('win');
            playSound('win', isMuted);
            pushBadge(58, 3.2, -88, 'FURQAT TUMANIGA XUSH KELIBSIZ! +30 🪙', '#34D399');
            toast('🎉 O‘zbekiston tumani tugadi — Furqat tumaniga xush kelibsiz (+30 🪙)!');
          }

          navbahorRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);

          // Update Landmark Banner & Golden Arrow
          let bLandmark = 'Bog‘dan chiqish · O‘ngga buriling →';
          if (state.pz <= -125) bLandmark = 'Furqat · Navbahor mahallasi yaqin!';
          else if (state.pz <= -88) bLandmark = 'Furqat tumani! Qishloq uylari yonidan o‘tilmoqda';
          else if (state.usmonovVisited && state.pz <= -40)
            bLandmark = 'Tumanlararo yo‘l · Oldinda Furqat chegarasi';
          else if (!state.usmonovVisited && state.px >= 53 && state.pz < -4)
            bLandmark = "Oldinda Usmonov's School (Majburiy bekat!)";
          else if (state.px >= 42) bLandmark = 'Svetofor chorrahasi → Chapga buriling!';
          else if (state.px >= 6) bLandmark = 'Yaypan asosiy ko‘chasi → Svetoforga';
          if (bLandmark !== state.currentLandmark) {
            state.currentLandmark = bLandmark;
            setRoadBanner(bLandmark);
            pushHudNow();
          }

          const guideX = state.pz > 4.2 ? 0 : state.px < 53 ? 58 : 58;
          const guideZ = state.pz > 4.2 ? 0 : state.px < 53 ? 0 : !state.usmonovVisited ? -38 : -166;
          goldenArrow.visible = true;
          goldenArrow.position.set(state.px, state.py + 2.75 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
          goldenArrow.rotation.y = Math.atan2(guideX - state.px, guideZ - state.pz);

          if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.25) {
            state.camYaw = lerpAngle(state.camYaw, state.playerYaw + Math.PI, Math.min(1, 3.2 * dt));
          }
          const sinCam = Math.sin(state.camYaw);
          const cosCam = Math.cos(state.camYaw);
          const shoulder = state.frontView ? 0 : 0.45;
          _vCamTarget.set(
            state.px + sinCam * state.camDist + cosCam * shoulder,
            state.py + (state.frontView ? 1.85 : 2.75),
            state.pz + cosCam * state.camDist - sinCam * shoulder
          );
          _vLookTarget.set(
            state.px - sinCam * (state.frontView ? 0 : 1.8),
            state.py + (state.frontView ? 1.55 : 1.4),
            state.pz - cosCam * (state.frontView ? 0 : 1.8)
          );
          camera.fov = THREE.MathUtils.damp(
            camera.fov,
            state.dashTimer > 0 ? 68 : state.frontView ? 48 : 60,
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

          sunLight.position.set(state.px + 14, 28, state.pz + 16);
          sunLight.target.position.set(state.px, 0, state.pz);
          sunLight.target.updateMatrixWorld();

          state.hudPushTimer += dt;
          if (state.hudPushTimer >= 0.25) {
            state.hudPushTimer = 0;
            pushHudNow();
          }

          // Arrival at Navbahor Mahallasi Crossroads -> Furqat Oqsoqol!
          if (Math.hypot(state.px - 58, state.pz + 165) < 4.5) {
            state.phase = 'finished';
            setPhaseLocal('finished');
            notifyPhase('finished');
            addCoins(100);
            triggerHaptic('win');
            playSound('win', isMuted);
            toast('🏁 Furqat tumani, Navbahor mahallasiga yetib keldingiz! (+100 🪙)');
            pushHudNow();
          }
        }
      } else if (state.phase === 'usmonov_classroom') {
        // Walk around inside Usmonov's School & enter the Ona tili classroom!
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

        classroomInterior.teacherArmPivot.rotation.x = -0.75 + Math.sin(elapsed * 4) * 0.24;
        ustozRing.visible = !state.ustozGreeted;
        ustozRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.08);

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

        const walkSpeed = hasTurbo ? 5.2 : 4.5;
        state.vx = THREE.MathUtils.damp(state.vx, dirX * walkSpeed, 12, dt);
        state.vz = THREE.MathUtils.damp(state.vz, dirZ * walkSpeed, 12, dt);
        const speed = Math.hypot(state.vx, state.vz);
        if (speed > 0.2) {
          const desiredYaw = Math.atan2(state.vx, state.vz);
          state.playerYaw = lerpAngle(state.playerYaw, desiredYaw, Math.min(1, 11 * dt));
          state.px = THREE.MathUtils.clamp(state.px + state.vx * dt, -6.8, 6.8);
          state.pz = THREE.MathUtils.clamp(state.pz + state.vz * dt, -4.4, 5.6);
          state.runPhase += speed * 1.9 * dt;
          state.stepDist += speed * dt;
          if (state.stepDist > 1.8) {
            state.stepDist = 0;
            playSound('step', isMuted);
          }
        } else {
          state.runPhase = 0;
        }

        hero.root.position.set(state.px, 0, state.pz);
        hero.root.rotation.y = state.playerYaw;
        const swing = speed > 0.35 ? Math.sin(state.runPhase) * 0.65 : 0;
        hero.leftLegPivot.rotation.x = swing;
        hero.rightLegPivot.rotation.x = -swing;
        hero.leftArmPivot.rotation.x = -swing * 0.8;
        hero.rightArmPivot.rotation.x = swing * 0.8;
        hero.bodyPivot.position.y = 0.88 + Math.abs(Math.sin(state.runPhase)) * 0.04;
        animateHeroJoints(hero, speed > 0.35 ? 'walk' : 'idle', state.runPhase);
        hero.contactShadow.position.y = 0.025;

        goldenArrow.visible = !state.ustozGreeted;
        goldenArrow.position.set(state.px, 2.45 + Math.sin(elapsed * 4.5) * 0.14, state.pz);
        goldenArrow.rotation.y = Math.atan2(0.4 - state.px, -3.5 - state.pz);

        if (!state.ustozGreeted && Math.hypot(state.px - 0.4, state.pz + 3.5) < 2.6) {
          state.ustozGreeted = true;
          state.ustozAutoExitTimer = 3.0;
          setUstozCountdown(3);
          addCoins(35);
          triggerHaptic('win');
          playSound('duo', isMuted);
          setUsmonovDialogOpen(true);
          setRoadBanner(
            "Abdullajon ustoz: «Oq yo‘l, shogirdim!» · «Davom etish» ni bosing (3s da avtomatik chiqadi)"
          );
          pushBadge(0.4, 2.6, -4.2, '📚 +35 🪙 · USTOZ DUOSI!', '#34D399');
        }

        if (state.ustozGreeted && state.ustozAutoExitTimer > 0) {
          state.ustozAutoExitTimer = Math.max(0, state.ustozAutoExitTimer - dt);
          const secLeft = Math.max(1, Math.ceil(state.ustozAutoExitTimer));
          setUstozCountdown((prev) => (prev !== secLeft ? secLeft : prev));
          if (state.ustozAutoExitTimer <= 0) {
            exitUsmonovSchool();
          }
        }

        if (state.phase === 'usmonov_classroom') {
          if (state.ustozGreeted && speed < 0.25 && state.camDragCooldown <= 0) {
            _vCamTarget.set(1.6, 2.15, -0.5);
            _vLookTarget.set(0.3, 1.55, -4.6);
          } else {
            if (!state.frontView && !dragging && state.camDragCooldown <= 0 && speed > 0.25) {
              state.camYaw = lerpAngle(state.camYaw, state.playerYaw + Math.PI, Math.min(1, 2.6 * dt));
            }
            const sinCam = Math.sin(state.camYaw);
            const cosCam = Math.cos(state.camYaw);
            const dist = state.frontView ? 2.8 : 4.2;
            _vCamTarget.set(state.px + sinCam * dist, 2.35, state.pz + cosCam * dist);
            _vLookTarget.set(state.px, 1.35, state.pz - 1.2);
          }
          camera.fov = THREE.MathUtils.damp(camera.fov, state.ustozGreeted ? 48 : 56, 8, dt);
          camera.updateProjectionMatrix();
          state.camPos.lerp(_vCamTarget, Math.min(1, 9 * dt));
          state.camLook.lerp(_vLookTarget, Math.min(1, 10 * dt));
          camera.position.copy(state.camPos);
          camera.lookAt(state.camLook);

          sunLight.position.set(4, 18, 8);
          sunLight.target.position.set(0, 0, -2);
          sunLight.target.updateMatrixWorld();
        }
      }

      // Update 3D Exploding Feathers + Particles + Badges + 8D Spatial Audio + 7D Overlay
      featherPool.update(dt, elapsed);

      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vy -= 7.5 * dt;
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

      const dashAmt = state.dashTimer > 0 ? Math.min(1, state.dashTimer / 0.85) : 0;
      const slowMoAmt =
        state.phase === 'pillow_fight' && state.slowMoTimer > 0
          ? Math.min(1, state.slowMoTimer / 0.36)
          : 0;
      const slowMoNow = slowMoAmt > 0.05;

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
      if (slowMoNow !== state.lastSlowMoFx) {
        state.lastSlowMoFx = slowMoNow;
        setSlowMoActive(slowMoNow);
      }

      if (state.phase === 'village_road') {
        const roadSpd = Math.hypot(state.vx, state.vz);
        const wSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          -56,
          5.5
        );
        const wGain = Math.max(0, 0.11 * (1 - wSp.distance / 28));
        const mSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          -142,
          -4
        );
        ambient8D.update({
          muted: isMuted,
          waterPan: wSp.pan,
          waterGain: wGain,
          windGain: state.dashTimer > 0 ? 0.13 : roadSpd > 6.5 ? 0.045 : 0,
          windPan: 0,
          musicPan: mSp.pan,
          musicGain: Math.max(0.006, 0.025 / (1 + mSp.distance * 0.02)),
        });
      } else if (state.phase === 'highway') {
        ambient8D.update({
          muted: isMuted,
          waterGain: 0,
          windGain: state.dashTimer > 0 ? 0.15 : 0.085,
          windPan: 0,
          musicGain: 0.014,
          musicPan: 0,
        });
      } else if (state.phase === 'bicycle_furqat') {
        const bSpd = Math.hypot(state.vx, state.vz);
        ambient8D.update({
          muted: isMuted,
          waterGain: 0,
          windGain: state.dashTimer > 0 ? 0.14 : bSpd > 6 ? 0.065 : 0.015,
          windPan: 0,
          musicPan: 0,
          musicGain: Math.max(0.012, 0.045 / (1 + Math.max(0, state.pz + 166) * 0.02)),
        });
      } else {
        const fSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          7.4,
          3.5
        );
        const mSp = computeStereoSpatial(
          state.camPos.x,
          state.camPos.z,
          state.camLook.x,
          state.camLook.z,
          0,
          ARENA_Z
        );
        ambient8D.update({
          muted: isMuted,
          waterPan: fSp.pan,
          waterGain: Math.max(0.015, 0.085 / (1 + fSp.distance * 0.07)),
          windGain: slowMoNow ? 0.075 : 0,
          windPan: 0,
          musicPan: mSp.pan,
          musicGain: 0.032,
        });
      }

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
      featherPool.dispose();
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
      <SensoryOverlay7D
        dashIntensity={dashFx}
        splashIntensity={splashFx}
        slowMoActive={slowMoActive}
      />

      {(phaseLocal === 'village_road' ||
        phaseLocal === 'park_explore' ||
        phaseLocal === 'bicycle_furqat' ||
        phaseLocal === 'usmonov_classroom') && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          className="pointer-events-none absolute top-3 inset-x-0 mx-auto w-fit max-w-[92%] z-10 rounded-xl border border-amber-400/60 px-4 py-1.5 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-amber-300">{roadBanner}</div>
        </div>
      )}

      {phaseLocal === 'highway' && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
          className="pointer-events-none absolute top-3 inset-x-0 mx-auto w-fit max-w-[92%] z-10 rounded-xl border border-sky-400/60 px-4 py-1.5 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-sky-200">
            🚗 YAYPAN SHOH KO‘CHASI · ◀/▶ yo‘lak almashtiring · Space/▲: to‘siqdan sakrang!
          </div>
        </div>
      )}

      {phaseLocal === 'ice_cream' && (
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)' }}
          className="pointer-events-none absolute bottom-5 inset-x-0 mx-auto w-fit max-w-[90%] z-10 rounded-xl border border-rose-400/70 px-5 py-2 text-center shadow-lg"
        >
          <div className="text-xs md:text-sm font-extrabold text-rose-300">
            🍦 Mazali muzqaymoq! Energiya va Yostiq Jangi kuchi +100% ga ko‘tarildi!
          </div>
        </div>
      )}

      {phaseLocal === 'park_welcome' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.8)' }}
          className="absolute inset-0 z-20 flex items-end justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.96)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">🏛️👴🌳</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              Haykal va Yaypan Oqsoqoli
            </h3>
            <p className="text-xs md:text-sm text-emerald-100 leading-relaxed">
              Yog‘och to‘sin ustida <b>3 nafar Yaypan polvoni</b> (Botir, Dilshod, Polvon Rustam)
              seni kutmoqda! Uchala raqibni yiqitsang, yangi <b>3D VELOSIPED</b> sovg‘a qilinadi!
            </p>
            <button
              onClick={() => controlsRef.current?.startPillowFight()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              Yostiq Jangini Boshlash! 🪶 →
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'usmonov_classroom' && usmonovDialogOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-end justify-center p-4 md:p-5">
          <div
            style={{ backgroundColor: 'rgba(12, 74, 110, 0.96)' }}
            className="pointer-events-auto border-2 border-amber-400 rounded-3xl p-4 md:p-5 max-w-md w-full text-center space-y-3 shadow-2xl"
          >
            <div className="text-3xl">👨‍🏫📚✨</div>
            <h3 className="text-lg md:text-xl font-black text-amber-300">
              Abdullajon ustoz · Ona tili xonasi
            </h3>
            <p className="text-xs md:text-sm text-sky-100 leading-relaxed">
              «Assalomu alaykum, aziz shogirdim! Ona tilingni ardoqla — so‘zning kuchi qilichdan
              o‘tkirdir. Bilim, odob va matonat bilan barcha sinovlardan yorug‘ yuz bilan o‘tasan!
              (+35 🪙)»
            </p>
            <div className="text-[11px] font-bold text-emerald-300">
              Usmonov's School tekshiruv punkti yakunlandi · {ustozCountdown}s da avtomatik davom etadi
            </div>
            <button
              type="button"
              onClick={() => controlsRef.current?.exitUsmonovSchool()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              Davom etish →
            </button>
          </div>
        </div>
      )}

      {phaseLocal === 'bicycle_reward' && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)' }}
          className="absolute inset-0 z-20 flex items-center justify-center p-5"
        >
          <div
            style={{ backgroundColor: 'rgba(6, 78, 59, 0.96)' }}
            className="border-2 border-amber-400 rounded-3xl p-5 md:p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
          >
            <div className="text-4xl">🏆🚲</div>
            <h3 className="text-xl font-black text-amber-300">
              G‘ALABA! 3D VELOSIPED SIZNIKI!
            </h3>
            <p className="text-xs md:text-sm text-emerald-100 leading-relaxed">
              Barcha 3 Yaypan polvonini somonga qulatdingiz (+150 🪙)! Endi yangi velosipedga minib,
              bog‘dan chiqib <b>o‘ngga</b> buriling, svetofordan <b>chapga</b> qarab{' '}
              <b>Usmonov&apos;s School</b> va <b>Furqat tumani</b> tomon yo‘l oling!
            </p>
            <button
              onClick={() => controlsRef.current?.mountBicycleJourney()}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-lg"
            >
              🚲 Velosipedga minib Furqatga yo‘l olish! →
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
