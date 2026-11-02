import { describe, expect, it, vi } from 'vitest';
import { FrameBudget, pixelRatios } from '../src/perf.js';

const run = (budget, dt, n) => {
  for (let i = 0; i < n; i++) budget.sample(dt);
};

describe('FrameBudget', () => {
  it('keeps full resolution while frames are fast', () => {
    const onChange = vi.fn();
    const budget = new FrameBudget({ ratios: [2, 1.5, 1], onChange });
    run(budget, 1 / 60, 500);
    expect(onChange).not.toHaveBeenCalled();
    expect(budget.ratio).toBe(2);
  });

  it('steps down one level per slow window, and stops at the floor', () => {
    const onChange = vi.fn();
    const budget = new FrameBudget({ ratios: [2, 1.5, 1], onChange, frames: 10, warmup: 5 });
    run(budget, 1 / 20, 5 + 10);
    expect(onChange).toHaveBeenLastCalledWith(1.5);
    run(budget, 1 / 20, 100);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(budget.ratio).toBe(1);
  });

  it('ignores warm-up frames and long gaps', () => {
    const onChange = vi.fn();
    const budget = new FrameBudget({ ratios: [2, 1], onChange, frames: 10, warmup: 5 });
    run(budget, 1 / 5, 5); // slow warm-up
    run(budget, 2, 20); // tab in the background
    run(budget, 1 / 60, 10);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('pixelRatios', () => {
  it('caps at 2 and only offers lower steps', () => {
    expect(pixelRatios(3, false)).toEqual([2, 1.5, 1, 0.75]);
    expect(pixelRatios(1, false)).toEqual([1, 0.75]);
    expect(pixelRatios(1.25, false)).toEqual([1.25, 1, 0.75]);
    expect(pixelRatios(2, true)).toEqual([0.5]);
  });
});
