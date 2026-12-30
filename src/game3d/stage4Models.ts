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

export interface TugArenaRig3D {
  group: THREE.Group;
  ropeGroup: THREE.Group;
  redRibbon: THREE.Mesh;
  disposables: THREE.Texture[];
}

export function createTugOfWarArena3D(
  textures: GameTextures,
  anisotropy: number
): TugArenaRig3D {
  const group = new THREE.Group();
  const dirtMat = new THREE.MeshStandardMaterial({
    map: textures.road,
    bumpMap: textures.roadBump,
    bumpScale: 0.045,
    roughness: 0.9,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.78,
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    map: textures.hay,
    bumpMap: textures.hayBump,
    bumpScale: 0.06,
    color: 0xe7c88a,
    roughness: 0.9,
  });

  // Compact earthen arena pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(19, 0.14, 9.5), dirtMat);
  pad.position.y = 0.07;
  group.add(pad);

  // Center chalk line (x = 0) & Team Win Lines (x = -2.8 Left/Player, x = +2.8 Right/Furqat)
  const centerLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 6.2),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  centerLine.rotation.x = -Math.PI / 2;
  centerLine.position.set(0, 0.15, 0);

  const playerWinLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 6.2),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  playerWinLine.rotation.x = -Math.PI / 2;
  playerWinLine.position.set(-2.8, 0.15, 0);

  const oppWinLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 6.2),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  oppWinLine.rotation.x = -Math.PI / 2;
  oppWinLine.position.set(2.8, 0.15, 0);
  group.add(centerLine, playerWinLine, oppWinLine);

  // Movable Braided Rope + Red Center Ribbon
  const ropeGroup = new THREE.Group();
  ropeGroup.position.set(0, 0.92, 0);
  const ropeShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 12.6, 12), ropeMat);
  ropeShaft.rotation.z = Math.PI / 2;
  ropeGroup.add(ropeShaft);

  // Braided knot collars along the rope
  for (let x = -5.6; x <= 5.6; x += 1.4) {
    if (Math.abs(x) < 0.2) continue;
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 12), ropeMat);
    knot.rotation.y = Math.PI / 2;
    knot.position.x = x;
    ropeGroup.add(knot);
  }

  // Glowing Red Winning Ribbon in middle of rope
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  const redRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.18), ribbonMat);
  redRibbon.position.y = -0.18;
  ropeGroup.add(redRibbon);
  group.add(ropeGroup);

  // Arena Overhead Banner ("NAVBAHOR MAHALLASI · ARQON TORTISH")
  const signTex = makeStage3SignTexture(
    'NAVBAHOR MAHALLASI · ARQON TORTISH',
    'Yashil zonada KUCHLI SILTANISH bosing — qizil lentani chiziqdan o‘tkazing!',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    210
  );
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.45, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  banner.position.set(0, 4.3, -4.6);
  for (const px of [-4.1, 4.1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 4.6, 10), woodMat);
    post.position.set(px, 2.3, -4.6);
    group.add(post);
  }
  group.add(banner);

  enableShadows(group);
  return { group, ropeGroup, redRibbon, disposables: [signTex] };
}

export function createGoldenKey3D(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    metalness: 0.92,
    roughness: 0.16,
  });

  // Ornate Bow Ring
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 10, 22), goldMat);
  bow.position.y = 0.52;
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.3,
    })
  );
  gem.position.y = 0.52;

  // Key Shaft & Teeth
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 10), goldMat);
  shaft.position.y = -0.15;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), goldMat);
  tooth1.position.set(0.14, -0.45, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), goldMat);
  tooth2.position.set(0.11, -0.58, 0);

  g.add(bow, gem, shaft, tooth1, tooth2);
  enableShadows(g);
  return g;
}

export interface VillageDogRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  tailPivot: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
}

