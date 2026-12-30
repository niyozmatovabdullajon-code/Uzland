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

function makePalaceGeometricTileTexture(
  anisotropy: number,
  variant: 'facade' | 'minaret' | 'border' = 'facade'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = variant === 'border' ? 128 : 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Rich ivory-white mortar backing
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, c.width, c.height);

    if (variant === 'border') {
      // Ornate Kokand frieze band (turquoise, cobalt, yellow, white)
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(0, 0, c.width, 128);
      ctx.fillStyle = '#06B6D4';
      ctx.fillRect(0, 14, c.width, 100);
      for (let x = 0; x < c.width; x += 64) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(x + 32, 22);
        ctx.lineTo(x + 58, 64);
        ctx.lineTo(x + 32, 106);
        ctx.lineTo(x + 6, 64);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1D4ED8';
        ctx.beginPath();
        ctx.arc(x + 32, 64, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(x + 32, 64, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (variant === 'minaret') {
      // Horizontal banded turquoise/cobalt/yellow guldasta tile bands
      const bandColors = ['#06B6D4', '#1D4ED8', '#FACC15', '#0284C7', '#F8FAFC', '#0F766E'];
      for (let y = 0; y < c.height; y += 64) {
        const col = bandColors[(y / 64) % bandColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(0, y, c.width, 58);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, y + 58, c.width, 6);
        for (let x = 0; x < c.width; x += 32) {
          ctx.fillStyle = (x / 32 + y / 64) % 2 === 0 ? '#FEF08A' : '#E0F2FE';
          ctx.beginPath();
          ctx.moveTo(x + 16, y + 10);
          ctx.lineTo(x + 28, y + 29);
          ctx.lineTo(x + 16, y + 48);
          ctx.lineTo(x + 4, y + 29);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      // Facade vibrant geometric star-and-diamond Khudoyor Khan tilework
      const cell = 64;
      const fills = ['#06B6D4', '#1D4ED8', '#FACC15', '#0284C7', '#F8FAFC', '#0E7490'];
      for (let y = 0; y < c.height; y += cell) {
        for (let x = 0; x < c.width; x += cell) {
          const i = (x / cell + y / cell * 2) % fills.length;
          ctx.fillStyle = fills[i];
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);

          // 8-point geometric Uzbek star motif
          ctx.save();
          ctx.translate(x + cell / 2, y + cell / 2);
          ctx.fillStyle = i === 2 ? '#1E3A8A' : '#FACC15';
          ctx.fillRect(-14, -14, 28, 28);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = i === 4 ? '#06B6D4' : '#F8FAFC';
          ctx.fillRect(-14, -14, 28, 28);
          ctx.restore();

          ctx.fillStyle = '#1E3A8A';
          ctx.beginPath();
          ctx.arc(x + cell / 2, y + cell / 2, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function addRibbedTurquoiseDome(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  turquoiseMat: THREE.Material,
  cobaltMat: THREE.Material,
  goldMat: THREE.Material
): void {
  const domeGroup = new THREE.Group();
  domeGroup.position.set(x, y, z);

  // Flared drum base
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 1.0, radius * 0.65, 16),
    cobaltMat
  );
  drum.position.y = radius * 0.32;
  domeGroup.add(drum);

  // Bulbous turquoise main dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    turquoiseMat
  );
  dome.scale.set(1, 1.25, 1);
  dome.position.y = radius * 0.55;
  dome.castShadow = true;
  domeGroup.add(dome);

  // 10 crisp meridian ribs giving authentic ribbed Kokand dome silhouette
  for (let i = 0; i < 10; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.99, radius * 0.065, 6, 16, Math.PI * 0.6),
      cobaltMat
    );
    rib.position.y = radius * 0.55;
    rib.rotation.y = (i * Math.PI * 2) / 10;
    rib.rotation.z = Math.PI * 0.2;
    rib.scale.set(1, 1.25, 1);
    domeGroup.add(rib);
  }

  // Golden spire & crescent finial
  const finial = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.16, radius * 1.15, 10), goldMat);
  finial.position.y = radius * 2.15;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.17, 10, 10), goldMat);
  orb.position.y = radius * 1.82;
  domeGroup.add(orb, finial);

  parent.add(domeGroup);
}

