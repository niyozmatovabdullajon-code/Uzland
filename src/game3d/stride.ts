import { MathUtils as M } from 'three';

const tau = 2 * Math.PI;
const thigh = 0.416,
  shin = 0.392;
const angle = (c: number) => Math.acos(M.clamp(c, -1, 1));

// Phase zero is heel strike; the opposite foot is half a cycle ahead.
// Units are metres. The planted ankle travels backwards at the root's speed.
export function stride(speed: number) {
  const run = M.smoothstep(speed, 1.9, 3.65);
  const length = M.lerp(
    0.98 + 0.216 * Math.min(speed, 1.77),
    Math.max(1.8, speed / (1.32 + 0.097 * Math.min(speed, 8))),
    run,
  );
  const stance = M.lerp(0.565, Math.min(0.39, 0.84 / length), run);
  return { length, stance, run };
}
export function leg(phase: number, side: number, speed: number, amount: number, backwards = false) {
  const { length, stance, run } = stride(speed);
  const p = (phase + (side < 0 ? 0.5 : 0)) % 1;
  const u = Math.min(1, p / stance),
    v = Math.max(0, (p - stance) / (1 - stance));
  const span = length * stance;
  const heel = span * (0.445 - 0.04 * run);
  const swing = Math.sin(v * Math.PI);
  // Smooth return through toe-off, knee lift and extension for heel strike.
  const arc = v * v * (3 - 2 * v);
  const overshoot = v * (1 - v) * (2 * v - 1) * Math.min(0.4, length * (1 - stance));
  const forward = amount * (heel - span * u + span * arc + overshoot) * (backwards ? -1 : 1);
  const roll =
    amount *
    ((0.52 + 0.37 * run) * M.smoothstep(u, 0.7, 1) * (1 - M.smoothstep(v, 0.06, 0.73)) -
      0.2 * (1 - M.smoothstep(u, 0, 0.19) + M.smoothstep(v, 0.68, 0.96))) *
    (backwards ? -0.42 : 1);
  const sole = 0.072 * Math.cos(roll) + Math.max(-0.09 * Math.sin(roll), 0.182 * Math.sin(roll));
  const height =
    sole + amount * swing * swing * (0.069 + run * 0.215) * (1 + 0.46 * Math.cos(v * Math.PI));
  const mid = 0.848 - 0.026 * Math.cos(2 * tau * (phase - 0.025));
  const sprint = 0.823 - 0.074 * Math.cos(2 * tau * (phase - stance * 0.5));
  const pelvis = M.lerp(0.878, M.lerp(mid, sprint, run), amount);
  const vertical = pelvis - height;
  const radius = Math.min(thigh + shin - 0.00005, Math.hypot(vertical, forward));
  const bend = angle((radius * radius - thigh * thigh - shin * shin) / (2 * thigh * shin));
  const pitch =
    -Math.atan2(forward, vertical) -
    angle((radius * radius + thigh * thigh - shin * shin) / (2 * thigh * radius));
  return { pitch, bend, ankle: roll - pitch - bend, pelvis };
}
