import * as THREE from 'three';
import { GameTextures } from './textures';
import { makeStage3SignTexture } from './stage3Models';

function enableShadows(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function createIceCreamCone3D(): THREE.Group {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.068, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })
  );
  cone.rotation.x = Math.PI;
  cone.position.y = 0.08;

  const scoopWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
  );
  scoopWhite.position.y = 0.2;

  const scoopPink = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.4 })
  );
  scoopPink.position.set(0.015, 0.28, 0.01);

  g.add(cone, scoopWhite, scoopPink);
  enableShadows(g);
  return g;
}

export function createIceCreamCart3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.45 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.38 });
  const mintMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  // Chilled Cart Chest
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.05, 1.25), creamMat);
  body.position.y = 0.86;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.16, 1.32), mintMat);
  trim.position.y = 1.38;
  group.add(body, trim);

  // Ice Cream Tub Lids on Counter
  for (const lx of [-0.55, 0, 0.55]) {
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), chromeMat);
    lid.position.set(lx, 1.48, -0.1);
    group.add(lid);
  }

  // Cart Wheels
  for (const wx of [-0.82, 0.82]) {
    for (const wz of [-0.66, 0.66]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 14), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.28, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10), chromeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.28, wz);
      group.add(wheel, hub);
    }
  }

  // Canopy Poles & Striped Awning
  for (const [px, pz] of [
    [-0.95, -0.52],
    [0.95, -0.52],
    [-0.95, 0.52],
    [0.95, 0.52],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), chromeMat);
    pole.position.set(px, 2.05, pz);
    group.add(pole);
  }

  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.18, 1.65),
      i % 2 === 0 ? pinkMat : creamMat
    );
    stripe.position.set(-1.0 + i * 0.4, 2.75, 0);
    group.add(stripe);
  }

  // Giant Decorative Ice Cream Cone on Top
  const bigCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.58, 12),
    new THREE.MeshStandardMaterial({ map: textures.wood, color: 0xf59e0b, roughness: 0.7 })
  );
  bigCone.rotation.x = Math.PI;
  bigCone.position.set(0, 3.05, 0);
  const bigScoop1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), creamMat);
  bigScoop1.position.set(0, 3.42, 0);
  const bigScoop2 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), pinkMat);
  bigScoop2.position.set(0.05, 3.68, 0.04);
  group.add(bigCone, bigScoop1, bigScoop2);

  // "MUZQAYMOQCHI" Signboard
  const signTex = makeStage3SignTexture(
    'MUZQAYMOQCHI',
    'Salqin & Mazali · Energiya +100%!',
    '#BE123C',
    '#881337',
    '#FDE047',
    '#FFFFFF',
    anisotropy,
    640,
    180
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.58, 0.1),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  sign.position.set(0, 0.88, 0.65);
  group.add(sign);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createMonumentStatue3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    bumpMap: textures.paxsaBump,
    bumpScale: 0.025,
    roughness: 0.42,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.55,
    metalness: 0.15,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.86,
    roughness: 0.24,
  });

  // 3-Tier Marble Plinth
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 5.6), graniteMat);
  step1.position.y = 0.18;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.4, 4.2), marbleMat);
  step2.position.y = 0.56;
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.5), marbleMat);
  pedestal.position.y = 1.96;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.28, 2.85), graniteMat);
  cornice.position.y = 3.3;
  group.add(step1, step2, pedestal, cornice);

  // Bronze Heroic Statue Figure on Pedestal
  const statBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.26, 16), bronzeMat);
  statBase.position.y = 3.56;
  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.68, 1.85, 14), bronzeMat);
  cloak.position.y = 4.58;
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.36, 0.46), bronzeMat);
  shoulders.position.y = 5.38;
  const statHead = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 14), bronzeMat);
  statHead.position.y = 5.82;
  const turbanOrCrown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 16), bronzeMat);
  turbanOrCrown.rotation.x = Math.PI / 2;
  turbanOrCrown.position.y = 5.98;
  const raisedArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 10), bronzeMat);
  raisedArm.position.set(0.55, 5.8, 0.22);
  raisedArm.rotation.z = -0.55;
  raisedArm.rotation.x = -0.3;
  const torchOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      metalness: 0.5,
      roughness: 0.2,
    })
  );
  torchOrb.position.set(0.86, 6.26, 0.38);
  group.add(statBase, cloak, shoulders, statHead, turbanOrCrown, raisedArm, torchOrb);

  // Monument Plaque
  const signTex = makeStage3SignTexture(
    'YAYPAN HAYKALI',
    'Oqsoqol kutmoqda · Yostiq Jangi maydoni',
    '#1E293B',
    '#0F172A',
    '#FBBF24',
    '#FDE68A',
    anisotropy,
    640,
    200
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.75, 0.1),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  plaque.position.set(0, 1.95, 1.28);
  group.add(plaque);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createParkBench3D(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.72,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.35,
  });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.62), woodMat);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.08), woodMat);
  back.position.set(0, 0.8, -0.26);
  back.rotation.x = -0.15;
  for (const lx of [-0.85, 0.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.56), ironMat);
    leg.position.set(lx, 0.23, 0);
    g.add(leg);
  }
  g.add(seat, back);
  enableShadows(g);
  return g;
}

