import { describe, expect, it } from 'vitest';
import { periodicNoise } from '../src/surfaces.js';

describe('periodicNoise', () => {
  it('is deterministic and stays in 0..1', () => {
    const a = periodicNoise(32, 32, 3, [[4, 4, 1], [8, 8, 0.5]]);
    const b = periodicNoise(32, 32, 3, [[4, 4, 1], [8, 8, 0.5]]);
    expect(a).toEqual(b);
    expect(Math.min(...a)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...a)).toBeLessThanOrEqual(1);
  });

  it('tiles: the wrap across an edge is as smooth as inside', () => {
    const n = 64;
    const v = periodicNoise(n, n, 9, [[4, 4, 1]]);
    let edge = 0;
    let inner = 0;
    for (let y = 0; y < n; y++) {
      edge = Math.max(edge, Math.abs(v[y * n + n - 1] - v[y * n]));
      inner = Math.max(inner, Math.abs(v[y * n + n / 2] - v[y * n + n / 2 - 1]));
    }
    expect(edge).toBeLessThan(inner * 2 + 0.02);
  });
});
