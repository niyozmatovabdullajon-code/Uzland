import * as T from 'three';
export function shapes() {
  const box = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 10, 8),
    drum = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    leaf = new T.IcosahedronGeometry(0.5, 0);
  const paint = new T.MeshStandardMaterial({ roughness: 0.86 });
  function part(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: string | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new T.Mesh(geo, typeof color === 'string' ? paint : color);
    if (typeof color === 'string') m.userData.tint = color;
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // Collect rigid parts once. Animated joints update instance transforms without per-frame allocations.
  function batch(root: T.Group, dynamic = false) {
    const groups = new Map<T.BufferGeometry, T.Mesh[]>();
    root.traverse((o) => {
      if (o instanceof T.Mesh && o.material === paint) {
        if (!groups.has(o.geometry)) groups.set(o.geometry, []);
        groups.get(o.geometry)!.push(o);
      }
    });
    const layers = Array.from(groups, ([geometry, parts]) => {
      const mesh = new T.InstancedMesh(geometry, paint, parts.length);
      mesh.castShadow = mesh.receiveShadow = true;
      parts.forEach((p, i) => {
        mesh.setColorAt(i, new T.Color(p.userData.tint));
        p.visible = false;
      });
      mesh.frustumCulled = !dynamic;
      if (dynamic) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(mesh);
      return { mesh, parts };
    });
    const inv = new T.Matrix4(),
      local = new T.Matrix4();
    const refresh = () => {
      root.updateMatrixWorld();
      inv.copy(root.matrixWorld).invert();
      for (const { mesh, parts } of layers) {
        parts.forEach((p, i) => mesh.setMatrixAt(i, local.multiplyMatrices(inv, p.matrixWorld)));
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
    refresh();
    if (!dynamic) for (const { parts } of layers) for (const p of parts) p.removeFromParent();
    return refresh;
  }
  return { box, ball, drum, leaf, part, batch };
}
export type Shapes = ReturnType<typeof shapes>;
