import { wovenBand } from './needlework.ts';
import { leg, stride } from './stride.ts';
import * as T from 'three';
import type { GameTextures } from './textures';
import type { Gender, Outfit } from '../game/types';

const down = new T.Vector3(0, -1, 0);
type Ring = [number, number, number, number?];
// Elliptical cross sections with adjustable depth define the jaw, cheeks, fabrics and limbs.
function contour(rings: Ring[]) {
  const v: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  const n = 24;
  rings.forEach(([y, w, d, z = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * Math.PI * 2;
      v.push(w * Math.sin(a), y, z + d * Math.cos(a));
      uv.push(i / n, j / (rings.length - 1));
      const k = j * (n + 1) + i;
      if (j && i) faces.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
export function traveler(tx: GameTextures, elder = false) {
  const root = new T.Group();
  const mat = (color: string, map: T.Texture | null = null) =>
    new T.MeshStandardMaterial({ color, map, roughness: 0.79, side: T.DoubleSide });
  const skin = mat(elder ? '#c8906b' : '#dca17b'),
    hair = mat(elder ? '#79726e' : '#241a18'),
    lip = mat('#984c42'),
    ivory = mat('#f3e4ca'),
    gold = mat('#e3ad55'),
    dark = mat('#291d1a'),
    pants = mat('#35475b', tx.jeans),
    coat = mat(elder ? '#783048' : '#176477'),
    scarf = mat('#f6ead9'),
    shoes = mat('#3b2b25');
  const sash = wovenBand(17),
    cuff = wovenBand(9);
  const sphere = new T.SphereGeometry(1, 16, 12);
  function joint(p: T.Object3D, x: number, y: number, z: number) {
    const g = new T.Group();
    p.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function mesh(p: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  }
  function oval(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) {
    const o = mesh(p, sphere, m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function line(p: T.Object3D, m: T.Material, r: number, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
    return mesh(p, new T.TubeGeometry(path, 12, r, 6, false), m);
  }
  const contactShadow = mesh(
    root,
    new T.PlaneGeometry(1.06, 1.06),
    new T.MeshBasicMaterial({
      map: tx.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
    0,
    0.012,
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;
  const pelvis = joint(root, 0, 0.88, 0),
    body = joint(pelvis, 0, 0, 0);
  mesh(
    body,
    contour([
      [-0.071, 0.21, 0.155],
      [0.015, 0.18, 0.13],
      [0.17, 0.15, 0.11],
      [0.32, 0.176, 0.124],
      [0.444, 0.204, 0.116],
      [0.493, 0.156, 0.085],
      [0.53, 0.07, 0.065],
    ]),
    coat,
  );
  if (!elder) {
    mesh(
      body,
      contour([
        [-0.082, 0.214, 0.159],
        [-0.048, 0.21, 0.154],
      ]),
      sash,
    );
    mesh(
      body,
      contour([
        [0.49, 0.089, 0.082],
        [0.542, 0.078, 0.074],
      ]),
      cuff,
    );
    for (const side of [-1, 1]) {
      line(
        body,
        gold,
        0.0036,
        [side * 0.046, 0.105, 0.131],
        [side * 0.047, 0.23, 0.115],
        [side * 0.058, 0.356, 0.121],
        [side * 0.084, 0.44, 0.109],
        [side * 0.074, 0.5, 0.06],
      );
      line(
        body,
        gold,
        0.003,
        [side * 0.136, 0.108, -0.084],
        [side * 0.114, 0.262, -0.086],
        [side * 0.15, 0.412, -0.084],
        [side * 0.15, 0.465, -0.064],
      );
    }
  }
  if (elder) {
    mesh(
      body,
      contour([
        [-0.81, 0.267, 0.238],
        [-0.48, 0.25, 0.2],
        [-0.12, 0.223, 0.177],
        [0.11, 0.185, 0.135],
        [0.26, 0.17, 0.118],
      ]),
      coat,
    );
    mesh(
      body,
      contour([
        [-0.78, 0.27, 0.243],
        [-0.764, 0.27, 0.242],
      ]),
      gold,
    );
  }
  mesh(
    body,
    contour([
      [0.038, 0.19, 0.137],
      [0.104, 0.181, 0.131],
    ]),
    elder ? ivory : sash,
  );
  line(body, gold, 0.006, [0, 0.1, 0.127], [0, 0.29, 0.128], [0, 0.45, 0.119]);
  for (const side of [-1, 1])
    line(body, ivory, 0.01, [0, 0.35, 0.126], [side * 0.073, 0.457, 0.101], [side * 0.071, 0.515, 0.03]);
  oval(body, skin, 0, 0.54, 0, 0.067, 0.093, 0.06);
  const head = joint(body, 0, 0.618, 0.006);
  mesh(
    head,
    contour([
      [-0.072, 0.014, 0.025, 0.064],
      [-0.059, 0.059, 0.069, 0.035],
      [-0.028, 0.087, 0.092, 0.011],
      [0.02, 0.101, 0.109, 0.003],
      [0.06, 0.108, 0.114],
      [0.092, 0.105, 0.108],
      [0.15, 0.106, 0.11, -0.006],
      [0.194, 0.098, 0.098, -0.012],
      [0.225, 0.067, 0.069, -0.013],
      [0.243, 0.001, 0.001],
    ]),
    skin,
  );
  const eyes = joint(head, 0, 0.069, 0);
  const braids = joint(head, 0, 0, 0);
  for (const side of [-1, 1]) {
    oval(head, skin, side * 0.105, 0.044, -0.002, 0.02, 0.036, 0.017);
    oval(eyes, ivory, side * 0.043, 0, 0.101, 0.023, 0.009, 0.008);
    oval(eyes, dark, side * 0.041, 0, 0.109, 0.0085, 0.009, 0.004);
    oval(eyes, ivory, side * 0.041 + 0.002, 0.003, 0.113, 0.002, 0.002, 0.001);
    line(
      head,
      hair,
      0.0049,
      [side * 0.018, 0.091, 0.11],
      [side * 0.048, 0.098, 0.101],
      [side * 0.074, 0.091, 0.079],
    );
    line(
      head,
      dark,
      0.0018,
      [side * 0.02, 0.069, 0.107],
      [side * 0.042, 0.077, 0.108],
      [side * 0.066, 0.069, 0.09],
    );
    if (elder) {
      line(
        head,
        lip,
        0.001,
        [side * 0.023, 0.014, 0.114],
        [side * 0.035, -0.004, 0.108],
        [side * 0.041, -0.023, 0.096],
      );
      oval(head, gold, side * 0.11, 0.003, 0.004, 0.009, 0.019, 0.01);
    }
    for (let i = 0; i < 10; i++)
      oval(
        braids,
        hair,
        side * (0.091 + 0.009 * Math.sin(i * 3)),
        0.035 - i * 0.038,
        -0.081,
        0.026,
        0.036,
        0.032,
      );
  }
  oval(head, skin, 0, 0.041, 0.109, 0.014, 0.044, 0.017).rotation.x = -0.21;
  oval(head, skin, 0, 0.013, 0.122, 0.019, 0.013, 0.014);
  line(head, lip, 0.004, [-0.033, -0.008, 0.104], [0, -0.016, 0.112], [0.033, -0.008, 0.104]);
  oval(head, hair, 0, 0.127, -0.039, 0.112, 0.124, 0.103);
  if (elder) {
    oval(head, scarf, 0, 0.133, -0.045, 0.138, 0.139, 0.133);
    for (const side of [-1, 1]) {
      line(
        head,
        scarf,
        0.035,
        [side * 0.012, 0.187, 0.09],
        [side * 0.078, 0.155, 0.074],
        [side * 0.122, 0.034, 0.014],
        [side * 0.089, -0.08, 0.072],
        [0, -0.109, 0.116],
      );
      line(
        head,
        gold,
        0.003,
        [0, 0.169, 0.121],
        [side * 0.074, 0.142, 0.109],
        [side * 0.106, 0.07, 0.067],
      );
    }
    oval(body, scarf, 0, 0.459, 0.108, 0.058, 0.047, 0.043);
    oval(body, scarf, 0.047, 0.354, 0.128, 0.042, 0.123, 0.015).rotation.z = 0.31;
    mesh(
      body,
      contour([
        [0.16, 0.14, 0.038, -0.137],
        [0.428, 0.194, 0.068, -0.092],
        [0.683, 0.13, 0.076, -0.089],
      ]),
      scarf,
    );
  } else {
    mesh(
      head,
      contour([
        [0.15, 0.119, 0.131],
        [0.204, 0.123, 0.132],
        [0.233, 0.102, 0.116],
        [0.251, 0.006, 0.006],
      ]),
      mat('#ffffff', tx.doppi),
    );
    mesh(
      head,
      contour([
        [0.15, 0.121, 0.133],
        [0.157, 0.122, 0.134],
      ]),
      ivory,
    );
  }
  const badge = mesh(
    body,
    new T.CircleGeometry(0.041, 24),
    new T.MeshBasicMaterial(),
    0.085,
    0.326,
    0.113,
  );
  badge.visible = false;
  const limbs = [-1, 1].map((side) => {
    const hip = joint(pelvis, side * 0.079, 0, 0),
      knee = joint(hip, 0, -0.416, 0),
      ankle = joint(knee, 0, -0.392, 0);
    ankle.name = side < 0 ? 'right-ankle' : 'left-ankle';
    mesh(
      hip,
      contour([
        [-0.438, 0.064, 0.067],
        [-0.39, 0.073, 0.085],
        [-0.25, 0.076, 0.09],
        [-0.09, 0.084, 0.105],
        [0, 0.085, 0.098],
      ]),
      pants,
    );
    mesh(
      knee,
      contour([
        [-0.4, 0.055, 0.06],
        [-0.31, 0.06, 0.072],
        [-0.15, 0.069, 0.086, -0.008],
        [0, 0.067, 0.078],
        [0.037, 0.06, 0.061],
      ]),
      pants,
    );
    oval(ankle, shoes, 0, -0.013, 0.049, 0.072, 0.055, 0.142);
    oval(ankle, dark, 0, -0.049, 0.049, 0.073, 0.023, 0.144);
    line(ankle, shoes, 0.007, [-0.053, 0.016, 0.079], [0, 0.037, 0.09], [0.053, 0.016, 0.079]);
    const upper = joint(body, side * 0.198, 0.437, 0),
      lower = joint(upper, 0, -0.293, 0),
      hand = joint(lower, 0, -0.268, 0);
    oval(upper, coat, 0, -0.018, 0, 0.075, 0.077, 0.077);
    mesh(
      upper,
      contour([
        [-0.315, 0.052, 0.055],
        [-0.16, 0.068, 0.067],
        [0, 0.071, 0.079],
      ]),
      coat,
    );
    oval(lower, coat, 0, 0, 0, 0.058, 0.058, 0.059);
    mesh(
      lower,
      contour([
        [-0.256, 0.044, 0.042],
        [-0.08, 0.059, 0.061],
        [0, 0.053, 0.056],
      ]),
      coat,
    );
    mesh(
      lower,
      contour([
        [-0.266, 0.045, 0.043],
        [-0.228, 0.049, 0.049],
      ]),
      cuff,
    );
    oval(hand, skin, 0, -0.048, 0, 0.034, 0.066, 0.046);
    oval(hand, skin, -side * 0.022, -0.048, 0.036, 0.016, 0.04, 0.016).rotation.x = -0.4;
    for (let j = 0; j < 4; j++)
      oval(hand, skin, 0, -0.106, (j - 1.5) * 0.018, 0.014, 0.043 - Math.abs(1 - j) * 0.005, 0.01);
    hand.name = side < 0 ? 'right-palm' : 'left-palm';
    return { hip, knee, ankle, upper, lower, hand, side };
  });
  const torsoInverse = new T.Matrix4(),
    goal = new T.Quaternion();
  const a = new T.Vector3(),
    b = new T.Vector3(),
    axis = new T.Vector3(),
    bend = new T.Vector3(),
    elbow = new T.Vector3(),
    inv = new T.Quaternion();
  // Two-link inverse kinematics in torso space. The target is the palm, not the wrist.
  function reach(i: number, target: T.Vector3, weight: number) {
    const { upper, lower, side } = limbs[i];
    body.updateWorldMatrix(true, false);
    b.copy(target).applyMatrix4(torsoInverse.copy(body.matrixWorld).invert());
    a.copy(upper.position);
    axis.subVectors(b, a);
    const distance = T.MathUtils.clamp(axis.length(), 0.055, 0.62);
    axis.normalize();
    const along = (distance * distance + 0.293 ** 2 - 0.328 ** 2) / (2 * distance);
    bend.set(side, -0.68, -0.08);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    elbow
      .copy(a)
      .addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, 0.293 ** 2 - along ** 2)));
    const aim = goal.setFromUnitVectors(down, axis.subVectors(elbow, a).normalize());
    upper.quaternion.slerp(aim, weight);
    inv.copy(aim).invert();
    lower.quaternion.slerp(
      aim.setFromUnitVectors(down, axis.subVectors(b, elbow).normalize().applyQuaternion(inv)),
      weight,
    );
  }
  let phase = 0.22,
    pace = 0,
    filteredSpeed = 0;
  function pose(
    t: number,
    dt: number,
    speed = 0,
    jump = false,
    hide = false,
    hug = 0,
    wave = 0,
    backwards = false,
  ) {
    const ground = !jump && !hide;
    filteredSpeed = T.MathUtils.damp(filteredSpeed, Math.abs(speed), 18, dt);
    pace = T.MathUtils.damp(pace, ground ? T.MathUtils.smoothstep(speed, 0.03, 0.95) : 0, 19, dt);
    const { length, run } = stride(filteredSpeed);
    const old = phase;
    if (ground) phase = (phase + (dt * speed) / length) % 1;
    const strike = ground && pace > 0.42 && (phase < old || (old < 0.5 && phase >= 0.5));
    const cycle = phase * Math.PI * 2;
    const swing = Math.cos(cycle - 0.12) * pace * (backwards ? -1 : 1);
    const weight = Math.sin(cycle - 0.23) * pace;
    pelvis.position.x = 0.019 * weight * (1 - 0.53 * run);
    body.rotation.set(
      0.006 + 0.029 * pace + 0.17 * run + 0.32 * (hide ? 1 : 0) + 0.048 * hug,
      -swing * (0.092 + 0.045 * run),
      -0.018 * weight,
    );
    body.scale.y = 1 + 0.005 * Math.sin(t * 2.7);
    head.rotation.set(
      0.019 * Math.sin(2 * t) + 0.08 * hug - 0.12 * run,
      -0.06 * Math.sin(t * 1.6) * (1 - pace) + 0.23 * hug + 0.07 * swing,
      -0.16 * hug + 0.016 * weight,
    );
    eyes.scale.y = 1 - 0.96 * Math.pow(Math.max(0, Math.cos(t * 1.71 + (elder ? 1 : 0))), 280);
    braids.rotation.x = 0.09 * swing;
    for (const { side, hip, knee, ankle, upper, lower } of limbs) {
      const step = leg(phase, side, filteredSpeed, pace, backwards);
      pelvis.position.y = hide ? 0.54 : jump ? 0.88 : step.pelvis - 0.012 * hug;
      hip.rotation.x = hide ? -0.96 : jump ? side * 0.52 - 0.41 : step.pitch;
      knee.rotation.x = hide ? 1.89 : jump ? 0.86 : step.bend;
      ankle.rotation.x = ground ? step.ankle : -(hip.rotation.x + knee.rotation.x) * 0.88;
      // Weight transfers onto the supporting leg; keep feet on parallel tracks.
      hip.rotation.z = ground ? -0.022 * weight : 0;
      ankle.rotation.z = -hip.rotation.z;
      upper.rotation.set(
        0.105 + side * swing * (0.32 + 0.33 * run) - wave * 2.29 * (side < 0 ? 1 : 0),
        0,
        side * (0.108 + 0.064 * run + (side < 0 ? 0.51 * wave : 0)),
      );
      lower.rotation.set(
        -0.23 - 0.92 * run - 0.14 * pace + 0.085 * side * swing,
        0,
        side < 0 ? wave * (0.4 + 0.3 * Math.sin(t * 6)) : 0,
      );
    }
    return strike;
  }
  // Retarget the AI Studio walk to the current skeleton. The scene still owns
  // position and speed; other actions continue to use pose() and reach().
  let walkPhase = 0;
  function walk(scene: 'home' | 'village', speed: number, dt: number) {
    const home = scene === 'home';
    walkPhase += speed * dt * (home ? 2.8 : 1.95);
    const wave = Math.sin(walkPhase);
    const swing = wave * (home ? 0.45 : Math.min(0.82, speed * 0.11));
    const arms = swing * (home ? 0.75 : 0.9);
    pelvis.position.set(0, 0.88 + (home ? 0 : Math.abs(wave) * 0.06), 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    braids.rotation.x = 0;
    for (const { side, hip, knee, ankle, upper, lower } of limbs) {
      hip.rotation.set(-side * swing, 0, 0);
      upper.rotation.set(side * arms, 0, 0);
      lower.rotation.set(-0.28, 0, 0);
      knee.rotation.set(
        Math.max(0.02, Math.sin(walkPhase + (side < 0 ? 0 : Math.PI) - 0.4) * 0.46 + 0.16),
        0, 0
      );
      ankle.rotation.set(0, 0, 0);
    }
  }
  function updateAppearance(g: Gender, o: Outfit, boost: boolean, avatar: T.Texture | null) {
    braids.visible = !elder && g === 'girl';
    if (!elder) {
      coat.color.set(o === 'chopon' ? '#582951' : g === 'girl' ? '#903447' : '#125264');
      shoes.color.set(boost ? '#ac5321' : '#3b2b25');
    }
    badge.visible = !!avatar;
    if (badge.material instanceof T.MeshBasicMaterial && badge.material.map !== avatar) {
      badge.material.map = avatar;
      badge.material.needsUpdate = true;
    }
  }
  updateAppearance('boy', 'classic', false, null);
  pose(0, 0);
  return { root, contactShadow, pose, walk, reach, updateAppearance };
}
