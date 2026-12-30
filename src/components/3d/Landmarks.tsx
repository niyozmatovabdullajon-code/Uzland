import * as THREE from 'three';
import { GameTextures } from '../../game3d/textures';
import { createCarvedGate3D } from '../../game3d/models';
import { createKhudoyorKhanPalace3D } from '../../game3d/stage6Models';
import { SharedMaterialPalette } from './disposal';

export interface BuiltLandmarkResult {
  group: THREE.Group;
  animate?: (t: number) => void;
  disposableTextures: THREE.Texture[];
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  ry = 0,
  rx = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Reusable arched stone-and-timber bridge landmark (Dang'ara, Uchko'prik, Qo'shtepa).
 */
export function buildBridgeLandmark(
  mats: SharedMaterialPalette,
  width = 3.4,
  span = 8.6,
  deckMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const railMat = deckMat ?? mats.stone;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.38, span), mats.wood);
  deck.position.y = 1.45;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  for (const sx of [-width / 2 + 0.12, width / 2 - 0.12]) {
    addBox(g, 0.22, 0.85, span, railMat, sx, 1.9, 0);
    for (let pz = -span / 2 + 0.6; pz <= span / 2 - 0.4; pz += 1.8) {
      addBox(g, 0.34, 1.15, 0.34, railMat, sx, 2.05, pz);
    }
  }
  for (const sz of [-span / 2 + 1.1, span / 2 - 1.1]) {
    addBox(g, width + 0.3, 2.2, 1.1, railMat, 0, 0.6, sz);
  }
  for (const dir of [-1, 1]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.35, 3.4), railMat);
    ramp.position.set(0, 0.72, dir * (span / 2 + 1.25));
    ramp.rotation.x = dir * 0.38;
    ramp.receiveShadow = true;
    ramp.castShadow = true;
    g.add(ramp);
  }
  return g;
}

/**
 * Modern welcoming Nursux Village landmark:
 * - Xo'ja Pista Bobo Ziyoratgohi shrine gate & ancient pistachio trees
 * - Graceful turquoise-domed Nursux Mosque ("masjidlari ko'p")
 * - Clean modern cream-white houses with blooming rose gardens (no mud paxsa walls)
 */
export function buildNursuxWoodenGateLandmark(
  textures: GameTextures,
  mats: SharedMaterialPalette
): THREE.Group {
  const g = new THREE.Group();

  // Ornate shrine entrance gate (Xo'ja Pista Bobo Ziyoratgohi)
  const gate = createCarvedGate3D(textures);
  gate.position.set(0, 0, 1.4);
  gate.scale.setScalar(1.22);
  g.add(gate);

  // Turquoise arched shrine pediment above gate
  addBox(g, 5.8, 0.9, 0.95, mats.cobalt, 0, 4.9, 1.4);
  addBox(g, 6.2, 0.35, 1.15, mats.turquoise, 0, 5.45, 1.4);
  const shrineCap = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.turquoise
  );
  shrineCap.position.set(0, 5.6, 1.4);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.9, 8), mats.gold);
  spire.position.set(0, 6.95, 1.4);
  g.add(shrineCap, spire);

  // Modern welcoming white/ivory village houses flanking the shrine (no old mud walls)
  addBox(g, 5.2, 3.3, 4.2, mats.white, -5.8, 1.65, -0.4);
  addBox(g, 5.6, 0.4, 4.6, mats.turquoise, -5.8, 3.45, -0.4);
  addBox(g, 5.2, 3.3, 4.2, mats.white, 5.8, 1.65, -0.4);
  addBox(g, 5.6, 0.4, 4.6, mats.cobalt, 5.8, 3.45, -0.4);

  // Graceful Nursux Mosque with dome & twin slim minarets behind the gate
  addBox(g, 7.6, 4.1, 5.4, mats.white, 0, 2.05, -6.2);
  const mosqueDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    mats.turquoise
  );
  mosqueDome.position.set(0, 4.1, -6.2);
  mosqueDome.castShadow = true;
  const mosqueFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 10), mats.gold);
  mosqueFinial.position.set(0, 6.8, -6.2);
  g.add(mosqueDome, mosqueFinial);

  for (const mx of [-4.4, 4.4]) {
    const minaret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.58, 7.6, 14),
      mats.white
    );
    minaret.position.set(mx, 3.8, -6.0);
    minaret.castShadow = true;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.45, 14),
      mats.turquoise
    );
    band.position.set(mx, 6.2, -6.0);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 10),
      mats.turquoise
    );
    cap.position.set(mx, 7.8, -6.0);
    g.add(minaret, band, cap);
  }

  // Ancient Pistachio Trees flanking the shrine courtyard
  for (const [px, pz, s] of [
    [-3.6, 2.8, 1.15],
    [3.6, 2.8, 1.1],
    [-4.2, -1.8, 0.95],
    [4.2, -1.8, 0.98],
  ]) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * s, 0.34 * s, 2.1 * s, 8),
      mats.wood
    );
    trunk.position.set(px, 1.05 * s, pz);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.35 * s, 1),
      mats.leafPrimary
    );
    crown.position.set(px, 2.6 * s, pz);
    crown.castShadow = true;
    g.add(trunk, crown);
  }

  // Instanced blooming garden flowers along courtyard walkway (1 draw call)
  const flowerGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.6 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 16);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const fPalette = [0xf43f5e, 0xfbbf24, 0xf472b6, 0xa855f7];
  let idx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      dummy.position.set(side * (2.2 + (i % 2) * 0.65), 0.25, 0.6 + Math.floor(i / 2) * 1.45);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.18);
      dummy.updateMatrix();
      flowers.setMatrixAt(idx, dummy.matrix);
      col.setHex(fPalette[idx % fPalette.length]);
      flowers.setColorAt(idx, col);
      idx++;
    }
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  g.add(flowers);

  // Courtyard stone carpet walkway
  addBox(g, 2.9, 0.1, 8.8, mats.stone, 0, 0.05, 1.8);
  addBox(g, 2.2, 0.12, 8.0, mats.atlas, 0, 0.07, 1.8);

  return g;
}

