import * as THREE from 'three';
import { GameTextures } from './textures';

function makeStdMat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const clean: THREE.MeshStandardMaterialParameters = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) (clean as Record<string, unknown>)[k] = v;
  }
  return new THREE.MeshStandardMaterial(clean);
}

/**
 * Traditional Uzbek shaded teahouse ("Choyxona") with raised tapchan platform,
 * patterned Atlas mat, carved wood posts, samovar & teapot.
 */
export function createChoyxonaStall3D(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = makeStdMat({ map: textures.wood, bumpMap: textures.woodBump, bumpScale: 0.03, roughness: 0.78 });
  const roofMat = makeStdMat({ color: 0x0f766e, roughness: 0.65 });
  const atlasMat = makeStdMat({ map: textures.atlas, side: THREE.DoubleSide, roughness: 0.62 });
  const brassMat = makeStdMat({ color: 0xf59e0b, metalness: 0.85, roughness: 0.24 });
  const porcelainMat = makeStdMat({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });

  // Stone base pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 4.8), makeStdMat({ map: textures.concrete, roughness: 0.9 }));
  pad.position.y = 0.1;
  pad.receiveShadow = true;
  g.add(pad);

  // Raised wooden tapchan seating platform
  const tapchan = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.55, 3.0), woodMat);
  tapchan.position.set(0, 0.45, 0);
  tapchan.castShadow = true;
  tapchan.receiveShadow = true;
  g.add(tapchan);

  // Atlas woven carpet & bolster cushions (kurpacha / yostiq)
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 2.5), atlasMat);
  carpet.position.set(0, 0.76, 0);
  g.add(carpet);

  for (const bx of [-1.75, 1.75]) {
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 10), makeStdMat({ color: 0xb91c1c, roughness: 0.8 }));
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(bx, 0.96, 0);
    g.add(bolster);
  }

  // Low tea table (xon-taxta) + brass samovar + teapot
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 1.0), woodMat);
  table.position.set(0, 0.96, 0);
  g.add(table);

  const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.55, 12), brassMat);
  samovar.position.set(-0.35, 1.4, 0);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), porcelainMat);
  teapot.position.set(0.25, 1.24, 0.12);
  g.add(samovar, teapot);

  // Four wooden posts & shaded gable canopy
  for (const px of [-2.4, 2.4]) {
    for (const pz of [-1.6, 1.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), woodMat);
      post.position.set(px, 1.8, pz);
      post.castShadow = true;
      g.add(post);
    }
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 4.1), roofMat);
  canopy.position.set(0, 3.45, 0);
  canopy.castShadow = true;
  g.add(canopy);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.12, 4.25), brassMat);
  trim.position.set(0, 3.3, 0);
  g.add(trim);

  return g;
}

/**
 * Traditional bread & fruit stall ("Novvoyxona") with domed clay tandir oven,
 * stacked golden patir breads, and vibrant fruit crates under a striped awning.
 */