export function createVillageSignBoard3D(
  title: string,
  subtitle: string,
  accentHex: number,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.3,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.55 });

  for (const px of [-2.0, 2.0]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), postMat);
    post.position.set(px, 1.8, 0);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.55), baseMat);
    plinth.position.set(px, 0.2, 0);
    group.add(post, plinth);
  }

  const signTex = makeStage3SignTexture(
    title,
    subtitle,
    '#0F172A',
    '#1E293B',
    '#FBBF24',
    '#38BDF8',
    anisotropy,
    920,
    240
  );
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.5, 0.18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  board.position.set(0, 3.05, 0);
  group.add(board);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export interface SpecializedSchoolRig3D {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
  disposables: THREE.Texture[];
}

export function createSpecializedSchool3D(
  textures: GameTextures,
  anisotropy: number
): SpecializedSchoolRig3D {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.modernFacade,
    bumpMap: textures.concreteBump,
    bumpScale: 0.018,
    color: 0xfefce8,
    roughness: 0.68,
  });
  const baseBrickMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.032,
    color: 0xd6cfc4,
    roughness: 0.8,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.42, metalness: 0.14 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.46, metalness: 0.16 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    map: textures.modernGlass,
    metalness: 0.5,
    roughness: 0.15,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.66,
  });

  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(15, 0.14, 9),
    new THREE.MeshStandardMaterial({
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.025,
      color: 0xe2e8f0,
      roughness: 0.82,
    })
  );
  plaza.position.set(0, 0.07, 5.5);
  group.add(plaza);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.5, 7.6), baseBrickMat);
  plinth.position.set(0, 0.25, 0);
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(14.5, 6.8, 7.2), wallMat);
  mainBody.position.set(0, 3.4, 0);
  const band = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.4, 7.5), accentMat);
  band.position.set(0, 3.45, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.5, 7.8), roofMat);
  roof.position.set(0, 7.05, 0);
  group.add(plinth, mainBody, band, roof);

  for (const wy of [1.9, 5.1]) {
    for (const wx of [-5.2, -2.8, 2.8, 5.2]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.66, 0.12), frameMat);
      frame.position.set(wx, wy, 3.6);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.16), glassMat);
      win.position.set(wx, wy, 3.65);
      group.add(frame, win);
    }
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.5, 0.16), woodMat);
  door.position.set(0, 1.35, 3.65);
  group.add(door);

  // Rest Bench outside the school gate
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.65), woodMat);
  benchSeat.position.set(4.5, 0.52, 6.4);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.1), woodMat);
  benchBack.position.set(4.5, 0.85, 6.1);
  group.add(benchSeat, benchBack);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 6.0, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 })
  );
  pole.position.set(-5.2, 3.0, 6.6);
  const flagMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.9, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
  );
  flagMesh.position.set(-4.35, 5.4, 6.6);
  group.add(pole, flagMesh);

  const signTex = makeStage3SignTexture(
    'FURQAT TUMANI IXTISOSLASHGAN MAKTABI',
    'Bekobod bekati · Dam olish va suv ichish maskani',
    '#065F46',
    '#0369A1',
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 1.85, 0.25),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  signBoard.position.set(0, 8.2, 3.65);
  group.add(signBoard);

  enableShadows(group);
  return { group, flagMesh, disposables: [signTex] };
}