export interface BicycleRig3D {
  group: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  crankPivot: THREE.Group;
  forkPivot: THREE.Group;
}

export function createBicycle3D(): BicycleRig3D {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.9,
    roughness: 0.16,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.86 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });

  const buildWheel = () => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 10, 24), tireMat);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 24), chromeMat);
    rim.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), chromeMat);
      sp.rotation.x = (i / 6) * Math.PI;
      wg.add(sp);
    }
    return wg;
  };

  // Wheels positioned along +Z forward (since Hero faces +Z locally in models.ts!)
  const rearWheel = buildWheel();
  rearWheel.position.set(0, 0.36, -0.58);
  group.add(rearWheel);

  const forkPivot = new THREE.Group();
  forkPivot.position.set(0, 0.88, 0.44);
  group.add(forkPivot);

  const frontWheel = buildWheel();
  frontWheel.position.set(0, -0.52, 0.16);
  forkPivot.add(frontWheel);

  // Front Fork & Stem & Handlebars
  const forkLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.58, 8), frameMat);
  forkLegL.position.set(-0.06, -0.26, 0.08);
  forkLegL.rotation.x = -0.26;
  const forkLegR = forkLegL.clone();
  forkLegR.position.x = 0.06;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 8), chromeMat);
  stem.position.set(0, 0.12, -0.02);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), chromeMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.24, -0.03);
  const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8), tireMat);
  gripL.rotation.z = Math.PI / 2;
  gripL.position.set(-0.27, 0.24, -0.03);
  const gripR = gripL.clone();
  gripR.position.x = 0.27;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), goldMat);
  bell.position.set(0.16, 0.28, -0.03);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.24), goldMat);
  basket.position.set(0, 0.06, 0.16);
  forkPivot.add(forkLegL, forkLegR, stem, handlebar, gripL, gripR, bell, basket);

  // Main Frame Tubes
  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.6, 8), frameMat);
  seatTube.position.set(0, 0.64, -0.14);
  seatTube.rotation.x = -0.25;
  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.58, 8), frameMat);
  topTube.position.set(0, 0.85, 0.15);
  topTube.rotation.x = Math.PI / 2 - 0.1;
  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), frameMat);
  downTube.position.set(0, 0.58, 0.16);
  downTube.rotation.x = 0.82;
  const headTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 10), frameMat);
  headTube.position.set(0, 0.82, 0.42);
  headTube.rotation.x = -0.26;
  const chainStayL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 8), frameMat);
  chainStayL.rotation.x = Math.PI / 2;
  chainStayL.position.set(-0.055, 0.36, -0.32);
  const chainStayR = chainStayL.clone();
  chainStayR.position.x = 0.055;
  const seatStayL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.64, 8), frameMat);
  seatStayL.position.set(-0.055, 0.62, -0.38);
  seatStayL.rotation.x = 0.68;
  const seatStayR = seatStayL.clone();
  seatStayR.position.x = 0.055;
  group.add(seatTube, topTube, downTube, headTube, chainStayL, chainStayR, seatStayL, seatStayR);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.3), saddleMat);
  saddle.position.set(0, 0.96, -0.22);
  group.add(saddle);

  // Pedal Crank Pivot
  const crankPivot = new THREE.Group();
  crankPivot.position.set(0, 0.36, -0.05);
  const sprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 14), chromeMat);
  sprocket.rotation.z = Math.PI / 2;
  const crankArmL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), chromeMat);
  crankArmL.position.set(-0.09, -0.08, 0);
  const crankArmR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), chromeMat);
  crankArmR.position.set(0.09, 0.08, 0);
  const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.09), tireMat);
  pedalL.position.set(-0.14, -0.16, 0);
  const pedalR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.09), tireMat);
  pedalR.position.set(0.14, 0.16, 0);
  crankPivot.add(sprocket, crankArmL, crankArmR, pedalL, pedalR);
  group.add(crankPivot);

  enableShadows(group);
  return { group, frontWheel, rearWheel, crankPivot, forkPivot };
}