/**
 * Authentic Khudoyor Khan Palace landmark (grand peshtoq portal, ribbed turquoise domes,
 * tiled guldasta minarets, side galleries, and royal courtyard).
 */
export function buildKhudoyorKhanPalaceLandmark(
  textures: GameTextures,
  maxAniso: number
): BuiltLandmarkResult {
  const palaceRig = createKhudoyorKhanPalace3D(textures, maxAniso);
  const wrapper = new THREE.Group();
  palaceRig.group.scale.setScalar(0.46);
  palaceRig.group.position.set(0, 0, -2.8);
  wrapper.add(palaceRig.group);
  const bannerPlanes: THREE.Mesh[] = [];
  palaceRig.group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.PlaneGeometry) {
      bannerPlanes.push(obj);
    }
  });
  return {
    group: wrapper,
    disposableTextures: palaceRig.disposables,
    animate: (t: number) => {
      bannerPlanes.forEach((b, i) => {
        b.rotation.y = Math.sin(t * 2.4 + i * 0.9) * 0.22;
      });
    },
  };
}

/**
 * Rishton Blue Pottery Workshop featuring LatheGeometry giant glazed vases
 * and an InstancedMesh rack of 16 hand-painted display ceramic pots (1 draw call).
 */
export function buildRishtonPotteryWorkshopLandmark(
  mats: SharedMaterialPalette
): BuiltLandmarkResult {
  const root = new THREE.Group();
  const anims: Array<(t: number) => void> = [];

  addBox(root, 10.6, 4.2, 6.2, mats.white, 0, 2.1, -4.2);
  addBox(root, 11.2, 0.45, 6.8, mats.cobalt, 0, 4.35, -4.2);
  addBox(root, 2.8, 3.2, 0.35, mats.wood, 0, 1.6, -1.0);

  // Decorative blue tile frieze stripe
  addBox(root, 10.7, 0.42, 0.16, mats.turquoise, 0, 3.7, -1.05);

  const vasePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.7, 0),
    new THREE.Vector2(1.2, 1.1),
    new THREE.Vector2(1.45, 2.3),
    new THREE.Vector2(0.85, 3.4),
    new THREE.Vector2(0.55, 4.1),
    new THREE.Vector2(0.85, 4.55),
    new THREE.Vector2(0.68, 4.6),
  ];
  const vaseGeo = new THREE.LatheGeometry(vasePts, 28);
  const specs: Array<[number, number, number, THREE.Material]> = [
    [0, 2.4, 1.05, mats.cobalt],
    [-3.8, 1.2, 0.85, mats.turquoise],
    [3.8, 1.2, 0.85, mats.cobalt],
    [-6.6, -0.5, 0.65, mats.white],
    [6.6, -0.5, 0.65, mats.turquoise],
  ];
  specs.forEach(([vx, vz, vs, mat], idx) => {
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15 * vs, 1.25 * vs, 0.55, 20),
      mats.stone
    );
    pedestal.position.set(vx, 0.27, vz);
    root.add(pedestal);
    const vase = new THREE.Mesh(vaseGeo, mat);
    vase.scale.setScalar(vs);
    vase.position.set(vx, 0.55, vz);
    vase.castShadow = true;
    root.add(vase);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(1.38 * vs, 0.08 * vs, 8, 24),
      mats.gold
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(vx, 0.55 + 2.1 * vs, vz);
    root.add(band);
    if (idx === 0) {
      anims.push((t) => {
        vase.rotation.y = t * 0.45;
      });
    }
  });

  // Instanced display shelf pots along workshop porch (1 draw call for 16 pots)
  const shelf = addBox(root, 8.6, 0.2, 0.8, mats.wood, 0, 1.25, -0.4);
  shelf.castShadow = true;
  const miniPotGeo = new THREE.LatheGeometry(
    vasePts.map((p) => new THREE.Vector2(p.x * 0.22, p.y * 0.22)),
    12
  );
  const instPots = new THREE.InstancedMesh(miniPotGeo, mats.white, 16);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0x06b6d4, 0x1d4ed8, 0x0369a1, 0xf59e0b];
  for (let i = 0; i < 16; i++) {
    const row = i < 8 ? 0 : 1;
    const col = i % 8;
    dummy.position.set(-3.5 + col * 1.0, row === 0 ? 1.35 : 0.02, row === 0 ? -0.4 : -0.1);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.14);
    dummy.rotation.y = i * 0.5;
    dummy.updateMatrix();
    instPots.setMatrixAt(i, dummy.matrix);
    color.setHex(palette[i % palette.length]);
    instPots.setColorAt(i, color);
  }
  instPots.instanceMatrix.needsUpdate = true;
  if (instPots.instanceColor) instPots.instanceColor.needsUpdate = true;
  root.add(instPots);

  return {
    group: root,
    disposableTextures: [],
    animate: (t) => anims.forEach((fn) => fn(t)),
  };
}