export function createQoqonLandmark3D(
  kind: 'media_park' | 'sabum_group' | 'kspi',
  anisotropy: number,
  textures?: GameTextures
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();
  const configs = {
    media_park: {
      title: 'MEDIA PARK · QO‘QON',
      subtitle: 'Zamonaviy texnika va elektronika markazi',
      wall: 0xf8fafc,
      accent: 0xdc2626,
      bgA: '#991B1B',
      bgB: '#DC2626',
      w: 11.2,
      h: 5.6,
    },
    sabum_group: {
      title: 'SABUM GROUP',
      subtitle: 'Qo‘qon biznes va savdo majmuasi',
      wall: 0xe0f2fe,
      accent: 0x0284c7,
      bgA: '#0C4A6E',
      bgB: '#0284C7',
      w: 11.8,
      h: 6.4,
    },
    kspi: {
      title: 'QO‘QON DAVLAT UNIVERSITETI',
      subtitle: 'Ilm-fan va ma’rifat maskani · Oldinda Xudoyorxon O‘rdasi!',
      wall: 0xfef3c7,
      accent: 0x065f46,
      bgA: '#064E3B',
      bgB: '#047857',
      w: 15.2,
      h: 7.4,
    },
  }[kind];

  const wallMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? {
          map: kind === 'kspi' ? textures.brickWall : textures.modernFacade,
          bumpMap: kind === 'kspi' ? textures.brickBump : textures.concreteBump,
          bumpScale: kind === 'kspi' ? 0.03 : 0.015,
        }
      : {}),
    color: configs.wall,
    roughness: 0.68,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    ...(textures
      ? { map: textures.concrete, bumpMap: textures.concreteBump, bumpScale: 0.02 }
      : {}),
    color: 0x64748b,
    roughness: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: configs.accent, roughness: 0.42, metalness: 0.2 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.48 });
  const glassMat = new THREE.MeshStandardMaterial({
    ...(textures ? { map: textures.modernGlass } : {}),
    color: textures ? 0xffffff : 0x38bdf8,
    metalness: 0.56,
    roughness: 0.14,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(configs.w + 0.4, 0.36, 7.6), plinthMat);
  plinth.position.y = 0.18;
  const body = new THREE.Mesh(new THREE.BoxGeometry(configs.w, configs.h, 7.2), wallMat);
  body.position.y = configs.h / 2 + 0.2;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(configs.w + 0.5, 0.65, 7.5), accentMat);
  trim.position.y = configs.h + 0.35;
  group.add(plinth, body, trim);

  const cols = kind === 'kspi' ? [-5.5, -2.8, 2.8, 5.5] : [-3.6, -1.2, 1.2, 3.6];
  for (const wx of cols) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 2.26, 0.12), frameMat);
    winFrame.position.set(wx, configs.h * 0.58, 3.6);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 0.16), glassMat);
    win.position.set(wx, configs.h * 0.58, 3.65);
    group.add(winFrame, win);
  }
  const entFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.95, 0.14), frameMat);
  entFrame.position.set(0, 1.5, 3.6);
  const entrance = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.2), glassMat);
  entrance.position.set(0, 1.48, 3.65);
  group.add(entFrame, entrance);

  if (kind === 'kspi') {
    for (const cx of [-2.1, -0.9, 0.9, 2.1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 5.8, 10), wallMat);
      col.position.set(cx, 2.9, 4.1);
      group.add(col);
    }
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      accentMat
    );
    dome.position.set(0, configs.h + 0.5, 0);
    group.add(dome);
  }

  const signTex = makeStage3SignTexture(
    configs.title,
    configs.subtitle,
    configs.bgA,
    configs.bgB,
    '#FBBF24',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(configs.w - 0.8, 1.75, 0.24),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 })
  );
  plaque.position.set(0, configs.h + 1.45, 3.7);
  group.add(plaque);

  enableShadows(group);
  return { group, disposables: [signTex] };
}

