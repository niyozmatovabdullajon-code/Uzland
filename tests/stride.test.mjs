import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { leg, stride } from '../src/game3d/stride.ts';
import { traveler } from '../src/game3d/traveler.ts';

function model() {
  return traveler({ contactShadow: null, jeans: null, doppi: null });
}
for (const fps of [24, 30, 60, 120]) {
  test('Loaded shoe stays planted at a steady walk at ' + fps + ' Hz', () => {
    const hero = model(),
      speed = 1.65,
      dt = 1 / fps;
    const left = hero.root.getObjectByName('left-ankle');
    const right = hero.root.getObjectByName('right-ankle');
    let taps = 0,
      planted = 0,
      last = null;
    for (let frame = 0; frame < fps * 6; frame++) {
      hero.root.position.z += speed * dt;
      const strike = hero.pose(frame * dt, dt, speed);
      if (frame < fps) continue;
      if (strike) taps++;
      const shoe = left.getWorldPosition(new Vector3());
      const other = right.getWorldPosition(new Vector3());
      assert.ok(shoe.x > other.x + 0.14, 'feet should never cross');
      assert.ok(Math.min(shoe.y, other.y) < 0.102, 'no airborne walking frames');
      if (Math.abs(shoe.y - 0.072) < 0.0005) {
        if (last) {
          assert.ok(Math.abs(shoe.z - last.z) < 0.001, 'stance foot moved along path');
          assert.ok(Math.abs(shoe.x - last.x) < 0.001, 'stance foot moved sideways');
          planted++;
        }
        last = shoe;
      } else last = null;
    }
    assert.ok(planted > fps);
    assert.ok(Math.abs(taps - (10 * speed) / stride(speed).length) < 1);
  });
}
test('Heel lands, toe pushes off, knees lift and legs alternate', () => {
  const v = 1.6;
  const pitch = (p) => p.pitch + p.bend + p.ankle;
  assert.ok(pitch(leg(0, 1, v, 1)) < 0);
  assert.ok(pitch(leg(0.54, 1, v, 1)) > 0);
  assert.ok(leg(0.75, 1, v, 1).bend > leg(0.25, 1, v, 1).bend);
  for (let i = 0; i < 50; i++) {
    const a = leg(i / 100, 1, v, 1);
    const b = leg((50 + i) / 100, -1, v, 1);
    assert.ok(Math.abs(a.pitch - b.pitch) < 1e-6);
  }
});
test('Idle, jump and hiding do not trigger steps; sprint cadence stays bounded', () => {
  const hero = model();
  let count = 0;
  for (let i = 0; i < 240; i++) if (hero.pose(i / 60, 1 / 60, 6.2)) count++;
  assert.ok(count >= 14 && count <= 17);
  for (const state of [
    [0, false, false],
    [6, true, false],
    [0, false, true],
  ]) {
    for (let i = 0; i < 60; i++) assert.equal(hero.pose(i / 60, 1 / 60, ...state), false);
  }
});
