// The village folk and the new pictograms build in node with a stub canvas: right rig shape, cheap, no shadows, sane UVs.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, drawImage() {}, setTransform() {} }) }) };
const { makeMommy, makeFlame, makeVillager, VILLAGER_LOOKS, animateCritter } = await import('../js/characters.js');
const { PICTO_NAMES, paintPictogram, TEX_NAMES } = await import('../js/blocks.js');

const folk = { mommy: () => makeMommy(), flame: () => makeFlame(), pebble: () => makeVillager(VILLAGER_LOOKS.pebble), mango: () => makeVillager(VILLAGER_LOOKS.mango), toffee: () => makeVillager('toffee'), digby: () => makeVillager('digby'), fizz: () => makeVillager('fizz') };

for (const [id, make] of Object.entries(folk)) {
  test(`${id}: crew rig shape, 6 meshes, 2 materials, no shadows, UVs inside the atlas`, () => {
    const c = make();
    for (const k of ['root', 'body', 'head']) assert.ok(c[k], k);
    assert.equal(c.legs.length, 2); assert.equal(c.arms.length, 2);
    assert.ok(c.blink.mesh && c.blink.open && c.blink.shut);
    const meshes = []; c.root.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.equal(meshes.length, 6, 'draw calls');
    assert.equal(new Set(meshes.map(m => m.material)).size <= 2, true);
    for (const m of meshes) {
      assert.equal(m.castShadow, false);
      const uv = m.geometry.attributes.uv.array;
      for (const v of uv) assert.ok(v >= 0 && v <= 1);
      assert.equal(uv.length / 2, m.geometry.attributes.position.count);
    }
  });
  test(`${id}: animateCritter walks, idles and blinks and swaps between its two shared materials`, () => {
    const c = make();
    animateCritter(c, 0.016, 1, false, 0.5);
    assert.notEqual(c.legs[0].rotation.x, 0);
    const t0 = 36 - c.idleT * 2;   // blinkT = (time + idleT * 2) % 3.6
    animateCritter(c, 0.016, 0, false, t0 + 0.05);
    assert.equal(c.blink.mesh.material, c.blink.shut);
    animateCritter(c, 0.016, 0, false, t0 + 1.0);
    assert.equal(c.blink.mesh.material, c.blink.open);
  });
}

test('VILLAGER_LOOKS covers pebble, mango and toffee; an unknown animal throws', () => {
  assert.deepEqual(Object.keys(VILLAGER_LOOKS).sort(), ['digby', 'fizz', 'kiki', 'lily', 'mango', 'mossy', 'pebble', 'toffee', 'twinkle']);
  assert.throws(() => makeVillager({ animal: 'dragon' }));
});

test('new block textures and the four pictograms exist', () => {
  for (const n of ['hardRock', 'gate', 'hedge']) assert.ok(TEX_NAMES.includes(n), n);
  assert.deepEqual([...PICTO_NAMES].sort(), ['pickaxe', 'potion', 'staff', 'sword']);
  for (const n of PICTO_NAMES) assert.ok(paintPictogram(n));
  assert.ok(!TEX_NAMES.includes('pickaxe'), 'pictograms are not block textures');
});