export function createKhudoyorKhanPalace3D(
  textures: GameTextures,
  anisotropy: number
): { group: THREE.Group; disposables: THREE.Texture[] } {
  const group = new THREE.Group();

  const facadeTileTex = makePalaceGeometricTileTexture(anisotropy, 'facade');
  facadeTileTex.repeat.set(3, 2);
  const minaretTileTex = makePalaceGeometricTileTexture(anisotropy, 'minaret');
  minaretTileTex.repeat.set(2, 4);
  const borderTileTex = makePalaceGeometricTileTexture(anisotropy, 'border');
  borderTileTex.repeat.set(4, 1);

  const mosaicMat = new THREE.MeshStandardMaterial({
    map: facadeTileTex,
    roughness: 0.36,
    metalness: 0.14,
  });
  const minaretMat = new THREE.MeshStandardMaterial({
    map: minaretTileTex,
    roughness: 0.32,
    metalness: 0.18,
  });
  const borderMat = new THREE.MeshStandardMaterial({
    map: borderTileTex,
    roughness: 0.34,
    metalness: 0.16,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.04,
    color: 0xe7c99b,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    color: 0x7c2d12,
    roughness: 0.68,
  });
  const turquoiseMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    roughness: 0.24,
    metalness: 0.22,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.28,
    metalness: 0.2,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.38,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.2,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.03,
    color: 0xe2e8f0,
    roughness: 0.86,
  });
  const shadowArchMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.82,
  });

  // 1. Wide Royal Courtyard with Stone Walkways, Carpet Runner & Banner Poles
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(44, 0.24, 34), stoneMat);
  courtyard.position.set(0, 0.12, 18);
  group.add(courtyard);

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.28, 28),
    new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.85 })
  );
  runner.position.set(0, 0.14, 17);
  group.add(runner);
  for (const bx of [-3.65, 3.65]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 28), goldMat);
    edge.position.set(bx, 0.15, 17);
    group.add(edge);
  }

  // Courtyard flanking fluttering royal banners
  const bannerCols = [0x06b6d4, 0xfacc15, 0x1d4ed8];
  for (const side of [-1, 1]) {
    [10, 18, 26].forEach((bz, idx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 8), goldMat);
      pole.position.set(side * 10.5, 3.1, bz);
      const cloth = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 2.8, 0.06),
        new THREE.MeshStandardMaterial({ color: bannerCols[idx], roughness: 0.55 })
      );
      cloth.position.set(side * 9.7, 4.4, bz);
      group.add(pole, cloth);
    });
  }

  // 2. Grand Raised Brick Terrace & Royal Staircase
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(40, 1.5, 15), brickMat);
  terrace.position.set(0, 0.75, 0);
  const terraceTrim = new THREE.Mesh(new THREE.BoxGeometry(40.4, 0.4, 15.4), borderMat);
  terraceTrim.position.set(0, 1.52, 0);
  group.add(terrace, terraceTrim);

  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.25, 5.2 - s * 0.72), stoneMat);
    step.position.set(0, 0.12 + s * 0.24, 9.2 - s * 0.36);
    group.add(step);
  }

  // 3. Left & Right Arched Mosaic Gallery Wings with Carved Wooden Columns & Ornamental Crenellations
  for (const side of [-1, 1]) {
    const wingX = side * 12.6;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(13.6, 6.2, 8.8), mosaicMat);
    wing.position.set(wingX, 4.6, -1.5);
    const wingFrieze = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.85, 9.2), borderMat);
    wingFrieze.position.set(wingX, 7.65, -1.5);
    const wingCornice = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.35, 9.5), yellowMat);
    wingCornice.position.set(wingX, 8.2, -1.5);
    group.add(wing, wingFrieze, wingCornice);

    // Side gallery overhanging wooden porch roof
    const galleryRoof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.32, 3.0), woodMat);
    galleryRoof.position.set(wingX, 6.1, 4.1);
    group.add(galleryRoof);

    // Carved Wooden Columns supporting the gallery
    for (let i = 0; i < 5; i++) {
      const cx = side * (7.1 + i * 2.75);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 0.62), stoneMat);
      base.position.set(cx, 1.85, 5.15);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.9, 10), woodMat);
      shaft.position.set(cx, 4.0, 5.15);
      const neck = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), goldMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(cx, 5.45, 5.15);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.2, 0.48, 8), woodMat);
      cap.position.set(cx, 5.75, 5.15);
      group.add(base, shaft, neck, cap);

      // Recessed gallery arch niche behind column
      if (i < 4) {
        const nx = cx + side * 1.35;
        const niche = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.6, 0.28), shadowArchMat);
        niche.position.set(nx, 3.6, 2.9);
        const archCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 0.75, 0.28, 12, 1, false, 0, Math.PI),
          cobaltMat
        );
        archCap.rotation.z = Math.PI / 2;
        archCap.rotation.y = Math.PI / 2;
        archCap.position.set(nx, 5.4, 2.9);
        group.add(niche, archCap);
      }
    }

    // Ornamental scalloped roofline crenellations (merlons)
    for (let m = 0; m < 7; m++) {
      const mx = side * (6.8 + m * 1.92);
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.42), turquoiseMat);
      merlon.position.set(mx, 8.72, 2.95);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 4), yellowMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.set(mx, 9.35, 2.95);
      group.add(merlon, tip);
    }
  }

  // 4. Monumental Central Arched Portal (Peshtoq)
  const peshtoq = new THREE.Mesh(new THREE.BoxGeometry(11.4, 12.2, 11.2), mosaicMat);
  peshtoq.position.set(0, 7.6, -0.4);
  const peshtoqFrieze = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.05, 11.6), borderMat);
  peshtoqFrieze.position.set(0, 13.45, -0.4);
  const peshtoqCrown = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.45, 12.0), turquoiseMat);
  peshtoqCrown.position.set(0, 14.2, -0.4);
  group.add(peshtoq, peshtoqFrieze, peshtoqCrown);

  // Ornamental crenellations atop Central Peshtoq
  for (let m = -4; m <= 4; m++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.45), cobaltMat);
    merlon.position.set(m * 1.25, 14.8, 5.15);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.55, 4), goldMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(m * 1.25, 15.5, 5.15);
    group.add(merlon, tip);
  }

  // Recessed Pointed Iwan Archway + Carved Palace Double Doors
  const iwanRecess = new THREE.Mesh(new THREE.BoxGeometry(5.8, 7.8, 1.5), shadowArchMat);
  iwanRecess.position.set(0, 5.4, 4.6);
  const archFrameOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.9, 0.35, 10, 24, Math.PI),
    cobaltMat
  );
  archFrameOuter.position.set(0, 9.2, 5.32);
  const archFrameInner = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.16, 8, 24, Math.PI),
    yellowMat
  );
  archFrameInner.position.set(0, 9.2, 5.38);
  const palaceDoor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.6, 0.28), woodMat);
  palaceDoor.position.set(0, 3.8, 3.95);
  for (const kx of [-0.4, 0.4]) {
    const knocker = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), goldMat);
    knocker.position.set(kx, 3.5, 4.12);
    group.add(knocker);
  }
  group.add(iwanRecess, archFrameOuter, archFrameInner, palaceDoor);

  // 5. Tall Tiled Corner Minarets (Guldasta) with Ribbed Turquoise Domes
  const minarets: Array<[number, number, number, number]> = [
    [-6.1, 15.6, 5.1, 1.15],
    [6.1, 15.6, 5.1, 1.15],
    [-19.5, 11.4, 3.2, 0.92],
    [19.5, 11.4, 3.2, 0.92],
  ];
  minarets.forEach(([mx, mh, mz, domeR]) => {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(domeR * 1.15, domeR * 1.25, 1.6, 14), brickMat);
    plinth.position.set(mx, 0.8, mz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(domeR * 0.72, domeR * 0.98, mh, 16), minaretMat);
    shaft.position.set(mx, mh / 2 + 1.2, mz);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(domeR * 1.08, domeR * 0.82, 0.85, 16), borderMat);
    collar.position.set(mx, mh + 1.1, mz);
    group.add(plinth, shaft, collar);
    addRibbedTurquoiseDome(group, mx, mh + 1.45, mz, domeR * 0.88, turquoiseMat, cobaltMat, goldMat);
  });

  // Grand central ribbed turquoise dome behind Peshtoq
  addRibbedTurquoiseDome(group, 0, 14.3, -1.6, 2.55, turquoiseMat, cobaltMat, goldMat);

  // 6. Grand Signboard on Central Peshtoq
  const palaceTex = makeStage3SignTexture(
    'XUDOYORXON O‘RDASI',
    'Qo‘qon Xonligi Saroyi (1871) · Kamondan o‘q uzish sinovi!',
    '#0C4A6E',
    '#1E3A8A',
    '#FACC15',
    '#FFFFFF',
    anisotropy,
    1024,
    240
  );
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 1.85, 0.26),
    new THREE.MeshStandardMaterial({ map: palaceTex, roughness: 0.3 })
  );
  banner.position.set(0, 12.15, 5.42);
  group.add(banner);

  enableShadows(group);
  return { group, disposables: [facadeTileTex, minaretTileTex, borderTileTex, palaceTex] };
}
