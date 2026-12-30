export type Target = [number, number];
export const stops: Target[] = [
  [0, -8.6],
  [3.28, 2.6],
  [-5.5, 6],
];
export function zoneAt(x: number, z: number) {
  if (z < -7.5 && Math.abs(x) < 3.1) return 'gate';
  return Math.hypot(x - 4.9, z - 2.62) < 2.65 ? 'cook' : '';
}
const blocked = (x: number, z: number) => x >= 3.6 && z >= -0.9 && z <= 4;
export function travel(
  p: { x: number; z: number },
  input: { x: number; z: number; target: Target | null },
  dt: number,
) {
  let { x: dx, z: dz, target } = input;
  if (target) {
    dx = target[0] - p.x;
    dz = target[1] - p.z;
    if (Math.hypot(dx, dz) < 0.12) {
      input.target = null;
      return null;
    }
    // Route around the market counter via the central avenue.
    if (p.x >= 3.6 && ((p.z > 4 && target[1] <= 4) || (p.z < -0.9 && target[1] >= -0.9))) {
      dx = 3.35 - p.x;
      dz = 0;
    }
  }
  const length = Math.hypot(dx, dz);
  if (length < 0.08) return null;
  const distance = Math.min(4.45 * dt, target ? length : Infinity);
  const x = Math.min(7.9, Math.max(-5.85, p.x + (distance * dx) / length));
  const z = Math.min(12, Math.max(-9.35, p.z + (distance * dz) / length));
  if (!blocked(x, p.z)) p.x = x;
  if (!blocked(p.x, z)) p.z = z;
  return Math.atan2(dx, dz);
}