export function createVillageDog3D(furHex = 0x92400e): VillageDogRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.42;
  root.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });

  // Torso (faces +Z locally)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.72), furMat);
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.07, 10), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.06, 0.32);
  bodyPivot.add(collar);

  // Head & Snout
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.26), furMat);
  head.position.set(0, 0.18, 0.42);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.18), furMat);
  snout.position.set(0, 0.13, 0.58);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
  nose.position.set(0, 0.16, 0.67);
  bodyPivot.add(head, snout, nose);

  for (const ex of [-0.08, 0.08]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), darkMat);
    ear.position.set(ex, 0.33, 0.4);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), darkMat);
    eye.position.set(ex, 0.22, 0.54);
    bodyPivot.add(ear, eye);
  }

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.1, -0.34);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.32, 8), furMat);
  tailMesh.rotation.x = -0.7;
  tailMesh.position.set(0, 0.12, -0.1);
  tailPivot.add(tailMesh);
  bodyPivot.add(tailPivot);

  const buildPaw = (lx: number, lz: number) => {
    const p = new THREE.Group();
    p.position.set(lx, -0.1, lz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.32, 8), furMat);
    leg.position.y = -0.16;
    p.add(leg);
    bodyPivot.add(p);
    return p;
  };
  const legFL = buildPaw(-0.11, 0.24);
  const legFR = buildPaw(0.11, 0.24);
  const legBL = buildPaw(-0.11, -0.24);
  const legBR = buildPaw(0.11, -0.24);

  enableShadows(root);
  return { root, bodyPivot, tailPivot, legFL, legFR, legBL, legBR };
}

export function createBeshariqArch3D(
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.32,
    metalness: 0.28,
  });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.2,
  });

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

  const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.35, 1.25), tealMat);
  beam.position.set(0, 6.2, 0);
  const trimTop = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.24, 1.4), goldMat);
  trimTop.position.set(0, 7.42, 0);
  group.add(beam, trimTop);

  const archTex = makeStage3SignTexture(
    'BESHARIQ TUMANIGA XUSH KELIBSIZ!',
    'Oltin Kalit bilan Beshariq Xazina Sandig‘ini oching!',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const frontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 1.95),
    new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.3 })
  );
  frontPlane.position.set(0, 6.2, 0.65);
  const backPlane = frontPlane.clone();
  backPlane.rotation.y = Math.PI;
  backPlane.position.z = -0.65;
  group.add(frontPlane, backPlane);

  enableShadows(group);
  return { group, disposables: [archTex] };
}

