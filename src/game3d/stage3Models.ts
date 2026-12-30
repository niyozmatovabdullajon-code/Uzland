import * as THREE from 'three';
import { GameTextures } from './textures';

function enableShadows(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function makeStage3SignTexture(
  title: string,
  subtitle: string,
  bgTop: string,
  bgBot: string,
  borderCol: string,
  textCol: string,
  anisotropy: number,
  w = 768,
  h = 256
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
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${subtitle ? 58 : 66}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(title, w / 2, subtitle ? h * 0.42 : h * 0.5);

  if (subtitle) {
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.74);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeUzbekFlagTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  // Sky blue
  ctx.fillStyle = '#0099B5';
  ctx.fillRect(0, 0, 256, 50);
  // Red stripe
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(0, 50, 256, 5);
  // White
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 55, 256, 50);
  // Red stripe
  ctx.fillStyle = '#CE1126';
  ctx.fillRect(0, 105, 256, 5);
  // Green
  ctx.fillStyle = '#1EB53A';
  ctx.fillRect(0, 110, 256, 50);
  // Crescent & stars accent
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(40, 25, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0099B5';
  ctx.beginPath();
  ctx.arc(44, 25, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createSchool7Maktab3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.modernFacade,
    bumpMap: textures.concreteBump,
    bumpScale: 0.015,
    color: 0xfef9c3,
    roughness: 0.72,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.modernGlass,
    roughness: 0.14,
    metalness: 0.55,
  });

  // Main 2-story school body
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.45, 6.2),
    new THREE.MeshStandardMaterial({
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.025,
      color: 0x94a3b8,
      roughness: 0.85,
    })
  );
  plinth.position.y = 0.225;
  const body = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.6, 5.6), wallMat);
  body.position.y = 2.7;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.45, 6.3), roofMat);
  roof.position.y = 5.22;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.55, 4.4), roofMat);
  ridge.position.y = 5.65;
  group.add(plinth, body, roof, ridge);

  // Portico entrance
  const portico = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 1.4), wallMat);
  portico.position.set(0, 1.8, 3.2);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 2.1, 0.15),
    new THREE.MeshStandardMaterial({
      map: textures.wood,
      bumpMap: textures.woodBump,
      bumpScale: 0.035,
      roughness: 0.68,
    })
  );
  door.position.set(0, 1.45, 3.92);
  group.add(portico, door);

  // Framed Classroom windows (2 floors)
  for (const wx of [-3.6, -2.1, 2.1, 3.6]) {
    for (const wy of [1.85, 3.75]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.12, 0.1), frameMat);
      frame.position.set(wx, wy, 2.8);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.98, 0.14), glassMat);
      win.position.set(wx, wy, 2.82);
      group.add(frame, win);
    }
  }

  // Flagpole + Uzbekistan Flag
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
  );
  pole.position.set(4.5, 3.1, 3.7);
  const flagTex = makeUzbekFlagTexture(anisotropy);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.95),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.55 })
  );
  flag.position.set(5.28, 5.6, 3.7);
  group.add(pole, flag);

  // "7-MAKTAB" Signboard
  const signTex = makeStage3SignTexture(
    '7-MAKTAB',
    'Bilim maskani · Oqmasjid yo‘li',
    '#0F766E',
    '#064E3B',
    '#FBBF24',
    '#FFFFFF',
    anisotropy
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.25, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 4.15, 3.4);
  const bannerTrim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.2, 1.6), trimMat);
  bannerTrim.position.set(0, 3.3, 3.2);
  group.add(sign, bannerTrim);

  enableShadows(group);
  return { group, disposables: [flagTex, signTex] };
}

