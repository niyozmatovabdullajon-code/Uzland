import test from 'node:test';
import assert from 'node:assert/strict';
import { travel, zoneAt, stops } from '../src/kokand/navigation.ts';
for (const fps of [10, 30, 60, 120]) {
  test('All destinations at ' + fps + ' FPS', () => {
    for (const [x, z] of [[0, 10], [7, 9], [7, -5], ...stops]) {
      for (const target of stops) {
        const p = { x, z },
          input = { x: 0, z: 0, target };
        for (let i = 0; input.target && i < fps * 12; i++) {
          travel(p, input, 1 / fps);
          assert.ok(p.x < 3.6 || p.z < -0.9 || p.z > 4);
        }
        assert.equal(input.target, null);
        assert.ok(Math.hypot(p.x - target[0], p.z - target[1]) < 0.12);
      }
    }
  });
}
test('Map actions and world bounds', () => {
  assert.deepEqual(
    stops.map(([x, z]) => zoneAt(x, z)),
    ['gate', 'cook', ''],
  );
  const p = { x: 0, z: 0 };
  for (let i = 0; i < 500; i++) travel(p, { x: -1, z: -1, target: null }, 1 / 30);
  assert.deepEqual(p, { x: -5.85, z: -9.35 });
});