export function createMahallaEntranceSign3D(
  title: string,
  subtitle: string,
  accentHex: number,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const pillarMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.38,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.65 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 });

  // Stone Plinth Base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.48, 1.4), stoneMat);
  plinth.position.y = 0.24;
  group.add(plinth);

  // Twin Ornamental Pillars + Golden Finials + Flower Planters
  for (const px of [-2.35, 2.35]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 12), pillarMat);
    col.position.set(px, 2.5, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 16), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(px, 4.45, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), goldMat);
    dome.position.set(px, 4.72, 0);

    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.7), stoneMat);
    pot.position.set(px, 0.68, 0.65);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), leafMat);
    bush.position.set(px, 1.0, 0.65);
    const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), flowerMat);
    blossom.position.set(px, 1.24, 0.7);
    group.add(col, ring, dome, pot, bush, blossom);
  }

  // Ornamental Crest Arch
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.2, 0.38), goldMat);
  topTrim.position.set(0, 4.45, 0);
  group.add(topTrim);

  // Readable Signboard (Double-sided)
  const signTex = makeStage3SignTexture(
    title,
    subtitle,
    '#064E3B',
    '#065F46',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    960,
    250
  );
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(4.9, 1.55, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  board.position.set(0, 3.55, 0);
  group.add(board);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createAdnZukkoSchool3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; flagMesh: THREE.Mesh; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.03,
    color: 0xcbd5e1,
    roughness: 0.78,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.modernFacade,
    bumpMap: textures.concreteBump,
    bumpScale: 0.018,
    color: 0xf8fafc,
    roughness: 0.62,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.36,
    metalness: 0.22,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.4,
    metalness: 0.18,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: textures.modernGlass,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.025,
    color: 0xe2e8f0,
    roughness: 0.82,
  });

  // Wide Front Sidewalk & Paved Plaza (faces +Z in local space)
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.14, 4.6), sidewalkMat);
  sidewalk.position.set(0, 0.07, 6.4);
  group.add(sidewalk);

  // Main 2-Story Modern Building + Stone Foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.55, 8.2), plinthMat);
  base.position.y = 0.275;
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(17.2, 6.2, 7.6), wallMat);
  mainBody.position.y = 3.6;
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.44, 8.1), accentMat);
  roofCap.position.y = 6.9;
  group.add(base, mainBody, roofCap);

  // Vertical Architectural Fins & Framed Glass Curtain Bands
  for (const fx of [-7.6, -4.6, 4.6, 7.6]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.6, 0.55), tealMat);
    fin.position.set(fx, 3.65, 3.88);
    group.add(fin);
  }
  for (const wx of [-6.1, -3.2, 3.2, 6.1]) {
    for (const wy of [2.1, 4.8]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 0.12), frameMat);
      frame.position.set(wx, wy, 3.8);
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.45, 0.16), glassMat);
      win.position.set(wx, wy, 3.84);
      group.add(frame, win);
    }
  }

  // Central Modern Portico Entrance
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, 2.3), accentMat);
  porticoRoof.position.set(0, 3.55, 4.7);
  for (const px of [-2.1, 2.1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.25, 12), tealMat);
    col.position.set(px, 1.85, 5.55);
    group.add(col);
  }
  const glassDoors = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.16), glassMat);
  glassDoors.position.set(0, 1.9, 3.86);
  const steps = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 1.4), sidewalkMat);
  steps.position.set(0, 0.22, 4.5);
  group.add(porticoRoof, glassDoors, steps);

  // Prominent Rooftop "ADN ZUKKO MAKTABI" Billboard Sign
  const signTex = makeStage3SignTexture(
    'ADN ZUKKO MAKTABI',
    'Zamonaviy Bilim va Iste’dod Maskani · Bonus Tangalar!',
    '#1E3A8A',
    '#0F766E',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 2.05, 0.28),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.28 })
  );
  signBoard.position.set(0, 8.2, 3.7);
  group.add(signBoard);

  // Flagpole & Uzbek Tricolor Flag
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.1, 7.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  pole.position.set(-7.6, 3.6, 5.8);
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 256;
  flagCanvas.height = 144;
  const fctx = flagCanvas.getContext('2d')!;
  fctx.fillStyle = '#0284C7';
  fctx.fillRect(0, 0, 256, 46);
  fctx.fillStyle = '#DC2626';
  fctx.fillRect(0, 46, 256, 6);
  fctx.fillStyle = '#FFFFFF';
  fctx.fillRect(0, 52, 256, 40);
  fctx.fillStyle = '#DC2626';
  fctx.fillRect(0, 92, 256, 6);
  fctx.fillStyle = '#16A34A';
  fctx.fillRect(0, 98, 256, 46);
  const flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;
  flagTex.anisotropy = anisotropy;
  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.05, 8, 4),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.6 })
  );
  flagMesh.position.set(-6.72, 6.55, 5.8);
  group.add(pole, flagMesh);

  enableShadows(group);
  return { group, flagMesh, disposables: [signTex, flagTex] };
}