export function createMoyka3D(
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.42,
    metalness: 0.08,
  });
  const blueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.65,
    roughness: 0.28,
  });
  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.35,
    metalness: 0.2,
  });

  // Concrete wash bay pad (wet glossy look)
  const pad = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 6.2), concreteMat);
  pad.position.y = 0.07;
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.08, metalness: 0.45 })
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.set(0, 0.15, 0.5);
  group.add(pad, puddle);

  // Steel posts & canopy roof
  for (const [px, pz] of [
    [-3.4, -2.7],
    [3.4, -2.7],
    [-3.4, 2.7],
    [3.4, 2.7],
  ]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.28), blueSteelMat);
    col.position.set(px, 1.9, pz);
    group.add(col);
  }
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 3.5, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.52, metalness: 0.08 })
  );
  backWall.position.set(0, 1.75, -2.7);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.42, 6.6), blueSteelMat);
  roof.position.y = 3.95;
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.3, 6.7), yellowAccentMat);
  fascia.position.y = 3.7;
  group.add(backWall, roof, fascia);

  // Pressure washer unit + hanging hose arm
  const washerBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.7), yellowAccentMat);
  washerBox.position.set(-2.3, 0.72, -1.8);
  const foamBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.95, 12),
    blueSteelMat
  );
  foamBarrel.position.set(2.3, 0.55, -1.8);
  const sprayBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), yellowAccentMat);
  sprayBoom.rotation.z = Math.PI / 2;
  sprayBoom.position.set(0, 3.3, 0);
  group.add(washerBox, foamBarrel, sprayBoom);

  const signTex = makeStage3SignTexture(
    'MOYKA · AVTOYUVISH',
    'Tezkor tozalash · Ko‘pik & Suv',
    '#0284C7',
    '#075985',
    '#FACC15',
    '#FFFFFF',
    anisotropy
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.25, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.32 })
  );
  sign.position.set(0, 4.6, 3.1);
  group.add(sign);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createMasjid3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.035,
    color: 0xfef3c7,
    roughness: 0.72,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.025,
    roughness: 0.82,
  });
  const turquoiseDomeMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.22,
    metalness: 0.32,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Main prayer hall
  const base = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.45, 7.6), plinthMat);
  base.position.y = 0.225;
  const hall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.2, 6.8), stoneMat);
  hall.position.y = 2.55;
  group.add(base, hall);

  // Carved Peshtoq (arched portal)
  const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.9, 1.1), turquoiseDomeMat);
  portalFrame.position.set(0, 2.7, 3.45);
  const portalRecess = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 3.2, 0.4),
    new THREE.MeshStandardMaterial({
      map: textures.wood,
      bumpMap: textures.woodBump,
      bumpScale: 0.035,
      roughness: 0.68,
    })
  );
  portalRecess.position.set(0, 1.85, 3.85);
  group.add(portalFrame, portalRecess);

  // Grand Turquoise Dome + Golden Spire
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 1.1, 20), stoneMat);
  drum.position.set(0, 5.15, -0.3);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 22, 16), turquoiseDomeMat);
  dome.position.set(0, 6.1, -0.3);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.25, 10), goldMat);
  spire.position.set(0, 8.95, -0.3);
  group.add(drum, dome, spire);

  // Tall Minaret on left flank
  const minaretShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 8.8, 16), stoneMat);
  minaretShaft.position.set(-4.8, 4.4, 2.2);
  const minaretBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.55, 16),
    turquoiseDomeMat
  );
  minaretBand.position.set(-4.8, 7.6, 2.2);
  const minaretCap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), turquoiseDomeMat);
  minaretCap.position.set(-4.8, 8.95, 2.2);
  const minSpire = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 8), goldMat);
  minSpire.position.set(-4.8, 9.8, 2.2);
  group.add(minaretShaft, minaretBand, minaretCap, minSpire);

  const signTex = makeStage3SignTexture(
    'MASJID',
    'Jome masjidi · Oqmasjid – Yaypan yo‘li',
    '#0F766E',
    '#115E59',
    '#FBBF24',
    '#FEF3C7',
    anisotropy
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 4.7, 4.1);
  group.add(sign);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createTemirxona3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.045,
    color: 0xb97a56,
    roughness: 0.84,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.35,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
    roughness: 0.35,
  });

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.18, 5.8),
    new THREE.MeshStandardMaterial({
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.025,
      color: 0x64748b,
      roughness: 0.88,
    })
  );
  pad.position.y = 0.09;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.6, 0.45), brickMat);
  backWall.position.set(0, 1.8, -2.5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 5.2), brickMat);
  leftWall.position.set(-3.5, 1.8, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = 3.5;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.3, 5.8), ironMat);
  roof.position.set(0, 3.7, 0);
  roof.rotation.x = 0.08;
  group.add(pad, backWall, leftWall, rightWall, roof);

  // Glowing blacksmith forge hearth + chimney
  const forgeBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.2), brickMat);
  forgeBase.position.set(-1.8, 0.65, -1.3);
  const coals = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), emberMat);
  coals.scale.set(1.2, 0.5, 1.0);
  coals.position.set(-1.8, 1.22, -1.25);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.9, 10), ironMat);
  chimney.position.set(-1.8, 3.1, -1.5);
  group.add(forgeBase, coals, chimney);

  // Anvil on oak stump + decorative iron gate rack
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.72, 10),
    new THREE.MeshStandardMaterial({
      map: textures.wood,
      bumpMap: textures.woodBump,
      bumpScale: 0.04,
      roughness: 0.85,
    })
  );
  stump.position.set(0.5, 0.45, 0.4);
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.32), ironMat);
  anvilBase.position.set(0.5, 0.92, 0.4);
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.24), ironMat);
  anvilTop.position.set(0.5, 1.1, 0.4);
  const steelRack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.18), ironMat);
  steelRack.position.set(2.2, 1.0, -1.1);
  group.add(stump, anvilBase, anvilTop, steelRack);

  const signTex = makeStage3SignTexture(
    'TEMIRXONA',
    'Temirchilik & Darvozalar · Yaypan oldi',
    '#334155',
    '#1E293B',
    '#F97316',
    '#FED7AA',
    anisotropy
  );
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.2, 0.16),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.set(0, 4.35, 2.75);
  group.add(sign);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export type HighwayObstacleKind = 'damas' | 'nexia' | 'truck' | 'barrier';

