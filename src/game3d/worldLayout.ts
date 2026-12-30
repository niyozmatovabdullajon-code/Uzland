export interface WallSegment {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  hasGate?: boolean;
}

export interface HidingSpot3D {
  id: number;
  x: number;
  z: number;
  kind: 'haystack' | 'tree' | 'wall_corner';
  radius: number;
  isAncient?: boolean;
}

export interface Obstacle3D {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'xum' | 'fence';
}

export interface Landmark3D {
  x: number;
  z: number;
  kind: 'pump' | 'tandoor';
  rotY: number;
}

export interface Collectible3D {
  id: number;
  x: number;
  y: number;
  z: number;
  kind: 'coin' | 'scroll';
  collected: boolean;
}

export const VILLAGE_HALF_W = 58;
export const PLAYER_START = { x: 0, z: 6 };
export const OQSOQOL_POS = { x: 3.5, z: -56 };
export const CHEST_POS = { x: 0, z: -410 };

// Shimmering 3D Ariq Canals spanning the full 4-way village width with 3 bridges (West, Center, East)
export const CANALS_3D = [
  { z: -28, depth: 3.4, bridges: [-45, 0, 45], bridgeWidth: 3.6 },
  { z: -86, depth: 3.6, bridges: [-45, 0, 45], bridgeWidth: 3.6 },
  { z: -172, depth: 3.6, bridges: [-45, 0, 45], bridgeWidth: 3.6 },
  { z: -260, depth: 3.8, bridges: [-45, 0, 45], bridgeWidth: 3.6 },
  { z: -346, depth: 3.6, bridges: [-45, 0, 45], bridgeWidth: 3.6 },
];

export const LANDMARKS_3D: Landmark3D[] = [
  { x: -8.5, z: -18, kind: 'pump', rotY: Math.PI / 3 },
  { x: 8.5, z: -42, kind: 'tandoor', rotY: -Math.PI / 3 },
  { x: -42, z: -116, kind: 'pump', rotY: Math.PI / 2 },
  { x: 42, z: -144, kind: 'tandoor', rotY: -Math.PI / 2 },
  { x: -8.5, z: -202, kind: 'tandoor', rotY: Math.PI / 3 },
  { x: 44, z: -232, kind: 'pump', rotY: -Math.PI / 2 },
  { x: -44, z: -290, kind: 'tandoor', rotY: Math.PI / 2 },
  { x: 8.5, z: -318, kind: 'pump', rotY: -Math.PI / 3 },
];

// Open 4-Way Interconnected Village Street Grid:
// North-South Avenues: West (x = -57..-33), Center (x = -11..+11), East (x = +33..+57)
// East-West Crossroads: z = 0, -56, -114, -172, -230, -288, -346, -406
const BLOCK_Z_CENTERS = [-28, -86, -143, -201, -259, -317, -375];

const COURTYARD_BLOCKS: WallSegment[] = BLOCK_Z_CENTERS.flatMap((cz, idx) => [
  // Left hovli compound between West Street and Center Avenue (x: -33 .. -11)
  { x: -22, z: cz, w: 22, h: 3.0, d: 28, hasGate: idx % 2 === 0 },
  // Right hovli compound between Center Avenue and East Street (x: +11 .. +33)
  { x: 22, z: cz, w: 22, h: 3.0, d: 28, hasGate: idx % 2 === 1 },
]);

export const WALL_SEGMENTS: WallSegment[] = [
  // Outer left & right perimeter paxsa walls (116m wide open 4-way village!)
  { x: -VILLAGE_HALF_W, z: -204, w: 1.6, h: 3.4, d: 444 },
  { x: VILLAGE_HALF_W, z: -204, w: 1.6, h: 3.4, d: 444 },
  // Starting courtyard south wall with Nursux Darvoza
  { x: 0, z: 16, w: 116, h: 3.4, d: 1.6, hasGate: true },
  // Interconnected Hovli Courtyard Blocks creating 4-way crossroads (N, S, E, W)
  ...COURTYARD_BLOCKS,
  // Guzar end plaza north wall
  { x: 0, z: -424, w: 116, h: 3.6, d: 1.6, hasGate: true },
];