export function createDoktorxonaClinic3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; spinCross: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    map: textures.modernFacade,
    bumpMap: textures.concreteBump,
    bumpScale: 0.015,
    color: 0xffffff,
    roughness: 0.38,
  });
  const skyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.32,
    metalness: 0.18,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const healMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.45 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: textures.modernGlass,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 0.85,
  });
  const padMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.025,
    color: 0xe2e8f0,
    roughness: 0.82,
  });

  // Clean Paved Forecourt
  const pad = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.14, 4.4), padMat);
  pad.position.set(0, 0.07, 5.2);
  group.add(pad);

  // Main Crisp White Clinic Building
  const base = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.44, 6.8), skyTrimMat);
  base.position.y = 0.22;
  const body = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.4, 6.4), whiteMat);
  body.position.y = 2.6;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.38, 6.9), skyTrimMat);
  roof.position.y = 4.98;
  group.add(base, body, roof);

  // Framed Glass Windows & Sliding Doors
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.65, 0.12), frameMat);
  doorFrame.position.set(0, 1.65, 3.2);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.18), glassMat);
  door.position.set(0, 1.65, 3.24);
  for (const wx of [-3.8, 3.8]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.72, 0.12), frameMat);
    winFrame.position.set(wx, 2.45, 3.2);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.55, 0.16), glassMat);
    win.position.set(wx, 2.45, 3.24);
    group.add(winFrame, win);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.24, 2.1), whiteMat);
  canopy.position.set(0, 3.2, 4.15);
  group.add(doorFrame, door, canopy);

  // Facade 3D Medical Cross Emblem (+)
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.45, 0.2), redCrossMat);
  crossV.position.set(0, 4.15, 3.35);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.46, 0.2), redCrossMat);
  crossH.position.set(0, 4.15, 3.35);
  group.add(crossV, crossH);

  // Rooftop "DOKTORXONA" Signboard
  const signTex = makeStage3SignTexture(
    'DOKTORXONA',
    'Tez Tibbiy Yordam · Sog‘liqni 100% Tiklash!',
    '#FFFFFF',
    '#E0F2FE',
    '#DC2626',
    '#0F172A',
    anisotropy,
    920,
    220
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.55, 0.24),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.26 })
  );
  sign.position.set(0, 6.0, 3.1);
  group.add(sign);

  // Roadside Spinning 3D Healing Beacon Cross (placed near road edge in local +Z)
  const spinCross = new THREE.Group();
  spinCross.position.set(0, 1.85, 6.4);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 10, 22), healMat);
  const bV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.16), redCrossMat);
  const bH = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.16), redCrossMat);
  spinCross.add(ring, bV, bH);
  group.add(spinCross);

  enableShadows(group);
  return { group, spinCross, disposables: [signTex] };
}

export function createBuvimHouse3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const paxsaMat = new THREE.MeshStandardMaterial({
    map: textures.paxsa,
    bumpMap: textures.paxsaBump,
    bumpScale: 0.045,
    color: 0xfde68a,
    roughness: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.72,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.64 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.22,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Main Traditional House with Ayvon Veranda set inside Courtyard
  const brickBase = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.38, 5.8),
    new THREE.MeshStandardMaterial({
      map: textures.brickWall,
      bumpMap: textures.brickBump,
      bumpScale: 0.035,
      color: 0xd6cfc4,
      roughness: 0.86,
    })
  );
  brickBase.position.set(0, 0.19, -2.2);
  const houseBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.4, 5.4), paxsaMat);
  houseBody.position.set(0, 1.9, -2.2);
  const houseRoof = new THREE.Mesh(new THREE.ConeGeometry(6.35, 2.0, 4), roofMat);
  houseRoof.rotation.y = Math.PI / 4;
  houseRoof.position.set(0, 4.6, -2.2);
  const winGlassMat = new THREE.MeshStandardMaterial({ map: textures.modernGlass, metalness: 0.45, roughness: 0.18 });
  for (const hwx of [-2.4, 2.4]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 0.14), winGlassMat);
    win.position.set(hwx, 2.0, 0.54);
    group.add(win);
  }
  const ayvonFloor = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.35, 2.4), woodMat);
  ayvonFloor.position.set(0, 0.18, 1.5);
  const ayvonRoof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.18, 2.5), woodMat);
  ayvonRoof.position.set(0, 3.25, 1.5);
  for (const cx of [-3.6, -1.2, 1.2, 3.6]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.95, 10), woodMat);
    col.position.set(cx, 1.72, 2.4);
    group.add(col);
  }
  group.add(brickBase, houseBody, houseRoof, ayvonFloor, ayvonRoof);

  // Courtyard Paxsa Perimeter Walls flanking Wooden Darvoza Gate (at local z = +4.8)
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 0.55), paxsaMat);
    wall.position.set(side * 4.3, 1.25, 4.8);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.2, 0.72), woodMat);
    cap.position.set(side * 4.3, 2.6, 4.8);
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.75), paxsaMat);
    gatePillar.position.set(side * 2.05, 1.8, 4.8);

    // Open Carved Wooden Gate Wings swung open toward road
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.85, 0.14), woodMat);
    wing.position.set(side * 1.95, 1.45, 5.6);
    wing.rotation.y = side * 1.3;
    const knocker = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), brassMat);
    knocker.position.set(side * 1.95, 1.45, 5.9);

    // Warm Golden Lantern on Gate Pillar
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
    lantern.position.set(side * 2.05, 3.78, 4.8);
    group.add(wall, cap, gatePillar, wing, knocker, lantern);
  }

  // Gate Portal Beam + "BUVIMNING UYI" Warm Plaque
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.9, 0.65), woodMat);
  gateBeam.position.set(0, 3.85, 4.8);
  group.add(gateBeam);

  const signTex = makeStage3SignTexture(
    'BUVIMNING UYI',
    'Issiq Patir va Buvijon Duosi · Tezlik +100%!',
    '#78350F',
    '#92400E',
    '#FDE68A',
    '#FFFFFF',
    anisotropy,
    880,
    220
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34 })
  );
  plaque.position.set(0, 3.9, 5.2);
  group.add(plaque);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export interface BuvijonRig3D {
  root: THREE.Group;
  armPivot: THREE.Group;
  patirBread: THREE.Group;
}

