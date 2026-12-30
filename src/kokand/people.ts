import * as T from 'three';
import type { Shapes } from './shapes';
export function people(scene: T.Scene, s: Shapes, girl: boolean, chopon: boolean) {
  const crowd = new T.Group();
  scene.add(crowd);
  const { part, ball, drum, box } = s;
  function citizen(x: number, z: number, coat: string, role: string, size = 1) {
    const root = new T.Group(),
      body = new T.Group();
    crowd.add(root);
    root.add(body);
    root.position.set(x, 0, z);
    root.scale.setScalar(size);
    const skin = '#be805a',
      hair = '#292027',
      trim = '#e6b352',
      chef = role === 'chef',
      elder = role === 'elder';
    part(body, drum, coat, 0, 0.91, 0, 0.53, 0.72, 0.37);
    part(body, ball, coat, 0, 1.22, 0, 0.62, 0.23, 0.39);
    part(body, drum, trim, 0, 0.91, 0, 0.55, 0.07, 0.39);
    part(body, box, trim, 0, 1.12, 0.183, 0.027, 0.36, 0.02);
    part(body, ball, skin, 0, 1.49, 0, 0.4, 0.47, 0.39);
    part(body, ball, hair, 0, 1.54, -0.068, 0.415, 0.4, 0.33);
    part(body, drum, chef ? '#fff6da' : hair, 0, 1.7, 0, 0.43, chef ? 0.24 : 0.13, 0.41);
    part(body, drum, chef ? '#eee1b9' : '#efe8d4', 0, 1.65, 0, 0.435, 0.032, 0.415);
    if (elder) part(body, ball, '#eee4cf', 0, 1.32, 0.12, 0.32, 0.32, 0.19);
    if (role === 'girl')
      for (const side of [-1, 1]) part(body, ball, hair, side * 0.13, 1.26, -0.18, 0.105, 0.66, 0.12);
    const legs: T.Group[] = [],
      arms: T.Group[] = [];
    for (const side of [-1, 1]) {
      part(body, ball, hair, side * 0.076, 1.51, 0.18, 0.043, 0.045, 0.032);
      const leg = new T.Group(),
        arm = new T.Group();
      root.add(leg);
      body.add(arm);
      legs.push(leg);
      arms.push(arm);
      leg.position.set(side * 0.128, 0.72, 0);
      arm.position.set(side * 0.304, 1.21, 0);
      part(leg, drum, '#25323e', 0, -0.325, 0, 0.2, 0.65, 0.21);
      part(leg, ball, '#482d22', 0, -0.64, 0.045, 0.22, 0.16, 0.34);
      part(arm, drum, coat, 0, -0.23, 0, 0.17, 0.5, 0.18);
      part(arm, drum, trim, 0, -0.455, 0, 0.18, 0.05, 0.185);
      part(arm, ball, skin, 0, -0.54, 0, 0.14, 0.18, 0.155);
    }
    function move(t: number, walk: number, gesture = 0) {
      body.position.y = 0.012 * Math.sin(t * 2.5 + x) + 0.03 * Math.abs(walk);
      legs[0].rotation.x = walk;
      legs[1].rotation.x = -walk;
      arms[0].rotation.x = -walk - gesture;
      arms[1].rotation.x = walk;
      arms[0].rotation.z = gesture * 0.54;
      body.rotation.y = 0.09 * Math.sin(t * 2 + x);
    }
    return { root, move };
  }
  const player = citizen(0, 10, chopon ? '#683977' : '#156581', girl ? 'girl' : 'hero');
  const vendor = citizen(4.9, 1.6, '#f3dfbb', 'chef'),
    elder = citizen(-3.6, -3, '#3a5362', 'elder'),
    friend = citizen(-4.6, -2.4, '#8e3837', 'friend');
  elder.root.rotation.y = -1;
  friend.root.rotation.y = 2;
  vendor.root.rotation.y = -0.8;
  const walkers = [
    citizen(-3, 0, '#bf532b', 'child', 0.68),
    citizen(3, 0, '#207866', 'girl'),
    citizen(-5, 0, '#ce8b32', 'man'),
  ];
  const flush = s.batch(crowd, true);
  return {
    player,
    animate(t: number, step: number) {
      player.move(t, step);
      vendor.move(t, 0, 1 + 0.34 * Math.sin(t * 3));
      elder.move(t, 0, 0.6 + 0.52 * Math.sin(t * 2));
      friend.move(t, 0, 0.45 - 0.4 * Math.sin(t * 2));
      walkers.forEach((w, i) => {
        const a = t * (0.21 + i * 0.025) + i * 2;
        w.root.position.z = 2 + 7 * Math.sin(a);
        w.root.rotation.y = Math.atan2(0.05, Math.cos(a));
        w.move(
          t,
          0.48 * Math.sin(28 * a) * Math.abs(Math.cos(a)),
          i === 0 ? Math.max(0, Math.sin(t * 0.9)) * 2.4 : 0,
        );
      });
      flush();
    },
  };
}
