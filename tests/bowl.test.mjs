// SPDX-License-Identifier: GPL-3.0-only
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjust, apportion, defaults, gemCount, makeMixer, readMix, sizeRange } from '../gem-mix.js';
import { gemPile, inside, sides } from '../gem-pile.js';

test('a fresh bowl is all white with the other shades ready to mix', () => {
  const mix=defaults();
  assert.deepEqual(mix.weights,[100,0,0,0]);
  assert.equal(mix.stones[0].color,'#ffffff');
  assert.equal(mix.size,73);
  assert.deepEqual(adjust(mix.weights,1,25),[75,25,0,0]);
  assert.deepEqual(readMix({...mix,weights:[28,29,24,19]}).weights,[28,29,24,19]);
});

test('moving one slider keeps four whole percentages adding up to 100', () => {
  for (const current of [defaults().weights, [28,29,24,19], [0, 0, 0, 100]]) {
    for (let slot = 0; slot < 4; slot++) {
      for (let value = 0; value <= 100; value++) {
        const next = adjust(current, slot, value);
        assert.equal(next[slot], value);
        assert.ok(next.every(x => Number.isInteger(x) && x >= 0));
        assert.equal(next.reduce((a, b) => a + b), 100);
      }
    }
  }
});

test('each diamond gets exactly one shade, including in single-colour recipes', () => {
  const stones = Array.from({length: 17}, (_, i) => ({tint: i / 17}));
  const mix = makeMixer(stones);
  for (const weights of [defaults().weights, [28,29,24,19], [0, 0, 100, 0], [0, 50, 50, 0]]) {
    mix(weights);
    const actual = [0, 0, 0, 0];
    for (const stone of stones) actual[stone.slot]++;
    assert.deepEqual(actual, apportion(weights, stones.length));
    weights.forEach((w, i) => { if (!w) assert.equal(actual[i], 0); });
  }
});

test('unusable saved values are rejected before rendering', () => {
  const mix = defaults();
  assert.deepEqual(readMix(mix), mix);
  assert.equal(readMix({...mix, size: 0}), null);
  assert.equal(readMix({...mix, weights: [25, 25, 25, 26]}), null);
  mix.stones[2].color = 'invalid';
  assert.equal(readMix(mix), null);
});

test('at each size limit and the default, the settled pile fits inside the rim', () => {
  const rim = inside.at(-1)[0] * Math.cos(Math.PI / sides);
  for (const size of [sizeRange.min, sizeRange.initial, sizeRange.max]) {
    const { stones } = gemPile(size);
    assert.equal(stones.length, gemCount(size));
    for (const { x, y, z, size: radius } of stones) {
      assert.ok(Math.hypot(x, z) + radius <= rim + 1e-6);
      assert.ok(y - radius >= inside[0][1] - 1e-6);
    }
  }
});