export function createGrandmaBuvijon3D(textures: GameTextures): BuvijonRig3D {
  const root = new THREE.Group();
  const dressMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.65 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5c8a8, roughness: 0.65 });
  const crustMat = new THREE.MeshStandardMaterial({
    map: textures.hay,
    color: 0xf59e0b,
    roughness: 0.58,
  });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });

  // Dress Skirt & Nimcha Vest Torso
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.95, 14), dressMat);
  skirt.position.y = 0.48;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.28), vestMat);
  torso.position.y = 1.15;
  root.add(skirt, torso);

  // Head & Traditional White Ro'mol Headscarf
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 1.62;
  const scarf = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
    scarfMat
  );
  scarf.position.set(0, 1.66, -0.02);
  scarf.rotation.x = -0.25;
  const scarfDrape = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 10), scarfMat);
  scarfDrape.position.set(0, 1.44, -0.1);
  root.add(head, scarf, scarfDrape);

  // Eyes & Warm Smile
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  for (const ex of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    eye.position.set(ex, 1.64, 0.19);
    root.add(eye);
  }

  // Outstretched Arm holding Warm Golden "Issiq Patir" Flatbread!
  const armPivot = new THREE.Group();
  armPivot.position.set(0.26, 1.28, 0.06);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.44, 10), vestMat);
  sleeve.rotation.x = Math.PI / 2 - 0.25;
  sleeve.position.set(0, -0.05, 0.22);
  armPivot.add(sleeve);

  const patirBread = new THREE.Group();
  patirBread.position.set(0, 0.02, 0.46);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 10, 20), crustMat);
  rim.rotation.x = Math.PI / 2;
  const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), centerMat);
  patirBread.add(rim, centerDisc);
  armPivot.add(patirBread);
  root.add(armPivot);

  enableShadows(root);
  return { root, armPivot, patirBread };
}

export interface PoliceCarRig3D {
  group: THREE.Group;
  redBeacon: THREE.Mesh;
  blueBeacon: THREE.Mesh;
  wheels: THREE.Mesh[];
}