// Abundant 3D Haystacks ("pichan g'arami"), Thick Mulberry Trees & Wall-Corner Nooks
// placed along EVERY street (West, Center, East) and EVERY 4-way crossroads!
export const HIDING_SPOTS_3D: HidingSpot3D[] = [
  // Starting & Phase 1 streets
  { id: 1, x: -7.5, z: -2, kind: 'tree', radius: 2.5 },
  { id: 2, x: 7.5, z: -12, kind: 'haystack', radius: 2.4 },
  { id: 3, x: -42, z: -16, kind: 'haystack', radius: 2.5 },
  { id: 4, x: 42, z: -18, kind: 'tree', radius: 2.5 },
  { id: 5, x: -8.5, z: -42, kind: 'haystack', radius: 2.4 },
  { id: 6, x: 6.2, z: -57, kind: 'tree', radius: 2.7, isAncient: true },
  { id: 7, x: -24, z: -55, kind: 'haystack', radius: 2.5 },
  { id: 8, x: 24, z: -57, kind: 'tree', radius: 2.5 },
  { id: 9, x: -45, z: -56, kind: 'tree', radius: 2.5 },
  { id: 10, x: 45, z: -56, kind: 'haystack', radius: 2.5 },

  // z = -72..-118 (Row 2 streets & crossroads)
  { id: 11, x: -7.5, z: -76, kind: 'haystack', radius: 2.5 },
  { id: 12, x: 7.5, z: -98, kind: 'tree', radius: 2.5 },
  { id: 13, x: -44, z: -96, kind: 'haystack', radius: 2.5 },
  { id: 14, x: 44, z: -96, kind: 'tree', radius: 2.5 },
  { id: 15, x: -22, z: -114, kind: 'tree', radius: 2.6 },
  { id: 16, x: 22, z: -114, kind: 'haystack', radius: 2.5 },
  { id: 17, x: -6.5, z: -116, kind: 'wall_corner', radius: 2.5 },

  // z = -130..-176 (Row 3 streets & crossroads)
  { id: 18, x: 7.2, z: -136, kind: 'haystack', radius: 2.5 },
  { id: 19, x: -7.5, z: -156, kind: 'tree', radius: 2.5 },
  { id: 20, x: -45, z: -144, kind: 'tree', radius: 2.5 },
  { id: 21, x: 45, z: -144, kind: 'haystack', radius: 2.5 },
  { id: 22, x: -23, z: -171, kind: 'haystack', radius: 2.5 },
  { id: 23, x: 23, z: -173, kind: 'tree', radius: 2.5 },
  { id: 24, x: -46, z: -172, kind: 'haystack', radius: 2.5 },
  { id: 25, x: 46, z: -172, kind: 'tree', radius: 2.5 },

  // z = -188..-234 (Row 4 streets & crossroads)
  { id: 26, x: -7.4, z: -196, kind: 'haystack', radius: 2.5 },
  { id: 27, x: 7.4, z: -214, kind: 'tree', radius: 2.5 },
  { id: 28, x: -44, z: -202, kind: 'haystack', radius: 2.5 },
  { id: 29, x: 44, z: -202, kind: 'tree', radius: 2.5 },
  { id: 30, x: -22, z: -230, kind: 'tree', radius: 2.6 },
  { id: 31, x: 22, z: -230, kind: 'haystack', radius: 2.5 },
  { id: 32, x: 6.8, z: -232, kind: 'wall_corner', radius: 2.5 },

  // z = -246..-292 (Row 5 streets & crossroads)
  { id: 33, x: -7.2, z: -252, kind: 'haystack', radius: 2.5 },
  { id: 34, x: 7.4, z: -272, kind: 'tree', radius: 2.5 },
  { id: 35, x: -45, z: -260, kind: 'tree', radius: 2.5 },
  { id: 36, x: 45, z: -260, kind: 'haystack', radius: 2.5 },
  { id: 37, x: -22, z: -288, kind: 'haystack', radius: 2.5 },
  { id: 38, x: 22, z: -288, kind: 'tree', radius: 2.6 },

  // z = -304..-350 (Row 6 streets & crossroads)
  { id: 39, x: -7.4, z: -312, kind: 'tree', radius: 2.5 },
  { id: 40, x: 7.4, z: -328, kind: 'haystack', radius: 2.5 },
  { id: 41, x: -44, z: -318, kind: 'haystack', radius: 2.5 },
  { id: 42, x: 44, z: -318, kind: 'tree', radius: 2.5 },
  { id: 43, x: -23, z: -345, kind: 'tree', radius: 2.6 },
  { id: 44, x: 23, z: -347, kind: 'haystack', radius: 2.5 },

  // z = -362..-406 (Final Guzar approach streets)
  { id: 45, x: -7.5, z: -372, kind: 'haystack', radius: 2.5 },
  { id: 46, x: 7.5, z: -386, kind: 'tree', radius: 2.5 },
  { id: 47, x: -45, z: -376, kind: 'tree', radius: 2.5 },
  { id: 48, x: 45, z: -376, kind: 'haystack', radius: 2.5 },
  { id: 49, x: -16, z: -402, kind: 'haystack', radius: 2.5 },
  { id: 50, x: 16, z: -402, kind: 'tree', radius: 2.5 },
];