export function createNovvoyxonaStall3D(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = makeStdMat({ map: textures.wood, roughness: 0.8 });
  const clayMat = makeStdMat({ map: textures.paxsa, bumpMap: textures.paxsaBump, bumpScale: 0.06, color: 0xd99b66, roughness: 0.94 });
  const breadMat = makeStdMat({ color: 0xf59e0b, roughness: 0.72 });
  const awnMat = makeStdMat({ color: 0xb91c1c, roughness: 0.7 });
  const whiteMat = makeStdMat({ color: 0xfef3c7, roughness: 0.75 });

  // Clay tandir oven dome
  const tandirBase = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 2.0), clayMat);
  tandirBase.position.set(-1.5, 0.47, -0.3);
  tandirBase.castShadow = true;
  const tandirDome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), clayMat);
  tandirDome.position.set(-1.5, 0.95, -0.3);
  const fireGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 12),
    new THREE.MeshBasicMaterial({ color: 0xff6b00 })
  );
  fireGlow.position.set(-1.5, 1.3, 0.6);
  g.add(tandirBase, tandirDome, fireGlow);

  // Wooden display counter
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 1.3), woodMat);
  counter.position.set(1.2, 0.5, 0.2);
  counter.castShadow = true;
  g.add(counter);

  // Stacked round golden patir loaves
  for (let i = 0; i < 4; i++) {
    const loaf = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.1, 14), breadMat);
    loaf.position.set(0.3 + i * 0.55, 1.08 + (i % 2) * 0.08, 0.2);
    g.add(loaf);
  }

  // Colorful melons & pomegranates crates
  const melonMat = makeStdMat({ color: 0x16a34a, roughness: 0.6 });
  const pomMat = makeStdMat({ color: 0xdc2626, roughness: 0.5 });
  for (let m = 0; m < 3; m++) {
    const melon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), m === 2 ? pomMat : melonMat);
    melon.position.set(2.3 + (m % 2) * 0.35, 1.2, 0.0 + m * 0.15);
    g.add(melon);
  }

  // Posts & slanted red-cream awning
  for (const px of [-2.4, 2.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 8), woodMat);
    post.position.set(px, 1.4, -0.9);
    g.add(post);
    const fpost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 8), woodMat);
    fpost.position.set(px, 1.2, 0.9);
    g.add(fpost);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 2.5), awnMat);
  awning.position.set(0.2, 2.68, 0);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.82, 0.15, 0.5), whiteMat);
  stripe.position.set(0.2, 2.68, 0.15);
  stripe.rotation.x = 0.22;
  g.add(stripe);

  return g;
}

/**
 * Composite moving Uzbek sedan car (inspired by classic white/cobalt/red street cars).
 */
export function createMovingUzbekCar3D(bodyColorHex = 0xf8fafc): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = makeStdMat({ color: bodyColorHex, roughness: 0.28, metalness: 0.45 });
  const glassMat = makeStdMat({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });
  const tireMat = makeStdMat({ color: 0x111827, roughness: 0.88 });
  const rimMat = makeStdMat({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 4.1), bodyMat);
  chassis.position.y = 0.68;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 2.15), bodyMat);
  cabin.position.set(0, 1.28, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.46, 2.22), glassMat);
  windshield.position.set(0, 1.26, -0.15);
  g.add(windshield);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
  for (const [wx, wz] of [[-0.95, 1.25], [0.95, 1.25], [-0.95, -1.25], [0.95, -1.25]]) {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.36, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.36, wz);
    g.add(tire, rim);
  }

  // Headlights & taillights
  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), lightMat);
    hl.position.set(lx, 0.72, 2.06);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailMat);
    tl.position.set(lx, 0.72, -2.06);
    g.add(hl, tl);
  }

  return g;
}

/**
 * Arched Navbahor Canal Bridge crossing the road with flowing turquoise water & stone rails.
 */
export function createCanalBridge3D(textures: GameTextures, width = 13.5, span = 12): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = makeStdMat({ map: textures.concrete, bumpMap: textures.concreteBump, bumpScale: 0.04, color: 0xe2e8f0, roughness: 0.85 });
  const woodMat = makeStdMat({ map: textures.wood, roughness: 0.78 });
  const waterMat = makeStdMat({ map: textures.water, color: 0x0ea5e9, roughness: 0.14, metalness: 0.25 });

  // Flowing canal perpendicular to road
  const water = new THREE.Mesh(new THREE.BoxGeometry(58, 0.22, span - 1.5), waterMat);
  water.position.set(0, -0.05, 0);
  g.add(water);

  // Road bridge deck slightly raised
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.28, span), stoneMat);
  deck.position.set(0, 0.14, 0);
  deck.receiveShadow = true;
  g.add(deck);

  // Decorative stone parapets & wooden rails
  for (const sx of [-width / 2 + 0.35, width / 2 - 0.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, span), stoneMat);
    rail.position.set(sx, 0.72, 0);
    rail.castShadow = true;
    g.add(rail);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, span + 0.2), woodMat);
    cap.position.set(sx, 1.28, 0);
    g.add(cap);
    for (const pz of [-span / 2 + 0.6, 0, span / 2 - 0.6]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.65, 0.65), stoneMat);
      pillar.position.set(sx, 0.9, pz);
      pillar.castShadow = true;
      g.add(pillar);
    }
  }

  return g;
}