export function createPoliceCar3D(): PoliceCarRig3D {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.2 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.4), bodyMat);
  chassis.position.y = 0.56;
  const blueBand = new THREE.Mesh(new THREE.BoxGeometry(2.09, 0.24, 3.2), stripeMat);
  blueBand.position.y = 0.58;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 2.2), bodyMat);
  cabin.position.set(0, 1.2, -0.1);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.5, 2.26), glassMat);
  windshield.position.set(0, 1.18, -0.1);
  group.add(chassis, blueBand, cabin, windshield);

  // Flashing YPX Police Lightbar
  const barBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.12, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
  );
  barBase.position.set(0, 1.58, 0.05);
  const redBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.16, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
    })
  );
  redBeacon.position.set(-0.32, 1.66, 0.05);
  const blueBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.16, 0.3),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.5,
    })
  );
  blueBeacon.position.set(0.32, 1.66, 0.05);
  group.add(barBase, redBeacon, blueBeacon);

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  for (const [wx, wz] of [
    [-0.98, 1.35],
    [0.98, 1.35],
    [-0.98, -1.35],
    [0.98, -1.35],
  ] as [number, number][]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.36, wz);
    group.add(w);
    wheels.push(w);
  }

  enableShadows(group);
  return { group, redBeacon, blueBeacon, wheels };
}

export function createCityStorefront3D(
  title: string,
  subtitle: string,
  wallHex: number,
  accentHex: number,
  bgStart: string,
  bgEnd: string,
  kind: 'carpets' | 'music' | 'credit',
  anisotropy: number,
  textures?: GameTextures
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? { map: textures.modernFacade, bumpMap: textures.concreteBump, bumpScale: 0.015 }
      : {}),
    color: wallHex,
    roughness: 0.65,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? { map: textures.concrete, bumpMap: textures.concreteBump, bumpScale: 0.02 }
      : {}),
    color: 0x64748b,
    roughness: 0.84,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42, metalness: 0.18 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.48 });
  const glassMat = new THREE.MeshStandardMaterial({
    ...(textures ? { map: textures.modernGlass } : {}),
    color: textures ? 0xffffff : 0x38bdf8,
    metalness: 0.52,
    roughness: 0.15,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.28, 6.5), plinthMat);
  plinth.position.y = 0.14;
  const body = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.35, 6.2), wallMat);
  body.position.y = 2.3;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.72, 6.6), accentMat);
  fascia.position.y = 4.72;
  const awning = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 1.35), accentMat);
  awning.position.set(0, 2.9, 3.68);
  awning.rotation.x = 0.16;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.65, 0.14), frameMat);
  doorFrame.position.set(0, 1.38, 3.08);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.18), glassMat);
  door.position.set(0, 1.35, 3.12);
  const winLFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 2.08, 0.14), frameMat);
  winLFrame.position.set(-2.9, 1.75, 3.08);
  const winL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 0.18), glassMat);
  winL.position.set(-2.9, 1.75, 3.12);
  const winRFrame = winLFrame.clone();
  winRFrame.position.x = 2.9;
  const winR = winL.clone();
  winR.position.x = 2.9;
  group.add(plinth, body, fascia, awning, doorFrame, door, winLFrame, winL, winRFrame, winR);

  if (kind === 'carpets') {
    const rugColors = [0xdc2626, 0x0f766e, 0xd97706, 0x7c3aed];
    rugColors.forEach((rc, i) => {
      const rug = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.1, 0.1),
        new THREE.MeshStandardMaterial({ color: rc, roughness: 0.78 })
      );
      rug.position.set(-3.0 + i * 2.0, 1.8, 3.35);
      rug.rotation.x = -0.1;
      group.add(rug);
    });
  } else if (kind === 'music') {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.25 });
    const noteStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 8), goldMat);
    noteStem.position.set(-3.4, 5.7, 3.1);
    const noteHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), goldMat);
    noteHead.position.set(-3.65, 5.05, 3.1);
    const noteFlag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.14), goldMat);
    noteFlag.position.set(-3.1, 6.35, 3.1);
    group.add(noteStem, noteHead, noteFlag);
  }

  const signTex = makeStage3SignTexture(
    title,
    subtitle,
    bgStart,
    bgEnd,
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    920,
    220
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 1.55, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  sign.position.set(0, 5.55, 3.15);
  group.add(sign);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createApartmentDomlar3D(
  anisotropy: number,
  textures?: GameTextures
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? { map: textures.brickWall, bumpMap: textures.brickBump, bumpScale: 0.032 }
      : {}),
    color: 0xfef3c7,
    roughness: 0.75,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? { map: textures.concrete, bumpMap: textures.concreteBump, bumpScale: 0.02 }
      : {}),
    color: 0x64748b,
    roughness: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.52 });
  const glassMat = new THREE.MeshStandardMaterial({
    ...(textures ? { map: textures.modernGlass } : {}),
    color: textures ? 0xffffff : 0x38bdf8,
    metalness: 0.5,
    roughness: 0.16,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.45, 7.2), plinthMat);
  plinth.position.y = 0.225;
  const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, 11.2, 6.8), wallMat);
  body.position.y = 5.8;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.6, 7.5), roofMat);
  roof.position.y = 11.6;
  group.add(plinth, body, roof);

  for (let fl = 0; fl < 4; fl++) {
    const wy = 1.9 + fl * 2.6;
    for (const wx of [-4.0, -1.35, 1.35, 4.0]) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.54, 0.12), frameMat);
      winFrame.position.set(wx, wy, 3.42);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 0.16), glassMat);
      win.position.set(wx, wy, 3.46);
      const balcFloor = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.12, 0.72), plinthMat);
      balcFloor.position.set(wx, wy - 0.88, 3.74);
      const balcRail = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.55, 0.1), trimMat);
      balcRail.position.set(wx, wy - 0.56, 4.04);
      group.add(winFrame, win, balcFloor, balcRail);
    }
  }

  const signTex = makeStage3SignTexture(
    'BESHARIQ DOMLARI',
    'Ko‘p qavatli yangi uylar · Oldinda bog‘',
    '#0F766E',
    '#065F46',
    '#FDE68A',
    '#FFFFFF',
    anisotropy,
    880,
    200
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.25, 0.2),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.34 })
  );
  plaque.position.set(0, 12.4, 3.4);
  group.add(plaque);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export interface RailwayCrossingRig3D {
  group: THREE.Group;
  trainGroup: THREE.Group;
  redLightA: THREE.Mesh;
  redLightB: THREE.Mesh;
  disposables: THREE.Texture[];
}

