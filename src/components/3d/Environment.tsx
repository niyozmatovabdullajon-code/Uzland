import * as THREE from 'three';
import { SEASON_THEMES, Season } from '../../data/districtsData';
import { GameTextures } from '../../game3d/textures';
import {
  createChoyxonaStall3D,
  createMovingUzbekCar3D,
  createNovvoyxonaStall3D,
} from '../../game3d/uzlandProps';
import { SharedMaterialPalette } from './disposal';

export interface EnvironmentRig {
  group: THREE.Group;
  animate: (t: number, dt: number) => void;
  disposableTextures: THREE.Texture[];
}

/**
 * Generates a gradient seasonal sky dome texture (zero external image files).
 */
function createSkyDomeTexture(topHex: number, horizonHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, `#${topHex.toString(16).padStart(6, '0')}`);
    grad.addColorStop(0.58, `#${horizonHex.toString(16).padStart(6, '0')}`);
    grad.addColorStop(1.0, '#92b8d4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Configures crisp seasonal sky background, fog, hemisphere fill, sunlight, and rim light.
 */
export function setupSeasonalLighting(
  scene: THREE.Scene,
  season: Season,
  isSoftwareGl: boolean
): {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
} {
  const theme = SEASON_THEMES[season];
  scene.background = new THREE.Color(theme.skyHorizonHex);
  scene.fog = new THREE.Fog(theme.fogHex, theme.fogNear, theme.fogFar);

  const hemi = new THREE.HemisphereLight(
    theme.hemiSkyHex,
    theme.hemiGroundHex,
    theme.hemiIntensity
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(theme.sunHex, theme.sunIntensity);
  sun.position.set(16, 26, 18);
  sun.castShadow = !isSoftwareGl;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x8ec2e6, 0.32);
  rim.position.set(-14, 12, -16);
  scene.add(rim);

  return { hemi, sun, rim };
}

/**
 * Builds instanced seasonal trees around the district perimeter (2 draw calls total).
 */
function createInstancedSeasonalTrees(
  mats: SharedMaterialPalette,
  season: Season
): THREE.Group {
  const g = new THREE.Group();
  const theme = SEASON_THEMES[season];
  const spots: Array<[number, number, number]> = [
    [-9.5, -5.5, 1.15],
    [9.8, -5.2, 1.1],
    [-11.8, -0.4, 0.95],
    [11.8, -0.2, 1.0],
    [-7.6, -9.8, 1.2],
    [7.8, -9.5, 1.18],
    [-11.2, 4.4, 0.9],
    [11.2, 4.2, 0.92],
  ];

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.85, 7);
  const crownGeo = new THREE.DodecahedronGeometry(1.12, 1);

  const trunks = new THREE.InstancedMesh(trunkGeo, mats.wood, spots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, mats.leafPrimary, spots.length);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();

  spots.forEach(([x, z, s], i) => {
    dummy.position.set(x, 0.92 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = i * 0.7;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.45 * s, z);
    dummy.scale.setScalar(s * (0.92 + (i % 3) * 0.08));
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    c.setHex(i % 2 === 0 ? theme.foliagePrimaryHex : theme.foliageSecondaryHex);
    crowns.setColorAt(i, c);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;

  g.add(trunks, crowns);
  return g;
}

/**
 * Seasonal weather particles (spring petals, summer golden motes, autumn leaves, winter snow).
 */
function createWeatherParticles(season: Season): {
  points: THREE.Points;
  animate: (t: number, dt: number) => void;
} {
  const theme = SEASON_THEMES[season];
  const count = theme.particleCount;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = 0.8 + Math.random() * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    speeds[i] =
      theme.weatherType === 'snow'
        ? 1.1 + Math.random() * 1.1
        : theme.weatherType === 'fireflies'
        ? 0.25 + Math.random() * 0.45
        : 0.75 + Math.random() * 0.85;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: theme.particleHex,
    size:
      theme.weatherType === 'leaves'
        ? 0.34
        : theme.weatherType === 'petals'
        ? 0.28
        : theme.weatherType === 'snow'
        ? 0.26
        : 0.22,
    transparent: true,
    opacity: theme.weatherType === 'fireflies' ? 0.8 : 0.9,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);

  const animate = (t: number, dt: number) => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      if (theme.weatherType === 'fireflies') {
        arr[ix + 1] += Math.sin(t * 2 + phases[i]) * dt * 0.45;
        arr[ix + 0] += Math.cos(t * 1.2 + phases[i]) * dt * 0.35;
      } else {
        arr[ix + 1] -= speeds[i] * dt;
        arr[ix + 0] += Math.sin(t * 1.3 + phases[i]) * dt * 0.7;
        arr[ix + 2] += Math.cos(t * 0.9 + phases[i]) * dt * 0.35;
        if (arr[ix + 1] < 0.2) {
          arr[ix + 1] = 13.5 + Math.random() * 2;
          arr[ix + 0] = (Math.random() - 0.5) * 34;
          arr[ix + 2] = (Math.random() - 0.5) * 34;
        }
      }
    }
    pos.needsUpdate = true;
  };

  return { points, animate };
}

