import * as T from 'three';
import type { Shapes } from './shapes';

export function architecture(scene: T.Scene, s: Shapes, fail: () => void) {
  const { box, ball, drum, part, leaf } = s;
  const town = new T.Group(),
    grove = new T.Group();
  scene.add(town, grove);
  let seed = 957;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const loader = new T.TextureLoader();
  function texture(name: string) {
    const t = loader.load('/kokand/' + name + '.webp', undefined, undefined, fail);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const sky = new T.Mesh(
    new T.PlaneGeometry(320, 180),
    new T.MeshBasicMaterial({ map: texture('valley'), fog: false }),
  );
  sky.position.set(0, 33, -87);
  scene.add(sky);
  const map = texture('portal');
  const facade = new T.MeshStandardMaterial({ map, roughness: 0.58 });
  const tiles = map.clone();
  tiles.repeat.set(0.105, 0.94);
  tiles.offset.set(0.009, 0.02);
  const trim = new T.MeshStandardMaterial({ map: tiles });
  const sand = '#cfaa77',
    wood = '#71432b',
    blue = '#167482',
    gold = '#e5ad42';
  function wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | T.Material,
  ) {
    return part(town, box, c, x, y, z, w, h, d);
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9f876a';
  ctx.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 8; x++) {
      ctx.fillStyle = 'hsl(36 35% ' + (64 + rand() * 12) + '%)';
      ctx.fillRect(x * 128 + (y % 2) * 64 + 1, y * 64 + 1, 126, 62);
    }
  const pixels = ctx.getImageData(0, 0, 1024, 1024);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = rand() * 24 - 12;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += n;
  }
  ctx.putImageData(pixels, 0, 0);
  const paving = new T.CanvasTexture(canvas);
  paving.wrapS = paving.wrapT = T.RepeatWrapping;
  paving.repeat.set(8, 6);
  paving.colorSpace = T.SRGBColorSpace;
  paving.anisotropy = 4;
  wall(
    0,
    -0.16,
    2,
    56,
    0.3,
    42,
    new T.MeshStandardMaterial({ map: paving, bumpMap: paving, bumpScale: 0.085 }),
  );
  wall(0, 4.9, -13, 9.4, 9.8, 4, sand);
  wall(0, 4.92, -10.97, 9.36, 9.76, 0.1, facade);
  wall(0, 9.94, -13, 9.9, 0.27, 4.4, blue);
  for (const dir of [-1, 1]) {
    wall(13 * dir, 2.85, -14.5, 17, 5.7, 3, sand);
    for (let j = 0; j < 5; j++) {
      const x = dir * (6.6 + j * 3.1);
      wall(x, 2.8, -12.95, 3, 5.5, 0.25, facade);
      wall(x + dir * 1.5, 2.85, -12.71, 0.28, 5.7, 0.36, trim);
      wall(x, 5.7, -13, 3.2, 0.22, 0.9, blue);
    }
    for (const x of [4.95, 21]) {
      const h = x === 21 ? 7 : 10.3;
      part(town, drum, trim, x * dir, h / 2, -11.55, 1.19, h, 1.19);
      for (const y of [0.27, h * 0.64, h - 0.65, h - 0.25, h])
        part(town, drum, y === h ? blue : gold, x * dir, y, -11.55, 1.33, 0.15, 1.33);
      part(town, ball, blue, x * dir, h + 0.14, -11.55, 1.26, 0.8, 1.26);
      part(town, drum, gold, x * dir, h + 0.7, -11.55, 0.095, 0.64, 0.095);
      part(town, ball, gold, x * dir, h + 1, -11.55, 0.24, 0.24, 0.24);
    }
    for (let j = 0; j < 4; j++) {
      const z = -7 + j * 6.2;
      wall(dir * 12, 1.7, z, 4, 3.4, 6.18, sand);
      wall(dir * 12, 3.45, z, 4.7, 0.24, 6.24, wood);
      for (let k = -5; k <= 5; k++)
        wall(dir * 9.98, 1.38, z + k * 0.198, 0.18, 2.76, 0.186, k % 2 ? wood : '#885332');
      for (const y of [0.35, 2.3]) wall(dir * 9.84, y, z, 0.18, 0.12, 2.25, '#432b21');
      for (const i of [-1, 1]) part(town, ball, gold, dir * 9.79, 1.3, z + i * 0.21, 0.15, 0.17, 0.17);
    }
  }
  // Raised stone banks and a rippling channel.
  for (const x of [-8, -6.3]) wall(x, 0.115, 2, 0.24, 0.23, 26, '#998c73');
  const water = new T.Mesh(
    new T.PlaneGeometry(1.52, 26, 8, 104),
    new T.MeshStandardMaterial({ color: 0x488e96, roughness: 0.27, metalness: 0.19 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(-7.15, 0.07, 2);
  water.receiveShadow = true;
  scene.add(water);
  const points = water.geometry.attributes.position;
  for (const z of [-6, 7])
    for (let i = -4; i <= 4; i++) wall(-7.15, 0.24, z + i * 0.21, 2.36, 0.14, 0.195, wood);
  // Tea house and striped market canopy.
  for (const x of [4.15, 8.3])
    for (const z of [-0.5, 3.2]) {
      part(town, drum, wood, x, 1.55, z, 0.15, 3.1, 0.15);
      part(town, drum, gold, x, 2.83, z, 0.27, 0.24, 0.27);
    }
  for (let j = 0; j < 13; j++) {
    const x = 3.93 + j * 0.39;
    const c = j % 2 ? '#eac78e' : '#ad4935';
    wall(x, 3.24, 1.4, 0.397, 0.12, 4.6, c).rotation.x = 0.09;
    wall(x, 2.91, 3.66, 0.39, 0.31, 0.08, c);
  }
  wall(6.2, 0.49, 2.65, 3.8, 0.98, 0.86, wood);
  for (let i = 0; i < 55; i++)
    part(
      town,
      ball,
      ['#ae3422', '#e79935', '#77812c'][i % 3],
      5.65 + (i % 3) * 0.8 + rand() * 0.49,
      1.05 + rand() * 0.13,
      2.4 + rand() * 0.45,
      0.18,
      0.18,
      0.18,
    );
  for (let i = 0; i < 44; i++) {
    const dir = i % 2 ? 1 : -1,
      z = i < 14 ? -9 + Math.floor(i / 2) * 4 : -17 - rand() * 8,
      x = i < 14 ? dir * (dir === 1 ? 9 : 8.85) : dir * (6 + rand() * 32);
    const poplar = i % 3 === 0,
      willow = i % 3 === 1,
      h = poplar ? 9 : 5 + rand() * 2;
    part(town, drum, '#69513c', x, h * 0.32, z, 0.32, h * 0.64, 0.32);
    for (let j = 0; j < 55; j++) {
      const a = rand() * 6.28,
        r = Math.sqrt(rand()) * (poplar ? 0.83 : 2.2);
      const px = x + r * Math.cos(a),
        pz = z + r * Math.sin(a);
      part(
        grove,
        leaf,
        ['#426039', '#739342', '#536f35', '#93a64c'][j % 4],
        px,
        h * (0.62 + 0.45 * rand()) - r * 0.5,
        pz,
        poplar ? 0.82 : 1.55,
        willow ? 2.75 : 1.64,
        poplar ? 0.9 : 1.52,
      );
      if (willow && r > 1.62) part(grove, leaf, '#708b41', px, h * 0.48, pz, 0.26, 3.24, 0.31);
    }
  }
  s.batch(town);
  s.batch(grove);
  // Irregular leaf silhouettes soften the outer canopy without a mesh for every leaf.
  const leaves = document.createElement('canvas');
  leaves.width = leaves.height = 256;
  const brush = leaves.getContext('2d')!;
  for (let i = 0; i < 620; i++) {
    const a = rand() * 6.283,
      r = Math.pow(rand(), 0.7) * 116;
    brush.fillStyle = 'hsl(' + (68 + rand() * 26) + ' 43% ' + (22 + rand() * 32) + '%)';
    brush.beginPath();
    brush.ellipse(
      128 + Math.cos(a) * r,
      128 + Math.sin(a) * r,
      3 + rand() * 5,
      2 + rand() * 2,
      a,
      0,
      Math.PI * 2,
    );
    brush.fill();
  }
  const foliage = new T.CanvasTexture(leaves);
  foliage.colorSpace = T.SRGBColorSpace;
  const sprays = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({ map: foliage, alphaTest: 0.42, side: T.DoubleSide }),
    14 * 24,
  );
  const stem = new T.Object3D();
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 24; j++) {
      const a = j * 2.4,
        poplar = i % 3 === 0,
        willow = i % 3 === 1;
      const x = i % 2 ? 9 : -8.85,
        z = -9 + Math.floor(i / 2) * 4,
        r = poplar ? 0.83 : 2.23;
      stem.position.set(
        x + r * Math.cos(a),
        poplar ? 5 + rand() * 4.5 : 3.35 + rand() * 2.65,
        z + r * Math.sin(a),
      );
      stem.scale.set(poplar ? 1.55 : 2.55, willow ? 4.7 : 2.48, 1);
      stem.rotation.set(-0.23, Math.sin(a) * 0.68, Math.cos(a) * 0.27);
      stem.updateMatrix();
      sprays.setMatrixAt(i * 24 + j, stem.matrix);
    }
  grove.add(sprays);
  return (t: number) => {
    grove.position.x = 0.024 * Math.sin(t * 0.92);
    sprays.rotation.z = 0.006 * Math.sin(t * 1.4);
    for (let i = 0; i < points.count; i++)
      points.setZ(i, 0.016 * Math.sin(5 * points.getY(i) + t * 3 + points.getX(i) * 2));
    points.needsUpdate = true;
    water.geometry.computeVertexNormals();
  };
}