export function createRailwayCrossing3D(
  textures: GameTextures,
  anisotropy: number
): RailwayCrossingRig3D {
  const group = new THREE.Group();
  const sleeperMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    color: 0x573b26,
    roughness: 0.85,
  });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.45,
  });

  // Wooden Sleepers & Iron Rails spanning across road (X: -28..+28)
  for (let rx = -28; rx <= 28; rx += 1.4) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 2.7), sleeperMat);
    sleeper.position.set(rx, 0.07, 0);
    group.add(sleeper);
  }
  for (const rz of [-0.75, 0.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(58, 0.18, 0.14), railMat);
    rail.position.set(0, 0.16, rz);
    group.add(rail);
  }

  // Striped Warning Posts & Flashing Lights on Both Sides of Road
  const redLightA = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redMat);
  const redLightB = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redMat.clone());
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 8), postMat);
    post.position.set(side * 6.0, 1.75, 2.1);
    group.add(post);

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.14, 0.14),
      new THREE.MeshStandardMaterial({ color: side < 0 ? 0xef4444 : 0xf8fafc, roughness: 0.4 })
    );
    arm.position.set(side * 4.4, 1.45, 2.1);
    arm.rotation.z = side < 0 ? 0.55 : -0.55;
    group.add(arm);
  }
  redLightA.position.set(-6.0, 3.2, 2.25);
  redLightB.position.set(6.0, 3.2, 2.25);
  group.add(redLightA, redLightB);

  const signTex = makeStage3SignTexture(
    'POYEZD YO‘LI',
    'Temir yo‘l kesishmasi · Ehtiyot bo‘ling!',
    '#991B1B',
    '#450A0A',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    780,
    200
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  plaque.position.set(-6.0, 4.15, 2.1);
  group.add(plaque);

  // Moving Train Locomotive + 2 Carriages
  const trainGroup = new THREE.Group();
  const locoMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.42 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });
  const loco = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.1, 2.3), locoMat);
  loco.position.set(0, 1.75, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.26, 0.35, 2.34), trimMat);
  stripe.position.set(0, 1.35, 0);
  trainGroup.add(loco, stripe);
  for (let c = 1; c <= 2; c++) {
    const car = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 2.9, 2.25),
      new THREE.MeshStandardMaterial({ color: c === 1 ? 0x059669 : 0x0284c7, roughness: 0.45 })
    );
    car.position.set(c * 8.9, 1.65, 0);
    trainGroup.add(car);
  }
  trainGroup.position.set(16, 0.15, 0);
  group.add(trainGroup);

  enableShadows(group);
  return { group, trainGroup, redLightA, redLightB, disposables: [signTex] };
}

