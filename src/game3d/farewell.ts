import { MathUtils } from 'three';
export const gateZ = -9.6;
// A short acceleration and braking interval keeps the middle of a walk at constant speed.
function ramp(u: number) {
  const x = MathUtils.clamp(u, 0, 1);
  return x < 0.2 ? (x * x) / 0.32 : x > 0.8 ? 1 - (1 - x) ** 2 / 0.32 : (x - 0.1) / 0.8;
}
export function farewell(t: number) {
  const ease = (a: number, b: number) => MathUtils.smoothstep(t, a, b);
  const walk = ramp((t - 0.5) / 2.1),
    hug = ease(1.68, 2.84) * (1 - ease(4.32, 5.15)),
    stepBack = ease(4.93, 5.72);
  const leave = ease(5.77, 7.21),
    approach = ramp((t - 5.89) / 6.47);
  const reach = ease(12.02, 12.8) * (1 - ease(13.76, 14.08));
  const angle = 1.42 * ease(12.89, 14.59);
  const handleX = -2 + 1.75 * Math.cos(angle) + 0.14 * Math.sin(angle);
  const handleZ = gateZ - 1.75 * Math.sin(angle) + 0.14 * Math.cos(angle);
  const follow = ease(13.76, 14.53),
    exit = ramp((t - 14.05) / 2.15);
  const x = 0.33 * walk - 0.54 * leave - 0.31 * ease(7.2, 9.4) - 0.31 * ease(13.17, 14.36);
  const z =
    5.47 -
    2.57 * walk -
    0.068 * hug +
    0.38 * stepBack -
    12.18 * approach +
    (handleZ - gateZ - 0.14) * (1 - follow) -
    1.62 * follow -
    2.45 * exit;
  return {
    x,
    z,
    angle,
    handleX,
    handleZ,
    reach,
    hug,
    yaw:
      Math.PI +
      0.46 * leave -
      0.46 * ease(7.22, 8.48) +
      0.56 * ease(13.1, 13.94) * (1 - ease(13.94, 14.73)),
    turn: -1.53 * ease(5.73, 6.55) - 1.53 * ease(6.55, 7.7),
  };
}
