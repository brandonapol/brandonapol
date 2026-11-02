// Adaptive resolution: watch frame times and step the pixel ratio down when
// the GPU can't keep up (a phone with a 3x screen, an old laptop). Only ever
// steps down, so it can't oscillate; one slow window costs one step.
// "Slow" is under ~28 fps, so devices capped at 30 (iOS Low Power Mode)
// keep full resolution.
export class FrameBudget {
  constructor({ ratios, onChange, frames = 45, warmup = 30, slow = 1 / 28 }) {
    this.ratios = ratios; // best first, e.g. [2, 1.5, 1]
    this.level = 0;
    this.onChange = onChange;
    this.frames = frames;
    this.warmup = warmup;
    this.slow = slow;
    this.reset();
  }

  get ratio() {
    return this.ratios[this.level];
  }

  reset() {
    this.seen = 0;
    this.sum = 0;
    this.count = 0;
  }

  sample(dt) {
    if (this.level >= this.ratios.length - 1) return;
    // Skip warm-up (late shader compiles, texture uploads) and long gaps
    // (background tab, a debugger pause): neither says anything about fill rate.
    if (++this.seen <= this.warmup || dt > 0.25) return;
    this.sum += dt;
    if (++this.count < this.frames) return;
    const average = this.sum / this.count;
    this.reset();
    if (average > this.slow) {
      this.level++;
      this.onChange(this.ratio);
    }
  }
}

// Pixel ratios to try, best first. Never above 2: past that the extra
// pixels are invisible and the fill cost is not.
export function pixelRatios(dpr, software) {
  if (software) return [0.5];
  const top = Math.min(dpr, 2);
  return [top, 1.5, 1, 0.75].filter((r, i) => i === 0 || r < top);
}