export const OBSTACLES_3D: Obstacle3D[] = [
  { x: 2.5, z: -12, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -2.0, z: -43, w: 2.6, h: 0.9, d: 0.6, kind: 'fence' },
  { x: 1.5, z: -78, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -44, z: -108, w: 2.6, h: 0.9, d: 0.6, kind: 'fence' },
  { x: 44, z: -128, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: 2.0, z: -136, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -1.6, z: -162, w: 2.8, h: 0.9, d: 0.6, kind: 'fence' },
  { x: 1.8, z: -202, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -45, z: -220, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: 45, z: -242, w: 2.6, h: 0.9, d: 0.6, kind: 'fence' },
  { x: -2.0, z: -242, w: 2.8, h: 0.9, d: 0.6, kind: 'fence' },
  { x: 1.6, z: -276, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -1.8, z: -318, w: 2.8, h: 0.9, d: 0.6, kind: 'fence' },
  { x: 1.5, z: -362, w: 1.1, h: 1.0, d: 1.1, kind: 'xum' },
  { x: -1.5, z: -388, w: 2.8, h: 0.9, d: 0.6, kind: 'fence' },
];

export function createInitialCollectibles3D(): Collectible3D[] {
  return [
    { id: 1, x: 0, y: 1.1, z: -10, kind: 'coin', collected: false },
    { id: 2, x: 0, y: 1.25, z: -28, kind: 'coin', collected: false },
    { id: 3, x: -3.5, y: 1.1, z: -48, kind: 'scroll', collected: false },
    { id: 4, x: 0, y: 1.25, z: -86, kind: 'coin', collected: false },
    { id: 5, x: -45, y: 1.1, z: -114, kind: 'scroll', collected: false },
    { id: 6, x: 45, y: 1.1, z: -114, kind: 'coin', collected: false },
    { id: 7, x: 0, y: 1.25, z: -172, kind: 'coin', collected: false },
    { id: 8, x: -45, y: 1.25, z: -172, kind: 'coin', collected: false },
    { id: 9, x: 45, y: 1.25, z: -172, kind: 'scroll', collected: false },
    { id: 10, x: 0, y: 1.1, z: -230, kind: 'coin', collected: false },
    { id: 11, x: 0, y: 1.25, z: -260, kind: 'coin', collected: false },
    { id: 12, x: -45, y: 1.1, z: -288, kind: 'scroll', collected: false },
    { id: 13, x: 45, y: 1.1, z: -288, kind: 'coin', collected: false },
    { id: 14, x: 0, y: 1.25, z: -346, kind: 'coin', collected: false },
    { id: 15, x: 0, y: 1.1, z: -396, kind: 'coin', collected: false },
  ];
}

export function resolveWallCollisions(
  x: number,
  z: number,
  radius: number
): { x: number; z: number } {
  const maxX = VILLAGE_HALF_W - 1.2 - radius;
  let nx = Math.max(-maxX, Math.min(maxX, x));
  let nz = Math.max(-421.5, Math.min(14.2, z));

  for (const wall of WALL_SEGMENTS) {
    const halfW = wall.w / 2 + radius;
    const halfD = wall.d / 2 + radius;
    const dx = nx - wall.x;
    const dz = nz - wall.z;

    if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
      const overlapX = halfW - Math.abs(dx);
      const overlapZ = halfD - Math.abs(dz);
      if (overlapX < overlapZ) {
        nx += dx >= 0 ? overlapX : -overlapX;
      } else {
        nz += dz >= 0 ? overlapZ : -overlapZ;
      }
    }
  }
  return { x: nx, z: nz };
}
