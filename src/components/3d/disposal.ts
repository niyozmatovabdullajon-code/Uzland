import * as THREE from 'three';
import { GameTextures } from '../../game3d/textures';
import { SEASON_THEMES, Season } from '../../data/districtsData';

export interface SharedMaterialPalette {
  grass: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  paxsa: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  atlas: THREE.MeshStandardMaterial;
  leafPrimary: THREE.MeshStandardMaterial;
  leafSecondary: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  turquoise: THREE.MeshStandardMaterial;
  cobalt: THREE.MeshStandardMaterial;
  white: THREE.MeshStandardMaterial;
  sand: THREE.MeshStandardMaterial;
  slateDark: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCleanStdMat(
  params: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial {
  const clean: THREE.MeshStandardMaterialParameters = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) {
      (clean as Record<string, unknown>)[k] = v;
    }
  }
  return new THREE.MeshStandardMaterial(clean);
}

/**
 * Shared PBR material library reused across landmarks, bridges, foliage, and stalls.
 * Calling `palette.dispose()` releases every GPU shader/material in one step when switching districts.
 */
export function createSharedMaterialPalette(
  textures: GameTextures,
  season: Season
): SharedMaterialPalette {
  const theme = SEASON_THEMES[season];
  const grass = makeCleanStdMat({
    map: textures.grass,
    color: theme.groundTintHex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const stone = makeCleanStdMat({
    map: textures.concrete,
    bumpMap: textures.concreteBump,
    bumpScale: 0.05,
    color: 0xe2e8f0,
    roughness: 0.86,
  });
  const paxsa = makeCleanStdMat({
    map: textures.paxsa,
    bumpMap: textures.paxsaBump,
    bumpScale: 0.08,
    roughness: 0.92,
  });
  const brick = makeCleanStdMat({
    map: textures.brickWall,
    bumpMap: textures.brickBump,
    bumpScale: 0.06,
    roughness: 0.85,
  });
  const wood = makeCleanStdMat({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.8,
  });
  const water = makeCleanStdMat({
    map: textures.water,
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.25,
  });
  const atlas = makeCleanStdMat({
    map: textures.atlas,
    side: THREE.DoubleSide,
    roughness: 0.62,
  });
  const leafPrimary = makeCleanStdMat({
    color: theme.foliagePrimaryHex,
    roughness: 0.84,
  });
  const leafSecondary = makeCleanStdMat({
    color: theme.foliageSecondaryHex,
    roughness: 0.82,
  });
  const gold = makeCleanStdMat({
    color: 0xf59e0b,
    roughness: 0.26,
    metalness: 0.85,
    emissive: 0x92400e,
    emissiveIntensity: 0.22,
  });
  const turquoise = makeCleanStdMat({
    color: 0x06b6d4,
    roughness: 0.22,
    metalness: 0.22,
  });
  const cobalt = makeCleanStdMat({
    color: 0x1d4ed8,
    roughness: 0.2,
    metalness: 0.16,
  });
  const white = makeCleanStdMat({
    color: 0xf8fafc,
    roughness: 0.7,
  });
  const sand = makeCleanStdMat({
    color: 0xe5b869,
    roughness: 0.95,
  });
  const slateDark = makeCleanStdMat({
    color: 0x0f172a,
    roughness: 0.85,
  });
  const asphalt = makeCleanStdMat({
    color: 0x334155,
    roughness: 0.9,
  });
  const terracotta = makeCleanStdMat({
    color: 0xb45309,
    roughness: 0.75,
  });

  const all = [
    grass,
    stone,
    paxsa,
    brick,
    wood,
    water,
    atlas,
    leafPrimary,
    leafSecondary,
    gold,
    turquoise,
    cobalt,
    white,
    sand,
    slateDark,
    asphalt,
    terracotta,
  ];

  return {
    grass,
    stone,
    paxsa,
    brick,
    wood,
    water,
    atlas,
    leafPrimary,
    leafSecondary,
    gold,
    turquoise,
    cobalt,
    white,
    sand,
    slateDark,
    asphalt,
    terracotta,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

/**
 * Recursively disposes geometries, materials, and unique owned textures on an Object3D subtree.
 * Safe for Meshes, InstancedMeshes, Points, Lines, and Groups.
 */
export function disposeObject3D(
  root: THREE.Object3D,
  options?: { skipMaterials?: Set<THREE.Material> }
): void {
  const skip = options?.skipMaterials;
  const disposedGeoms = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();

  root.traverse((obj) => {
    const anyObj = obj as THREE.Mesh & THREE.Points & THREE.Line & THREE.InstancedMesh;
    if (anyObj.geometry && !disposedGeoms.has(anyObj.geometry)) {
      disposedGeoms.add(anyObj.geometry);
      anyObj.geometry.dispose();
    }
    if (anyObj.isInstancedMesh) {
      anyObj.dispose();
    }
    const mat = anyObj.material;
    if (!mat) return;
    const mats = Array.isArray(mat) ? mat : [mat];
    for (const m of mats) {
      if (skip?.has(m) || disposedMats.has(m)) continue;
      disposedMats.add(m);
      m.dispose();
    }
  });
}
