import * as T from 'three';
import type { Shapes } from './shapes';
export function kitchen(scene: T.Scene, s: Shapes) {
  const pot = new T.Group();
  scene.add(pot);
  pot.position.set(4.94, 1, 2.62);
  const { part, ball, drum, box } = s;
  part(pot, drum, '#342b26', 0, 0.09, 0, 0.73, 0.18, 0.73);
  part(pot, ball, '#282835', 0, 0.37, 0, 0.92, 0.45, 0.92);
  part(pot, drum, '#ae8957', 0, 0.52, 0, 0.81, 0.06, 0.81);
  for (const side of [-1, 1]) part(pot, box, '#242327', side * 0.46, 0.43, 0, 0.24, 0.07, 0.1);
  s.batch(pot);
  const foods = [0, 1, 2].map((dish) =>
    [0, 1, 2].map((stage) => {
      const layer = new T.Group();
      scene.add(layer);
      const colors = [
        ['#84432a', '#ee8022', '#ffe6a4'],
        ['#bf7d39', '#e3a458', '#40291b'],
        ['#954428', '#e9ae52', '#71a33f'],
      ];
      const count = dish === 1 ? (stage === 2 ? 50 : 3) : stage === 2 ? 85 : 21;
      for (let i = 0; i < count; i++) {
        const a = i * 2.4,
          r = 0.298 * Math.sqrt(i / count);
        const grain = stage === 2;
        const size = grain ? 0.031 : dish === 1 ? 0.294 : 0.115;
        const geo = dish === 1 && !grain ? new T.CylinderGeometry(0.042, 0.16, 0.09, 3) : ball;
        const p = part(
          layer,
          geo,
          colors[dish][stage],
          4.94 + Math.cos(a) * r,
          1.57 + stage * 0.047 + 0.05 * (1 - r * 3),
          2.62 + Math.sin(a) * r,
          dish === 0 && stage === 1 ? 0.043 : size,
          grain ? 0.016 : size * 0.64,
          size * (grain ? 1.45 : 1.25),
        );
        if (dish === 1 && !grain) p.scale.setScalar(1);
        p.rotation.y = a;
      }
      s.batch(layer);
      return layer;
    }),
  );
  const puff = document.createElement('canvas');
  puff.width = puff.height = 64;
  const ctx = puff.getContext('2d')!,
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'white');
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(puff);
  const particles = Array.from({ length: 14 }, (_, i) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: i < 7 ? 0xffffff : 0xff8929,
        depthWrite: false,
        transparent: true,
      }),
    );
    pot.add(sprite);
    return sprite;
  });
  return (t: number, dish: number, step: number) => {
    foods.forEach((layers, j) => layers.forEach((l, k) => (l.visible = j === dish && k < step)));
    particles.forEach((p, i) => {
      const steam = i < 7,
        f = (t * (steam ? 0.53 : 1.4) + i * 0.348) % 1;
      p.position.set(
        Math.sin(i * 32 + f) * (0.18 + f * 0.14),
        steam ? 0.6 + f * 0.97 : 0.16 + f * 0.39,
        steam ? 0.02 : 0.38,
      );
      p.scale.setScalar(steam ? 0.21 + 0.51 * f : 0.058 * (1 - f));
      p.material.opacity = (1 - f) * (steam ? (step === 3 ? 0.52 : 0.21) : 1);
    });
  };
}