export interface TrafficLightRig3D {
  group: THREE.Group;
  setPhase: (phase: 'red' | 'yellow' | 'green') => void;
  disposables: THREE.Texture[];
}

export function createTrafficLight3D(anisotropy: number): TrafficLightRig3D {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.8,
    roughness: 0.32,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.5,
    roughness: 0.4,
  });

  // Pole & Overhead Cantilever Arm
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 6.2, 12), steelMat);
  pole.position.set(0, 3.1, 0);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 10), steelMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-2.9, 5.85, 0);
  group.add(pole, arm);

  // Signal Box facing -X (so approaching rider going +X sees it clearly!)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.85, 0.62), housingMat);
  box.position.set(-3.6, 5.1, 0);
  group.add(box);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });

  const bulbGeo = new THREE.SphereGeometry(0.18, 14, 12);
  const redBulb = new THREE.Mesh(bulbGeo, redMat);
  redBulb.position.set(-3.88, 5.6, 0);
  const yellowBulb = new THREE.Mesh(bulbGeo, yellowMat);
  yellowBulb.position.set(-3.88, 5.1, 0);
  const greenBulb = new THREE.Mesh(bulbGeo, greenMat);
  greenBulb.position.set(-3.88, 4.6, 0);
  group.add(redBulb, yellowBulb, greenBulb);

  // Directional Sign next to Svetofor ("← FURQAT · NAVBAHOR")
  const signTex = makeStage3SignTexture(
    '← FURQAT · NAVBAHOR',
    'Svetoforda CHAPGA buriling!',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    640,
    180
  );
  const dirSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.95, 3.0),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  dirSign.position.set(0, 4.35, 0);
  group.add(dirSign);

  const setPhase = (phase: 'red' | 'yellow' | 'green') => {
    redMat.emissiveIntensity = phase === 'red' ? 2.6 : 0.12;
    yellowMat.emissiveIntensity = phase === 'yellow' ? 2.6 : 0.12;
    greenMat.emissiveIntensity = phase === 'green' ? 2.6 : 0.12;
  };

  enableShadows(group);
  return { group, setPhase, disposables: [signTex] };
}

export function createDistrictBorderArch3D(
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.35,
    metalness: 0.25,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Grand Pillars (14m road span)
  for (const px of [-6.8, 6.8]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 2.1), creamMat);
    plinth.position.set(px, 0.3, 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.4, 1.5), tealMat);
    pillar.position.set(px, 3.5, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), tealMat);
    dome.position.set(px, 6.95, 0);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 10), goldMat);
    spire.position.set(px, 8.2, 0);
    group.add(plinth, pillar, dome, spire);
  }

  // Overhead Portal Beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.35, 1.25), tealMat);
  beam.position.set(0, 6.2, 0);
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.24, 1.4), goldMat);
  trimTop.position.set(0, 7.42, 0);
  group.add(beam, trimTop);

  // NEAR SIDE (+Z face): "O'ZBEKISTON TUMANI TUGASHI"
  const nearTex = makeStage3SignTexture(
    'O‘ZBEKISTON TUMANI TUGASHI',
    'Yaxshi yo‘l! Oldinda Furqat tumani →',
    '#1E293B',
    '#0F172A',
    '#FBBF24',
    '#FDE68A',
    anisotropy,
    1024,
    240
  );
  const nearPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.95),
    new THREE.MeshStandardMaterial({ map: nearTex, roughness: 0.3 })
  );
  nearPlane.position.set(0, 6.2, 0.65);
  group.add(nearPlane);

  // FAR SIDE (-Z face): "FURQAT TUMANIGA XUSH KELIBSIZ!"
  const farTex = makeStage3SignTexture(
    'FURQAT TUMANIGA XUSH KELIBSIZ!',
    'Navbahor mahallasi · Arqon tortish maydoni',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const farPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.95),
    new THREE.MeshStandardMaterial({ map: farTex, roughness: 0.3 })
  );
  farPlane.rotation.y = Math.PI;
  farPlane.position.set(0, 6.2, -0.65);
  group.add(farPlane);

  enableShadows(group);
  return { group, disposables: [nearTex, farTex] };
}