/**
 * Builds the primary architectural landmark for ANY of the 20 UZLAND districts (stageIdx 0..19)
 * using shared materials and instanced sub-components for smooth FPS.
 */
export function buildDistrictLandmarkGroup(
  stageIdx: number,
  textures: GameTextures,
  mats: SharedMaterialPalette,
  maxAniso: number
): BuiltLandmarkResult {
  const root = new THREE.Group();
  const anims: Array<(t: number) => void> = [];
  const disposableTextures: THREE.Texture[] = [];

  // Orbiting collectible golden emblem coin
  const tokenGroup = new THREE.Group();
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 0.18, 22),
    mats.gold
  );
  coin.rotation.x = Math.PI / 2;
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 22), haloMat);
  tokenGroup.add(coin, halo);
  tokenGroup.position.set(0, 5.1, 5.4);
  root.add(tokenGroup);
  anims.push((t) => {
    tokenGroup.rotation.y = t * 1.9;
    tokenGroup.position.y = 4.5 + Math.sin(t * 2.4) * 0.32;
  });

  switch (stageIdx) {
    case 0: {
      // 1. Nursux Village Gate & Paxsa Courtyard
      root.add(buildNursuxWoodenGateLandmark(textures, mats));
      break;
    }
    case 1: {
      // 2. Oqmasjid Tea House & Wedding Courtyard
      addBox(root, 9.2, 0.3, 6.2, mats.stone, 0, 0.15, -1.5);
      addBox(root, 5.2, 0.6, 3.4, mats.wood, 0, 0.45, -1.2);
      addBox(root, 4.6, 0.1, 2.8, mats.atlas, 0, 0.8, -1.2);
      for (const px of [-2.4, 2.4]) {
        for (const pz of [-2.8, 0.4]) {
          addBox(root, 0.24, 3.4, 0.24, mats.wood, px, 2.0, pz);
        }
      }
      addBox(root, 6.0, 0.32, 4.2, mats.turquoise, 0, 3.85, -1.2);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.7, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        mats.white
      );
      dome.position.set(0, 4.0, -1.2);
      root.add(dome);
      break;
    }
    case 2: {
      // 3. Yaypan Central Park & Monument Plaza
      addBox(root, 9.6, 0.25, 9.6, mats.stone, 0, 0.12, -1.2);
      const fountainPool = new THREE.Mesh(
        new THREE.CylinderGeometry(3.1, 3.4, 0.5, 24),
        mats.water
      );
      fountainPool.position.set(0, 0.42, 0.5);
      root.add(fountainPool);
      const plinth = addBox(root, 2.4, 1.8, 2.4, mats.stone, 0, 1.1, -3.5);
      plinth.castShadow = true;
      const statue = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.55, 2.6, 12),
        mats.gold
      );
      statue.position.set(0, 3.2, -3.5);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mats.gold);
      head.position.set(0, 4.75, -3.5);
      root.add(statue, head);
      break;
    }
    case 3: {
      // 4. Furqat: Navbahor Canal Bridge
      const canal = new THREE.Mesh(new THREE.BoxGeometry(30, 0.22, 6.4), mats.water);
      canal.position.set(0, 0.08, 0);
      root.add(canal);
      const bridge = buildBridgeLandmark(mats, 3.8, 8.6, mats.brick);
      root.add(bridge);
      break;
    }
    case 4: {
      // 5. Beshariq: Grandma's Courtyard & Park
      addBox(root, 8.8, 3.4, 5.2, mats.paxsa, 0, 1.7, -3.2);
      addBox(root, 9.4, 0.35, 5.8, mats.terracotta, 0, 3.55, -3.2);
      addBox(root, 2.2, 2.6, 0.25, mats.wood, 0, 1.3, -0.55);
      addBox(root, 4.0, 0.14, 3.4, mats.atlas, 0, 0.08, 2.6);
      break;
    }
    case 5: {
      // 6. Qo'qon: Royal Khudoyor Khan Palace
      const built = buildKhudoyorKhanPalaceLandmark(textures, maxAniso);
      root.add(built.group);
      disposableTextures.push(...built.disposableTextures);
      if (built.animate) anims.push(built.animate);
      break;
    }
    case 6: {
      // 7. Dang'ara: Syr Darya River Bridge & Watermill
      const river = new THREE.Mesh(new THREE.BoxGeometry(32, 0.24, 7.2), mats.water);
      river.position.set(0, 0.08, 0);
      root.add(river);
      const bridge = buildBridgeLandmark(mats, 3.6, 8.8);
      bridge.position.x = -1.5;
      root.add(bridge);

      addBox(root, 4.2, 3.6, 4.2, mats.paxsa, 5.5, 1.8, -5.2);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.0, 4), mats.wood);
      roof.position.set(5.5, 4.6, -5.2);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      root.add(roof);

      const wheel = new THREE.Group();
      wheel.position.set(5.5, 1.65, -2.85);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 8, 20), mats.wood));
      for (let i = 0; i < 8; i++) {
        addBox(wheel, 0.16, 3.6, 0.16, mats.wood, 0, 0, 0, 0, 0, (i * Math.PI) / 4);
      }
      root.add(wheel);
      anims.push((t) => {
        wheel.rotation.z = -t * 1.1;
      });
      break;
    }
    case 7: {
      // 8. Uchko'prik: Three Bridges Crossing
      const canal = new THREE.Mesh(new THREE.BoxGeometry(32, 0.22, 6.5), mats.water);
      canal.position.set(0, 0.08, 0);
      root.add(canal);
      const b1 = buildBridgeLandmark(mats, 2.8, 8.2, mats.stone);
      b1.position.x = -6.2;
      const b2 = buildBridgeLandmark(mats, 3.6, 9.0, mats.brick);
      const b3 = buildBridgeLandmark(mats, 2.8, 8.2, mats.stone);
      b3.position.x = 6.2;
      root.add(b1, b2, b3);
      for (const lx of [-6.2, 0, 6.2]) {
        addBox(root, 0.22, 1.8, 0.22, mats.stone, lx - 1.5, 0.9, 4.6);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), mats.gold);
        orb.position.set(lx - 1.5, 2.0, 4.6);
        root.add(orb);
      }
      break;
    }
    case 8: {
      // 9. Buvayda: Bibi Ubayda Heritage Complex & Choyxona
      addBox(root, 7.6, 4.4, 6.2, mats.brick, -2.5, 2.2, -2.0);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        mats.turquoise
      );
      dome.position.set(-2.5, 4.4, -2.0);
      dome.castShadow = true;
      root.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 8), mats.gold);
      finial.position.set(-2.5, 7.4, -2.0);
      root.add(finial);
      addBox(root, 4.0, 5.4, 0.8, mats.cobalt, -2.5, 2.7, 1.25);
      addBox(root, 2.4, 3.6, 0.9, mats.slateDark, -2.5, 1.8, 1.28);
      const min = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.78, 8.2, 16),
        mats.brick
      );
      min.position.set(2.4, 4.1, -2.2);
      min.castShadow = true;
      const minCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 16, 12),
        mats.turquoise
      );
      minCap.position.set(2.4, 8.4, -2.2);
      root.add(min, minCap);
      addBox(root, 5.2, 0.65, 3.8, mats.wood, 6.2, 0.32, 2.2);
      for (const px of [4.0, 8.4]) {
        for (const pz of [0.6, 3.8]) {
          addBox(root, 0.24, 3.1, 0.24, mats.wood, px, 1.9, pz);
        }
      }
      addBox(root, 5.8, 0.32, 4.4, mats.turquoise, 6.2, 3.55, 2.2);
      addBox(root, 3.2, 0.12, 2.2, mats.atlas, 6.2, 0.72, 2.2);
      break;
    }
    case 9: {
      // 10. Bag'dod: Historic Railway Station & Orchards
      addBox(root, 10.5, 4.2, 4.6, mats.brick, 0, 2.1, -3.5);
      addBox(root, 11.2, 0.45, 5.4, mats.leafPrimary, 0, 4.35, -3.5);
      addBox(root, 3.2, 5.4, 1.2, mats.white, 0, 2.7, -1.1);
      addBox(root, 1.8, 2.8, 1.3, mats.wood, 0, 1.4, -1.0);
      addBox(root, 16, 0.55, 3.2, mats.stone, 0, 0.27, 0.6);
      const railMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.75,
        roughness: 0.35,
      });
      for (const rz of [3.2, 4.6]) {
        addBox(root, 24, 0.14, 0.16, railMat, 0, 0.1, rz);
      }
      const train = new THREE.Group();
      addBox(train, 4.8, 1.5, 1.8, mats.slateDark, 0, 1.0, 3.9);
      const boiler = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 3.1, 16),
        mats.asphalt
      );
      boiler.rotation.z = Math.PI / 2;
      boiler.position.set(1.0, 1.75, 3.9);
      train.add(boiler);
      const cabMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
      addBox(train, 1.8, 2.1, 1.9, cabMat, -1.3, 2.1, 3.9);
      const stack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.28, 1.1, 10),
        mats.gold
      );
      stack.position.set(2.0, 2.75, 3.9);
      train.add(stack);
      root.add(train);
      anims.push((t) => {
        train.position.x = Math.sin(t * 0.45) * 4.5;
      });
      break;
    }
    case 10: {
      // 11. Rishton: Blue Pottery Workshop & Giant Vases
      const built = buildRishtonPotteryWorkshopLandmark(mats);
      root.add(built.group);
      if (built.animate) anims.push(built.animate);
      break;
    }
    case 11: {
      // 12. So'x: Mountain Peaks & Waterfall
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
      const peaks: Array<[number, number, number, number]> = [
        [-6.2, -5.0, 5.2, 10.5],
        [0, -6.2, 6.4, 13.0],
        [6.4, -4.6, 5.0, 9.8],
        [-2.8, -2.5, 3.6, 6.2],
        [3.6, -2.2, 3.8, 6.6],
      ];
      peaks.forEach(([px, pz, r, h]) => {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
        peak.position.set(px, h / 2 - 0.3, pz);
        peak.castShadow = true;
        const cap = new THREE.Mesh(
          new THREE.ConeGeometry(r * 0.38, h * 0.36, 7),
          mats.white
        );
        cap.position.set(px, h * 0.81 - 0.3, pz);
        root.add(peak, cap);
      });
      const pool = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 4.9, 0.28, 28),
        mats.water
      );
      pool.position.set(0, 0.14, 3.2);
      const fallMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.35,
        roughness: 0.12,
      });
      const fall = new THREE.Mesh(new THREE.BoxGeometry(1.75, 5.8, 0.32), fallMat);
      fall.position.set(0, 2.9, -0.4);
      root.add(pool, fall);
      const droplets: THREE.Mesh[] = [];
      for (let i = 0; i < 8; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mats.white);
        d.position.set((i - 3.5) * 0.4, 0.5 + (i % 3) * 0.4, 0.3 + (i % 2) * 0.4);
        root.add(d);
        droplets.push(d);
      }
      anims.push((t) => {
        droplets.forEach((d, idx) => {
          const cycle = (t * 1.4 + idx * 0.37) % 1.4;
          d.position.y = 0.45 + cycle;
          d.scale.setScalar(0.6 + cycle * 0.55);
        });
      });
      break;
    }
    case 12: {
      // 13. Oltiariq: Vineyard Pergolas
      const grapePurple = new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.35 });
      const grapeGreen = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.35 });
      for (const px of [-4.5, 0, 4.5]) {
        for (const pz of [-4.5, 0, 4.5]) {
          addBox(root, 0.24, 3.8, 0.24, mats.wood, px, 1.9, pz);
        }
        addBox(root, 0.26, 0.26, 10.6, mats.wood, px, 3.85, 0);
      }
      for (let pz = -4.5; pz <= 4.5; pz += 1.5) {
        addBox(root, 10.4, 0.2, 0.2, mats.wood, 0, 3.98, pz);
      }
      addBox(root, 10.2, 0.45, 10.2, mats.leafPrimary, 0, 4.25, 0);
      // Instanced hanging grape berries
      const berryGeo = new THREE.SphereGeometry(0.26, 10, 10);
      const berries = new THREE.InstancedMesh(berryGeo, grapePurple, 24);
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      let idx = 0;
      for (let gx = -3.8; gx <= 3.8; gx += 1.9) {
        for (let gz = -3.6; gz <= 3.6; gz += 2.4) {
          if (idx >= 24) break;
          dummy.position.set(gx, 3.55, gz);
          dummy.scale.setScalar(1.0);
          dummy.updateMatrix();
          berries.setMatrixAt(idx, dummy.matrix);
          c.setHex(Math.round(gx + gz) % 2 === 0 ? 0x7e22ce : 0x84cc16);
          berries.setColorAt(idx, c);
          idx++;
        }
      }
      berries.instanceMatrix.needsUpdate = true;
      if (berries.instanceColor) berries.instanceColor.needsUpdate = true;
      root.add(berries);
      addBox(root, 1.5, 0.85, 1.2, mats.wood, -2.1, 0.42, 2.2);
      const pile = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), grapePurple);
      pile.position.set(-2.1, 0.95, 2.2);
      addBox(root, 1.5, 0.85, 1.2, mats.wood, 2.2, 0.42, 2.2);
      const pile2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), grapeGreen);
      pile2.position.set(2.2, 0.95, 2.2);
      root.add(pile, pile2);
      break;
    }
    case 13: {
      // 14. Qo'shtepa: Great Fergana Canal
      const canal = new THREE.Mesh(new THREE.BoxGeometry(34, 0.28, 7.6), mats.water);
      canal.position.set(0, 0.1, 0);
      root.add(canal);
      for (const dir of [-1, 1]) {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 2.2), mats.stone);
        bank.position.set(0, 0.55, dir * 4.5);
        bank.rotation.x = dir * -0.45;
        root.add(bank);
      }
      root.add(buildBridgeLandmark(mats, 4.0, 9.6));
      addBox(root, 1.4, 4.5, 1.4, mats.stone, -4.5, 2.2, -4.2);
      addBox(root, 1.4, 4.5, 1.4, mats.stone, -4.5, 2.2, 4.2);
      addBox(root, 1.6, 1.2, 9.8, mats.cobalt, -4.5, 4.2, 0);
      break;
    }
    case 14: {
      // 15. Yozyovon: Golden Sand Dunes
      const dunes: Array<[number, number, number, number, number]> = [
        [-6.5, -4.5, 7.5, 3.8, 5.2],
        [4.5, -5.0, 8.8, 4.5, 6.0],
        [-2.0, 1.2, 6.5, 2.6, 4.8],
        [7.5, 2.6, 6.0, 2.4, 4.2],
        [-8.0, 4.5, 5.5, 2.0, 4.0],
      ];
      dunes.forEach(([dx, dz, rx, ry, rz]) => {
        const dune = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mats.sand);
        dune.scale.set(rx, ry, rz);
        dune.position.set(dx, -0.8, dz);
        dune.receiveShadow = true;
        root.add(dune);
      });
      addBox(root, 0.25, 3.4, 0.25, mats.wood, 0.5, 1.7, 3.6);
      addBox(root, 2.4, 0.7, 0.16, mats.wood, 0.5, 2.9, 3.6, 0.15);
      break;
    }
    case 15: {
      // 16. Toshloq: Craftsmen Street
      addBox(root, 18, 0.14, 5.2, mats.stone, 0, 0.07, 1.2);
      const awnings = [0xb91c1c, 0x0284c7, 0xd97706, 0x0f766e];
      [-6.3, -2.1, 2.1, 6.3].forEach((sx, i) => {
        addBox(root, 3.6, 3.2, 3.2, mats.paxsa, sx, 1.6, -3.0);
        const awn = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.2, 2.2),
          new THREE.MeshStandardMaterial({ color: awnings[i], roughness: 0.7 })
        );
        awn.position.set(sx, 2.85, -0.7);
        awn.rotation.x = 0.35;
        awn.castShadow = true;
        root.add(awn);
        addBox(root, 2.6, 0.8, 0.8, mats.wood, sx, 0.4, -0.7);
        const craft = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.gold);
        craft.position.set(sx, 1.25, -0.7);
        root.add(craft);
      });
      break;
    }
    case 16: {
      // 17. Marg'ilon: Yodgorlik Silk Factory & Atlas Banners
      addBox(root, 10.6, 4.0, 5.8, mats.paxsa, 0, 2.0, -4.4);
      addBox(root, 11.2, 0.4, 6.4, mats.wood, 0, 4.15, -4.4);
      for (const cx of [-4.2, 0, 4.2]) {
        addBox(root, 0.26, 4.0, 0.26, mats.wood, cx, 2.0, -1.0);
      }
      const banners: THREE.Mesh[] = [];
      const colors = [0xe11d48, 0x0284c7, 0xf59e0b, 0x10b981, 0x9333ea];
      colors.forEach((col, i) => {
        const poleX = -6.0 + i * 3.0;
        addBox(root, 0.16, 6.2, 0.16, mats.wood, poleX, 3.1, 2.2);
        const clothMat =
          i % 2 === 0
            ? mats.atlas
            : new THREE.MeshStandardMaterial({
                color: col,
                side: THREE.DoubleSide,
                roughness: 0.55,
              });
        const cloth = new THREE.Mesh(
          new THREE.PlaneGeometry(1.55, 3.8, 4, 8),
          clothMat
        );
        cloth.position.set(poleX + 0.85, 4.1, 2.2);
        root.add(cloth);
        banners.push(cloth);
      });
      anims.push((t) => {
        banners.forEach((b, i) => {
          b.rotation.y = Math.sin(t * 2.2 + i * 0.9) * 0.28;
        });
      });
      break;
    }
    case 17: {
      // 18. Quva: Ancient Shahriston Fortress
      addBox(root, 12.6, 4.0, 1.8, mats.paxsa, 0, 2.0, -4.2);
      addBox(root, 1.8, 4.0, 9.6, mats.paxsa, -5.6, 2.0, -0.2);
      addBox(root, 1.8, 4.0, 9.6, mats.paxsa, 5.6, 2.0, -0.2);
      for (const [tx, tz] of [
        [-5.6, -4.2],
        [5.6, -4.2],
        [-5.6, 4.0],
        [5.6, 4.0],
      ]) {
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(1.45, 1.75, 5.6, 14),
          mats.paxsa
        );
        tower.position.set(tx, 2.8, tz);
        tower.castShadow = true;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(1.65, 1.5, 0.7, 14),
          mats.paxsa
        );
        cap.position.set(tx, 5.6, tz);
        root.add(tower, cap);
      }
      addBox(root, 4.4, 4.8, 1.9, mats.brick, 0, 2.4, 4.0);
      addBox(root, 2.2, 3.0, 2.1, mats.slateDark, 0, 1.5, 4.0);
      break;
    }
    case 18: {
      // 19. Quvasoy: Foothill Gardens
      addBox(root, 16, 1.1, 6.2, mats.leafPrimary, 0, 0.55, -5.0);
      addBox(root, 12, 1.2, 4.8, mats.leafSecondary, 0, 1.7, -6.2);
      const stream = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 22), mats.water);
      stream.position.set(0, 0.1, 2.0);
      root.add(stream);
      addBox(root, 4.0, 0.45, 4.0, mats.wood, 0, 2.55, -6.0);
      for (const gx of [-1.6, 1.6]) {
        for (const gz of [-7.6, -4.4]) {
          addBox(root, 0.2, 2.6, 0.2, mats.white, gx, 3.85, gz);
        }
      }
      const gazRoof = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 1.8, 4),
        mats.turquoise
      );
      gazRoof.rotation.y = Math.PI / 4;
      gazRoof.position.set(0, 5.95, -6.0);
      root.add(gazRoof);
      break;
    }
    case 19:
    default: {
      // 20. Farg'ona City: Al-Fergani Park & Giant 3D Chess Arena (instanced squares!)
      const boardFrame = addBox(root, 11.4, 0.5, 11.4, mats.gold, 0, 0.25, 0.8);
      boardFrame.receiveShadow = true;
      const sqGeo = new THREE.BoxGeometry(1.75, 0.14, 1.75);
      const lightMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
      const lightSquares = new THREE.InstancedMesh(sqGeo, lightMat, 18);
      const darkSquares = new THREE.InstancedMesh(sqGeo, darkMat, 18);
      const dummy = new THREE.Object3D();
      let li = 0;
      let di = 0;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          dummy.position.set((c - 2.5) * 1.75, 0.55, 0.8 + (r - 2.5) * 1.75);
          dummy.updateMatrix();
          if ((r + c) % 2 === 0) lightSquares.setMatrixAt(li++, dummy.matrix);
          else darkSquares.setMatrixAt(di++, dummy.matrix);
        }
      }
      lightSquares.receiveShadow = true;
      darkSquares.receiveShadow = true;
      root.add(lightSquares, darkSquares);

      const addChessPiece = (x: number, z: number, white: boolean, tall: boolean) => {
        const mat = white ? mats.white : mats.slateDark;
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.68, 0.45, 14),
          mat
        );
        base.position.set(x, 0.85, z);
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.48, tall ? 1.85 : 1.15, 14),
          mat
        );
        body.position.set(x, tall ? 1.9 : 1.55, z);
        body.castShadow = true;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(tall ? 0.44 : 0.36, 12, 10),
          mat
        );
        head.position.set(x, tall ? 3.05 : 2.3, z);
        root.add(base, body, head);
        if (tall) {
          const crown = new THREE.Mesh(
            new THREE.TorusGeometry(0.32, 0.08, 8, 16),
            mats.gold
          );
          crown.position.set(x, 3.55, z);
          crown.rotation.x = Math.PI / 2;
          root.add(crown);
        }
      };
      addChessPiece(-2.6, 3.4, true, true);
      addChessPiece(0.85, 1.65, true, false);
      addChessPiece(2.6, -1.8, false, true);
      addChessPiece(-0.85, -0.05, false, false);

      addBox(root, 4.6, 1.4, 3.0, mats.stone, 0, 0.7, -7.8);
      const statue = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.55, 2.8, 12),
        mats.gold
      );
      statue.position.set(0, 2.8, -7.8);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), mats.gold);
      head.position.set(0, 4.55, -7.8);
      root.add(statue, head);
      break;
    }
  }

  return {
    group: root,
    disposableTextures,
    animate: (t) => anims.forEach((fn) => fn(t)),
  };
}