/**
 * Builds the full lively seasonal district environment:
 * - Gradient sky dome
 * - Ground disk & outer ring road
 * - Instanced seasonal trees
 * - Seasonal weather particle system (petals / motes / leaves / snow)
 * - Choyxona teahouse & Novvoyxona stall
 * - Animated walking villagers in Uzbek doppi & chapan
 * - Moving Uzbek cars circling the outer district ring road
 */
export function buildDistrictEnvironment(
  stageIdx: number,
  season: Season,
  textures: GameTextures,
  mats: SharedMaterialPalette
): EnvironmentRig {
  const group = new THREE.Group();
  const theme = SEASON_THEMES[season];
  const anims: Array<(t: number, dt: number) => void> = [];
  const disposableTextures: THREE.Texture[] = [];

  // Seasonal sky dome
  const skyTex = createSkyDomeTexture(theme.skyTopHex, theme.skyHorizonHex);
  disposableTextures.push(skyTex);
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 18, 12),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  group.add(skyDome);

  // Ground disk & stone rim (desert sand for Yozyovon stage 15)
  const groundMat = stageIdx === 14 ? mats.sand : mats.grass;
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(18, 19, 1.2, 48), groundMat);
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  group.add(ground);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(18, 0.35, 10, 48), mats.stone);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.05;
  group.add(rim);

  // Outer asphalt ring road
  const ringRoad = new THREE.Mesh(new THREE.RingGeometry(14.0, 16.6, 48), mats.asphalt);
  ringRoad.rotation.x = -Math.PI / 2;
  ringRoad.position.y = 0.02;
  group.add(ringRoad);

  // Instanced seasonal trees (skip on desert Yozyovon)
  if (stageIdx !== 14) {
    group.add(createInstancedSeasonalTrees(mats, season));
  }

  // Seasonal weather particles
  const weather = createWeatherParticles(season);
  group.add(weather.points);
  anims.push((t, dt) => weather.animate(t, dt));

  // Traditional Choyxona teahouse + Novvoyxona stall
  const choy = createChoyxonaStall3D(textures);
  choy.scale.setScalar(0.66);
  choy.position.set(-10.8, 0, 7.6);
  choy.rotation.y = 0.65;
  group.add(choy);

  const novvoy = createNovvoyxonaStall3D(textures);
  novvoy.scale.setScalar(0.66);
  novvoy.position.set(10.8, 0, 7.6);
  novvoy.rotation.y = -0.65;
  group.add(novvoy);

  // Animated walking villagers in Uzbek doppi & chapan
  const villagerCols = [0x0f766e, 0x1e3a8a, 0x9f1239, 0xd97706];
  const robeGeo = new THREE.CylinderGeometry(0.28, 0.42, 1.35, 10);
  const headGeo = new THREE.SphereGeometry(0.26, 10, 10);
  const doppiGeo = new THREE.CylinderGeometry(0.22, 0.27, 0.18, 4);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });

  villagerCols.forEach((col, i) => {
    const v = new THREE.Group();
    const robe = new THREE.Mesh(
      robeGeo,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
    );
    robe.position.y = 0.85;
    robe.castShadow = true;
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.72;
    const doppi = new THREE.Mesh(doppiGeo, mats.slateDark);
    doppi.position.y = 1.98;
    doppi.rotation.y = Math.PI / 4;
    v.add(robe, head, doppi);
    group.add(v);

    const baseAng = (i * Math.PI) / 2 + 0.4;
    const rad = 11.4 + (i % 2) * 1.6;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.24 + i * 0.03);
    anims.push((t) => {
      const a = baseAng + t * speed;
      v.position.set(
        Math.cos(a) * rad,
        Math.abs(Math.sin(t * 6 + i)) * 0.09,
        Math.sin(a) * rad
      );
      v.rotation.y = -a + (speed > 0 ? 0 : Math.PI);
    });
  });

  // Moving Uzbek cars on the ring road
  const cars = [
    { mesh: createMovingUzbekCar3D(0xf8fafc), speed: 0.36, offset: 0 },
    { mesh: createMovingUzbekCar3D(0x0284c7), speed: -0.28, offset: Math.PI },
  ];
  cars.forEach((c) => {
    c.mesh.scale.setScalar(0.55);
    group.add(c.mesh);
    anims.push((t) => {
      const a = c.offset + t * c.speed;
      const r = c.speed > 0 ? 15.8 : 14.7;
      c.mesh.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
      c.mesh.rotation.y = -a + (c.speed > 0 ? Math.PI : 0);
    });
  });

  return {
    group,
    disposableTextures,
    animate: (t, dt) => anims.forEach((fn) => fn(t, dt)),
  };
}