export function createVillageHouse3D(
  textures: GameTextures,
  wallHex = 0xfef3c7,
  roofHex = 0x15803d
): THREE.Group {
  const g = new THREE.Group();
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.025,
    color: 0x94a3b8,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.032,
    color: wallHex,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.48, metalness: 0.12 });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.72,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.modernGlass,
    metalness: 0.45,
    roughness: 0.16,
  });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.34, 5.5), plinthMat);
  foundation.position.y = 0.17;
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.15, 5.2), wallMat);
  body.position.y = 1.82;
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.18, 5.65), frameMat);
  eaves.position.y = 3.44;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.95, 1.9, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.4;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.14), woodMat);
  door.position.set(-1.3, 1.24, 2.64);
  for (const wx of [0.8, 2.2]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.12, 0.1), frameMat);
    winFrame.position.set(wx, 1.95, 2.61);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.96, 0.14), glassMat);
    win.position.set(wx, 1.95, 2.64);
    g.add(winFrame, win);
  }
  // Ayvon pillars & stone terrace
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.28, 1.4), plinthMat);
  porchFloor.position.set(0, 0.14, 3.25);
  for (const px of [-2.8, 0.2, 2.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.9, 10), woodMat);
    post.position.set(px, 1.68, 3.65);
    g.add(post);
  }
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 1.4), roofMat);
  porchRoof.position.set(0, 3.15, 3.25);
  g.add(foundation, body, eaves, roof, door, porchFloor, porchRoof);
  enableShadows(g);
  return g;
}

export function createNavbahorCrossroadsSign3D(
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.4,
    metalness: 0.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });

  for (const px of [-2.6, 2.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 4.4, 10), postMat);
    p.position.set(px, 2.2, 0);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), goldMat);
    cap.position.set(px, 4.5, 0);
    group.add(p, cap);
  }

  const signTex = makeStage3SignTexture(
    'NAVBAHOR MAHALLASI',
    'Furqat tumani · Keyingi bosqich: Arqon tortish!',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    960,
    240
  );
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 1.65, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  board.position.set(0, 3.6, 0);
  group.add(board);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export interface UsmonovSharedMaterials {
  facadeWallMat: THREE.MeshStandardMaterial;
  baseBrickMat: THREE.MeshStandardMaterial;
  accentTrimMat: THREE.MeshStandardMaterial;
  roofMat: THREE.MeshStandardMaterial;
  frameMetalMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  tileMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  interiorFloorMat: THREE.MeshStandardMaterial;
  interiorWallMat: THREE.MeshStandardMaterial;
  deskWoodMat: THREE.MeshStandardMaterial;
  darkMat: THREE.MeshStandardMaterial;
}