export function createBuvimInteriorCourtyard3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.7 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.78 });
  const floorMat = new THREE.MeshStandardMaterial({ map: textures.road, color: 0xe7d8bc, roughness: 0.85 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.18, 12), floorMat);
  floor.position.y = -0.09;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 0.35), wallMat);
  backWall.position.set(0, 2.1, -5.8);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 12), wallMat);
  leftWall.position.set(-6.8, 2.1, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = 6.8;
  group.add(floor, backWall, leftWall, rightWall);

  // Cozy Tapchan & Dasturxon Carpet
  const tapchan = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 3.2), woodMat);
  tapchan.position.set(0, 0.28, -3.1);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 2.8), carpetMat);
  rug.position.set(0, 0.58, -3.1);
  group.add(tapchan, rug);

  const plaqueTex = makeStage3SignTexture(
    'BUVIMNING UYI · HOVLI',
    'Buvijondan issiq patir va oq fotiha oling!',
    '#78350F',
    '#92400E',
    '#FDE68A',
    '#FFFFFF',
    anisotropy,
    880,
    210
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 1.3, 0.16),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.34 })
  );
  plaque.position.set(0, 3.15, -5.55);
  group.add(plaque);

  enableShadows(group);
  return { group, disposables: [plaqueTex] };
}

export interface BeshariqParkOqTerakRig3D {
  group: THREE.Group;
  disposables: THREE.Texture[];
}

export function createBeshariqParkOqTerakArena3D(
  textures: GameTextures,
  anisotropy: number
): BeshariqParkOqTerakRig3D {
  const group = new THREE.Group();
  const plazaMat = new THREE.MeshStandardMaterial({
    map: textures.road,
    color: 0xe2e8f0,
    roughness: 0.85,
  });
  const tealMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.24 });

  // Central Plaza
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(14, 32), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.03;
  group.add(plaza);

  // White & Blue Poplar Lines ("Oq terak" & "Ko'k terak" symbolic borders!)
  for (const side of [-1, 1]) {
    const colMat = new THREE.MeshStandardMaterial({
      color: side < 0 ? 0xf8fafc : 0x0ea5e9,
      roughness: 0.6,
    });
    const lineStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 12), colMat);
    lineStripe.rotation.x = -Math.PI / 2;
    lineStripe.position.set(side * 4.5, 0.045, 0);
    group.add(lineStripe);
  }

  // Park Entrance Gate ("BESHARIQ BOG'I · OQ TERAKMI, KO'K TERAK")
  for (const gx of [-4.8, 4.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.6, 0.95), tealMat);
    col.position.set(gx, 2.3, 12.2);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), goldMat);
    cap.position.set(gx, 4.85, 12.2);
    group.add(col, cap);
  }
  const archTex = makeStage3SignTexture(
    'BESHARIQ BOG‘I',
    'Milliy o‘yin: «Oq terakmi, ko‘k terak!» (3 raund)',
    '#065F46',
    '#047857',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.7, 0.9), tealMat);
  beam.position.set(0, 4.5, 12.2);
  const archFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.45),
    new THREE.MeshStandardMaterial({ map: archTex, roughness: 0.3 })
  );
  archFace.position.set(0, 4.5, 12.7);
  group.add(beam, archFace);

  enableShadows(group);
  return { group, disposables: [archTex] };
}