export function createVehicleOrBarrier3D(
  kind: HighwayObstacleKind,
  paintHex = 0xf8fafc
): THREE.Group {
  const group = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.85,
    roughness: 0.14,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 1.5,
  });

  const addWheel = (x: number, y: number, z: number, r = 0.32) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.24, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(x, y, z);
    group.add(tire, rim);
  };

  if (kind === 'barrier') {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
    });

    const footL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.65), baseMat);
    footL.position.set(-0.9, 0.11, 0);
    const footR = footL.clone();
    footR.position.x = 0.9;
    group.add(footL, footR);

    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.62, 0.24),
        i % 2 === 0 ? redMat : whiteMat
      );
      seg.position.set(-0.84 + i * 0.42, 0.56, 0);
      group.add(seg);
    }
    const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), amberMat);
    beaconL.position.set(-0.85, 0.95, 0);
    const beaconR = beaconL.clone();
    beaconR.position.x = 0.85;
    group.add(beaconL, beaconR);

    enableShadows(group);
    return group;
  }

  if (kind === 'damas') {
    // Iconic narrow & tall Uzbek Damas Microvan
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      roughness: 0.28,
      metalness: 0.24,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.72, 3.25), bodyMat);
    lower.position.y = 0.64;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.82, 2.95), bodyMat);
    cabin.position.set(0, 1.38, -0.05);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.58, 0.12), glassMat);
    windshield.position.set(0, 1.36, 1.43);
    const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 2.2), rimMat);
    roofRack.position.set(0, 1.84, -0.1);
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
    headL.position.set(-0.48, 0.64, 1.64);
    const headR = headL.clone();
    headR.position.x = 0.48;
    group.add(lower, cabin, windshield, roofRack, headL, headR);

    addWheel(-0.76, 0.3, 1.02, 0.28);
    addWheel(0.76, 0.3, 1.02, 0.28);
    addWheel(-0.76, 0.3, -1.02, 0.28);
    addWheel(0.76, 0.3, -1.02, 0.28);
    enableShadows(group);
    return group;
  }

  if (kind === 'nexia') {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      roughness: 0.22,
      metalness: 0.56,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 3.95), bodyMat);
    chassis.position.y = 0.54;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.05), bodyMat);
    cabin.position.set(0, 1.08, -0.15);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.46, 0.12), glassMat);
    windshield.position.set(0, 1.06, 0.88);
    windshield.rotation.x = -0.35;
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headlightMat);
    headL.position.set(-0.56, 0.58, 1.98);
    const headR = headL.clone();
    headR.position.x = 0.56;
    group.add(chassis, cabin, windshield, headL, headR);

    addWheel(-0.88, 0.3, 1.25, 0.3);
    addWheel(0.88, 0.3, 1.25, 0.3);
    addWheel(-0.88, 0.3, -1.25, 0.3);
    addWheel(0.88, 0.3, -1.25, 0.3);
    enableShadows(group);
    return group;
  }

  // Yuk mashinasi (Truck)
  const cabMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.32,
    metalness: 0.38,
    clearcoat: 0.75,
    clearcoatRoughness: 0.15,
  });
  const cargoMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.55, 1.9), cabMat);
  cab.position.set(0, 1.25, 1.85);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 0.12), glassMat);
  windshield.position.set(0, 1.52, 2.8);
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.95, 4.1), cargoMat);
  cargo.position.set(0, 1.55, -1.25);
  const headL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), headlightMat);
  headL.position.set(-0.7, 0.78, 2.82);
  const headR = headL.clone();
  headR.position.x = 0.7;
  group.add(cab, windshield, cargo, headL, headR);

  for (const [wx, wz] of [
    [-1.04, 1.9],
    [1.04, 1.9],
    [-1.04, -0.7],
    [1.04, -0.7],
    [-1.04, -2.3],
    [1.04, -2.3],
  ]) {
    addWheel(wx, 0.42, wz, 0.42);
  }
  enableShadows(group);
  return group;
}