export function createUsmonovSharedMaterials(textures: GameTextures): UsmonovSharedMaterials {
  return {
    facadeWallMat: new THREE.MeshStandardMaterial({
      map: textures.modernFacade,
      bumpMap: textures.concreteBump,
      bumpScale: 0.018,
      color: 0xf8fafc,
      roughness: 0.65,
    }),
    baseBrickMat: new THREE.MeshStandardMaterial({
      map: textures.brickWall,
      bumpMap: textures.brickBump,
      bumpScale: 0.035,
      color: 0xe2e8f0,
      roughness: 0.78,
    }),
    accentTrimMat: new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      roughness: 0.48,
      metalness: 0.15,
    }),
    roofMat: new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.48,
      metalness: 0.14,
    }),
    frameMetalMat: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.55,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      map: textures.modernGlass,
      metalness: 0.48,
      roughness: 0.14,
    }),
    tileMat: new THREE.MeshStandardMaterial({
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.025,
      color: 0xe2e8f0,
      roughness: 0.82,
    }),
    woodMat: new THREE.MeshStandardMaterial({
      map: textures.wood,
      bumpMap: textures.woodBump,
      bumpScale: 0.035,
      roughness: 0.65,
    }),
    interiorFloorMat: new THREE.MeshStandardMaterial({
      map: textures.wood,
      color: 0xe6c79c,
      roughness: 0.62,
    }),
    interiorWallMat: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      roughness: 0.8,
    }),
    deskWoodMat: new THREE.MeshStandardMaterial({
      map: textures.wood,
      color: 0xb45309,
      roughness: 0.65,
    }),
    darkMat: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
    }),
  };
}

export interface UsmonovSchoolRig3D {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  disposables: THREE.Texture[];
}

export function createUsmonovSchool3D(
  textures: GameTextures,
  anisotropy: number,
  sharedMats?: UsmonovSharedMaterials
): UsmonovSchoolRig3D {
  const group = new THREE.Group();
  const mats = sharedMats ?? createUsmonovSharedMaterials(textures);
  const {
    facadeWallMat: wallMat,
    baseBrickMat,
    accentTrimMat: accentMat,
    roofMat,
    frameMetalMat: frameMat,
    glassMat,
    tileMat,
    woodMat,
  } = mats;

  // Neat Tiled School Courtyard
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.14, 10.2), tileMat);
  courtyard.position.set(0, 0.07, 6.2);
  group.add(courtyard);

  // Ornamental Courtyard Fence Pillars & Wrought Bars (shared geometries)
  const fencePostGeo = new THREE.BoxGeometry(0.46, 1.4, 0.46);
  const fenceCapGeo = new THREE.BoxGeometry(0.56, 0.14, 0.56);
  for (const fx of [-7.4, -4.4, 4.4, 7.4]) {
    const post = new THREE.Mesh(fencePostGeo, baseBrickMat);
    post.position.set(fx, 0.72, 10.9);
    const postCap = new THREE.Mesh(fenceCapGeo, accentMat);
    postCap.position.set(fx, 1.46, 10.9);
    group.add(post, postCap);
  }
  const railGeo = new THREE.BoxGeometry(3.0, 0.9, 0.14);
  for (const fx of [-5.9, 5.9]) {
    const rail = new THREE.Mesh(railGeo, frameMat);
    rail.position.set(fx, 0.55, 10.9);
    group.add(rail);
  }

  // Modern 2-Story School Main Building (width 15.2, height 7.4, depth 7.6)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.55, 8.0), baseBrickMat);
  plinth.position.set(0, 0.275, 0);
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(15.2, 7.4, 7.6), wallMat);
  mainBody.position.set(0, 3.7, 0);
  const floorBand = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.42, 7.9), accentMat);
  floorBand.position.set(0, 3.75, 0);
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.25, 8.3), frameMat);
  cornice.position.set(0, 7.4, 0);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(15.7, 0.55, 8.1), roofMat);
  roofCap.position.set(0, 7.72, 0);
  group.add(plinth, mainBody, floorBand, cornice, roofCap);

  // Entrance Portico & Double Doors
  const portico = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 2.3), accentMat);
  portico.position.set(0, 3.3, 4.65);
  const colGeo = new THREE.CylinderGeometry(0.18, 0.22, 3.3, 12);
  for (const px of [-1.85, 1.85]) {
    const col = new THREE.Mesh(colGeo, wallMat);
    col.position.set(px, 1.65, 5.45);
    group.add(col);
  }
  const stepA = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 1.6), tileMat);
  stepA.position.set(0, 0.16, 4.3);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.16), woodMat);
  door.position.set(0, 1.45, 3.84);
  group.add(portico, stepA, door);

  // Two Floors of Framed Modern Mullion Windows (shared geometries)
  const winFrameGeo = new THREE.BoxGeometry(1.72, 1.82, 0.12);
  const winGlassGeo = new THREE.BoxGeometry(1.55, 1.65, 0.16);
  for (const wy of [2.1, 5.45]) {
    for (const wx of [-5.8, -3.5, 3.5, 5.8]) {
      const frame = new THREE.Mesh(winFrameGeo, frameMat);
      frame.position.set(wx, wy, 3.8);
      const win = new THREE.Mesh(winGlassGeo, glassMat);
      win.position.set(wx, wy, 3.84);
      group.add(frame, win);
    }
  }
  // Center 2nd Floor Panoramic Window
  const centerFrameGeo = new THREE.BoxGeometry(1.56, 1.82, 0.12);
  const centerGlassGeo = new THREE.BoxGeometry(1.4, 1.65, 0.16);
  for (const wx of [-1.0, 1.0]) {
    const frame = new THREE.Mesh(centerFrameGeo, frameMat);
    frame.position.set(wx, 5.45, 3.8);
    const win = new THREE.Mesh(centerGlassGeo, glassMat);
    win.position.set(wx, 5.45, 3.84);
    group.add(frame, win);
  }

  // Flagpole in Courtyard
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 })
  );
  pole.position.set(-4.8, 3.1, 7.6);
  const flagMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.95, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
  );
  flagMesh.position.set(-3.92, 5.6, 7.6);
  group.add(pole, flagMesh);

  // Rooftop Signboard ("USMONOV'S SCHOOL")
  const signTex = makeStage3SignTexture(
    "USMONOV'S SCHOOL",
    'Zamonaviy 2 qavatli maktab · Ona tili xonasiga kiring!',
    '#0369A1',
    '#0C4A6E',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 1.85, 0.26),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  signBoard.position.set(0, 8.75, 3.9);
  group.add(signBoard);

  enableShadows(group);
  return { group, flagMesh, disposables: [signTex] };
}

