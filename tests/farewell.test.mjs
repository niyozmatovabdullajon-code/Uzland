import { test } from 'node:test';
import assert from 'node:assert/strict';
import { farewell, gateZ } from '../src/game3d/farewell.ts';
test('Hug, release, reach and open in sequence', () => {
  assert.equal(farewell(3.5).hug, 1);
  assert.equal(farewell(5.3).hug, 0);
  assert.equal(farewell(12.81).reach, 1);
  assert.equal(farewell(12.81).angle, 0);
  assert.ok(farewell(13.5).angle > 0 && farewell(13.5).reach === 1);
  assert.ok(farewell(16.15).z < gateZ - 2);
});
for (const fps of [12, 30, 60, 120])
  test('Clear the door at ' + fps + ' Hz', () => {
    let prev = 0;
    for (let i = 0; i <= 16.15 * fps; i++) {
      const { x, z, angle, handleX, handleZ } = farewell(i / fps);
      assert.ok(angle >= prev);
      prev = angle;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const along = Math.max(0, Math.min(1.98, (x + 2) * c - (z - gateZ) * s));
      const separation = Math.hypot(x + 2 - c * along, z - gateZ + s * along);
      assert.ok(separation > 0.28, 'left door at ' + i / fps + 's: ' + separation);
      assert.ok(Math.hypot(x, z - gateZ) > 0.29);
      assert.ok(Math.abs(Math.hypot(handleX + 2, handleZ - gateZ) - Math.hypot(1.75, 0.14)) < 1e-6);
    }
  });
import { traveler } from '../src/game3d/traveler.ts';
import { Vector3 } from 'three';
test('Right hand stays on the moving knob during the push', () => {
  const hero = traveler({ contactShadow: null, jeans: null, doppi: null });
  const palm = hero.root.getObjectByName('right-palm');
  for (let i = 0; i < 56; i++) {
    const t = 12.81 + i / 60;
    const f = farewell(t);
    hero.root.position.set(f.x, 0.061, f.z);
    hero.root.rotation.y = f.yaw;
    hero.pose(t, 1 / 60, 1);
    const target = new Vector3(f.handleX, 1.22, f.handleZ + 0.025);
    hero.reach(0, target, f.reach);
    const error = palm.localToWorld(new Vector3(0, -0.06, 0)).distanceTo(target);
    assert.ok(error < 0.035, 'contact error ' + error + ' at ' + t);
  }
});
