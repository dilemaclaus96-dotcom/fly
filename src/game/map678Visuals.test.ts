import test from 'node:test';
import assert from 'node:assert/strict';
import { SIX_DOT_MINE_DIRECTIONS } from './map678Visuals.ts';

test('SIX_DOT_MINE_DIRECTIONS has exactly 6 unique unit cardinal directions with exact zero sum', () => {
  assert.equal(SIX_DOT_MINE_DIRECTIONS.length, 6);

  const seen = new Set<string>();
  let sx = 0;
  let sy = 0;
  let sz = 0;

  for (const [x, y, z] of SIX_DOT_MINE_DIRECTIONS) {
    const len = Math.hypot(x, y, z);
    assert.ok(Math.abs(len - 1) < 1e-6, `expected unit vector, got length ${len}`);
    const key = `${x},${y},${z}`;
    assert.ok(!seen.has(key), `duplicate direction ${key}`);
    seen.add(key);
    sx += x;
    sy += y;
    sz += z;
  }

  assert.equal(sx, 0);
  assert.equal(sy, 0);
  assert.equal(sz, 0);
});
