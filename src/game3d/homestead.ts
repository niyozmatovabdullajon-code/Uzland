import * as T from 'three';
export function embroidery() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#632033';
  ctx.fillRect(0, 0, 1024, 1024);
  function rosette(x: number, y: number, size: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.ellipse(0, 31, 7.6, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#e7c17b' : '#c77d4d';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 33, 3.5, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#983432';
      ctx.fill();
    }
    ctx.fillStyle = '#24635d';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 7; i++) rosette(128 + i * 128, 128 + j * 128, (i + j) % 2 ? 0.53 : 1.06);
  for (let i = 0; i < 4; i++) {
    ctx.translate(1024, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#214244';
    ctx.fillRect(0, 0, 1024, 70);
    ctx.fillStyle = '#e8bf78';
    ctx.fillRect(0, 5, 1024, 5);
    ctx.fillRect(0, 61, 1024, 4);
    for (let k = 0; k < 16; k++) rosette(32 + 64 * k, 35, 0.45);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function garden(root: T.Group) {
  const dummy = new T.Object3D();
  const bush = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial(), 320);
  const flowers = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshStandardMaterial(), 600);
  const wood = new T.MeshStandardMaterial({ color: 0x60412c });
  let seed = 1745;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const color = new T.Color();
  for (let i = 0; i < 320; i++) {
    const side = i % 2 ? 1 : -1,
      tree = i >= 200;
    const x = tree ? side * (2.5 + r() * 13) : side * (2.24 + r() * 0.77);
    dummy.position.set(x, tree ? 3.6 + r() * 3 : 0.21, tree ? -13 - r() * 18 : -0.5 - r() * 8);
    dummy.scale.setScalar(tree ? 1.4 + r() : 0.21 + r() * 0.18);
    dummy.updateMatrix();
    bush.setMatrixAt(i, dummy.matrix);
    bush.setColorAt(i, color.setHSL(0.2 + r() * 0.08, 0.44, 0.18 + r() * 0.17));
    if (tree && i % 3 === 0) {
      const trunk = new T.Mesh(new T.CylinderGeometry(0.12, 0.2, 5, 8), wood);
      trunk.position.copy(dummy.position);
      trunk.position.y = 2.5;
      root.add(trunk);
    }
    if (!tree)
      for (let j = 0; j < 3; j++) {
        dummy.position.y = 0.55 + r() * 0.09;
        dummy.position.z += r() * 0.13;
        dummy.scale.set(0.067, 0.045, 0.065);
        dummy.updateMatrix();
        flowers.setMatrixAt(i * 3 + j, dummy.matrix);
        flowers.setColorAt(i * 3 + j, color.setHex([0xd14347, 0xe8ab51, 0xe7d5aa][i % 3]));
      }
  }
  root.add(bush, flowers);
}