export function createPillowBeamArena3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; signTexture: THREE.CanvasTexture } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.75,
  });
  const hayMat = new THREE.MeshStandardMaterial({
    map: textures.hay,
    bumpMap: textures.hayBump,
    bumpScale: 0.05,
    roughness: 0.94,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });

  // Thick soft hay pit beneath the suspended wooden beam
  const hayBed = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.36, 5.4), hayMat);
  hayBed.position.y = 0.18;
  group.add(hayBed);

  for (const [hx, hz] of [
    [-4.2, -1.8],
    [4.2, -1.8],
    [-4.0, 1.8],
    [4.0, 1.8],
    [0, -2.1],
    [0, 2.1],
  ]) {
    const mound = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 10), hayMat);
    mound.position.set(hx, 0.5, hz);
    group.add(mound);
  }

  // Timber A-frame supports at x = -4.2 and +4.2
  for (const sx of [-4.2, 4.2]) {
    const legF = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.0, 10), woodMat);
    legF.position.set(sx, 0.88, 0.55);
    legF.rotation.x = 0.32;
    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.0, 10), woodMat);
    legB.position.set(sx, 0.88, -0.55);
    legB.rotation.x = -0.32;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.8), goldMat);
    collar.position.set(sx, 1.55, 0);
    group.add(legF, legB, collar);
  }

  // Suspended Wooden Beam ("Yog'och to'sin") — top surface at y = 1.48!
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9.2, 14), woodMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 1.24;
  // Slight flat top strip for clean footing
  const plankTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.1, 0.52), woodMat);
  plankTop.position.y = 1.46;
  group.add(beam, plankTop);

  const signTexture = makeStage3SignTexture(
    'YAYPAN MARKAZIY BOG‘I · YOSTIQ JANGI',
    'To‘sin ustida muvozanatni saqlab raqibni somonga tushiring!',
    '#065F46',
    '#064E3B',
    '#FBBF24',
    '#FEF3C7',
    anisotropy,
    1024,
    200
  );
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.35, 0.16),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.35 })
  );
  banner.position.set(0, 4.2, -3.5);
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.4, 8), woodMat);
  pL.position.set(-3.4, 2.2, -3.5);
  const pR = pL.clone();
  pR.position.x = 3.4;
  group.add(banner, pL, pR);

  enableShadows(group);
  return { group, signTexture };
}

export function createPillow3D(textures: GameTextures, tintHex = 0xffffff): THREE.Group {
  const g = new THREE.Group();
  const pillowMat = new THREE.MeshStandardMaterial({
    map: textures.atlas,
    color: tintHex,
    roughness: 0.72,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.52), pillowMat);
  body.scale.set(1.0, 0.9, 1.05);
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), pillowMat);
  puff.scale.set(0.92, 0.45, 1.15);
  g.add(body, puff);
  enableShadows(g);
  return g;
}
