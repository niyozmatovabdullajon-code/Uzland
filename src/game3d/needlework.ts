import * as T from 'three';
// Repeating woven diamonds and fine gilt thread on the waist, collar trim and cuffs.
export function wovenBand(repeats: number) {
  const n = 128,
    bytes = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n;
      const d = Math.abs(u - 0.5) + Math.abs(v - 0.5) * 1.12;
      const rim = Math.min(v, 1 - v);
      const stitch =
        rim < 0.044 ||
        Math.abs(rim - 0.112) < 0.015 ||
        Math.abs(d - 0.36) < 0.033 ||
        Math.abs(d - 0.18) < 0.022 ||
        d < 0.075;
      const col = stitch ? [247, 194, 105] : d < 0.335 ? [32, 109, 109] : [25, 38, 54];
      for (let k = 0; k < 3; k++)
        bytes[(y * n + x) * 4 + k] = col[k] * (0.95 + 0.045 * Math.cos((x + y) * 1.57));
      bytes[(y * n + x) * 4 + 3] = 255;
    }
  const tex = new T.DataTexture(bytes, n, n);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.repeat.x = repeats;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.72, side: T.DoubleSide });
}