export interface ClassroomInteriorRig3D {
  group: THREE.Group;
  teacherArmPivot: THREE.Group;
  disposables: THREE.Texture[];
}

export function createClassroomInterior3D(
  textures: GameTextures,
  anisotropy: number,
  sharedMats?: UsmonovSharedMaterials
): ClassroomInteriorRig3D {
  const group = new THREE.Group();
  const mats = sharedMats ?? createUsmonovSharedMaterials(textures);
  const {
    interiorFloorMat: floorMat,
    interiorWallMat: wallMat,
    accentTrimMat: trimMat,
    deskWoodMat,
    frameMetalMat: metalLegMat,
    darkMat,
  } = mats;

  // Interior Floor (16m x 14m)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.2, 14.4), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Back Wall (z = -7), Left Wall (x = -8), Right Wall (x = +8)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16.4, 4.6, 0.35), wallMat);
  backWall.position.set(0, 2.3, -7.1);
  backWall.receiveShadow = true;
  const sideWallGeo = new THREE.BoxGeometry(0.35, 4.6, 14.4);
  const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
  leftWall.position.set(-8.1, 2.3, 0);
  leftWall.receiveShadow = true;
  const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
  rightWall.position.set(8.1, 2.3, 0);
  rightWall.receiveShadow = true;
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.1, 0.38), trimMat);
  wainscot.position.set(0, 0.55, -7.08);
  wainscot.receiveShadow = true;
  group.add(backWall, leftWall, rightWall, wainscot);

  // Classroom Entrance Arch / Hallway Partition ("ONA TILI XONASI")
  const bannerTex = makeStage3SignTexture(
    'ONA TILI XONASI',
    'Abdullajon ustoz bilan suhbatlashing!',
    '#0F766E',
    '#064E3B',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    920,
    220
  );
  const doorPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.1, 0.16),
    new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32 })
  );
  doorPlaque.position.set(-4.2, 3.25, 1.8);
  group.add(doorPlaque);

  // Big Green Chalkboard on Front Wall (z = -6.85)
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.35, 0.16), deskWoodMat);
  boardFrame.position.set(0.6, 2.45, -6.88);
  const boardTex = makeStage3SignTexture(
    'ONA TILI — MILLAT RUHI',
    'Alisher Navoiy · Bilim va odob — eng katta xazina!',
    '#14532D',
    '#064E3B',
    '#FDE68A',
    '#FFFFFF',
    anisotropy,
    1024,
    320
  );
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 2.0),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 })
  );
  boardFace.position.set(0.6, 2.45, -6.78);
  group.add(boardFrame, boardFace);

  // Student Desks & Chairs via InstancedMesh (4 draw calls instead of 30 meshes!)
  const deskCoords: [number, number][] = [];
  for (const dx of [-2.4, 0.8, 4.0]) {
    for (const dz of [-2.4, 0.4]) {
      deskCoords.push([dx, dz]);
    }
  }
  const deskCount = deskCoords.length;
  const deskTopInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.65, 0.08, 0.8),
    deskWoodMat,
    deskCount
  );
  const deskLegInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.76, 0.65),
    metalLegMat,
    deskCount * 2
  );
  const chairSeatInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.6, 0.07, 0.55),
    deskWoodMat,
    deskCount
  );
  const chairBackInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.6, 0.48, 0.07),
    deskWoodMat,
    deskCount
  );
  deskTopInst.castShadow = true;
  deskTopInst.receiveShadow = true;
  chairSeatInst.castShadow = true;
  chairSeatInst.receiveShadow = true;

  const dummyM = new THREE.Matrix4();
  deskCoords.forEach(([dx, dz], idx) => {
    dummyM.makeTranslation(dx, 0.78, dz);
    deskTopInst.setMatrixAt(idx, dummyM);
    dummyM.makeTranslation(dx - 0.72, 0.38, dz);
    deskLegInst.setMatrixAt(idx * 2, dummyM);
    dummyM.makeTranslation(dx + 0.72, 0.38, dz);
    deskLegInst.setMatrixAt(idx * 2 + 1, dummyM);
    dummyM.makeTranslation(dx, 0.46, dz + 0.62);
    chairSeatInst.setMatrixAt(idx, dummyM);
    dummyM.makeTranslation(dx, 0.74, dz + 0.87);
    chairBackInst.setMatrixAt(idx, dummyM);
  });
  deskTopInst.instanceMatrix.needsUpdate = true;
  deskLegInst.instanceMatrix.needsUpdate = true;
  chairSeatInst.instanceMatrix.needsUpdate = true;
  chairBackInst.instanceMatrix.needsUpdate = true;
  deskTopInst.computeBoundingSphere();
  deskLegInst.computeBoundingSphere();
  chairSeatInst.computeBoundingSphere();
  chairBackInst.computeBoundingSphere();
  group.add(deskTopInst, deskLegInst, chairSeatInst, chairBackInst);

  // Teacher Desk & "Abdullajon ustoz" NPC standing at (x = 0.4, z = -5.2)
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.82, 0.95), deskWoodMat);
  tDesk.position.set(2.4, 0.41, -4.9);
  tDesk.castShadow = true;
  tDesk.receiveShadow = true;
  group.add(tDesk);

  const teacher = new THREE.Group();
  teacher.position.set(0.4, 0, -5.2);
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5c8a8, roughness: 0.65 });

  const legGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.88, 8);
  for (const lx of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(legGeo, suitMat);
    leg.position.set(lx, 0.44, 0);
    teacher.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.3), suitMat);
  torso.position.y = 1.2;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.31), shirtMat);
  collar.position.y = 1.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 1.75;
  const doppi = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.12, 12), darkMat);
  doppi.position.y = 1.94;
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.06), darkMat);
  glasses.position.set(0, 1.76, 0.19);
  teacher.add(torso, collar, head, doppi, glasses);

  const armGeo = new THREE.CylinderGeometry(0.065, 0.06, 0.54, 8);
  const lArm = new THREE.Mesh(armGeo, suitMat);
  lArm.position.set(-0.34, 1.2, 0);
  teacher.add(lArm);

  const teacherArmPivot = new THREE.Group();
  teacherArmPivot.position.set(0.34, 1.44, 0);
  const rArm = new THREE.Mesh(armGeo, suitMat);
  rArm.position.set(0, -0.24, 0);
  teacherArmPivot.add(rArm);
  teacher.add(teacherArmPivot);
  enableShadows(teacher);
  group.add(teacher);

  return { group, teacherArmPivot, disposables: [bannerTex, boardTex] };
}

