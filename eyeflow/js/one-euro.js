/**
 * One-Euro Filter
 * Casiez, Roussel & Vogel (CHI 2012) — "1€ Filter: a simple speed-based
 * low-pass filter for noisy input in interactive systems".
 *
 * WHY THIS EXISTS (say this in the viva):
 * Raw facial landmarks jitter by a few pixels every frame even when the user
 * is perfectly still. A plain low-pass filter fixes the jitter but adds lag,
 * which destroys the perception-action loop. The One-Euro filter adapts:
 *   - moving slowly  -> cut off aggressively  -> no jitter
 *   - moving fast    -> let signal through    -> no lag
 * This single file is the difference between "feels broken" and "feels good".
 */

class LowPass {
  constructor() {
    this.y = null;
    this.s = null;
  }
  filter(value, alpha) {
    this.s = this.y === null ? value : alpha * value + (1 - alpha) * this.s;
    this.y = value;
    return this.s;
  }
  hasLastRawValue() {
    return this.y !== null;
  }
  lastRawValue() {
    return this.y;
  }
  reset() {
    this.y = null;
    this.s = null;
  }
}

export class OneEuroFilter {
  /**
   * @param {number} freq      nominal update rate in Hz (we use ~30)
   * @param {number} minCutoff lower  = smoother when still   (jitter down)
   * @param {number} beta      higher = more responsive when moving (lag down)
   * @param {number} dCutoff   cutoff for the derivative; 1.0 is standard
   */
  constructor({ freq = 30, minCutoff = 1.0, beta = 0.007, dCutoff = 1.0 } = {}) {
    this.freq = freq;
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.x = new LowPass();
    this.dx = new LowPass();
    this.lastTime = null;
  }

  alpha(cutoff) {
    const te = 1.0 / this.freq;
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / te);
  }

  /**
   * @param {number} value      raw sample
   * @param {number} timestamp  milliseconds (performance.now())
   */
  filter(value, timestamp) {
    if (this.lastTime !== null && timestamp > this.lastTime) {
      const dt = (timestamp - this.lastTime) / 1000;
      if (dt > 0) this.freq = 1.0 / dt;
    }
    this.lastTime = timestamp;

    // Estimate the rate of change, itself smoothed.
    const prev = this.x.hasLastRawValue() ? this.x.lastRawValue() : value;
    const dValue = (value - prev) * this.freq;
    const edValue = this.dx.filter(dValue, this.alpha(this.dCutoff));

    // The adaptive part: faster movement -> higher cutoff -> less smoothing.
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.x.filter(value, this.alpha(cutoff));
  }

  reset() {
    this.x.reset();
    this.dx.reset();
    this.lastTime = null;
  }
}

/** Convenience wrapper that filters an {x, y} pair with identical settings. */
export class OneEuroPoint {
  constructor(opts) {
    this.fx = new OneEuroFilter(opts);
    this.fy = new OneEuroFilter(opts);
  }
  filter(x, y, t) {
    return { x: this.fx.filter(x, t), y: this.fy.filter(y, t) };
  }
  setParams({ minCutoff, beta }) {
    for (const f of [this.fx, this.fy]) {
      if (minCutoff !== undefined) f.minCutoff = minCutoff;
      if (beta !== undefined) f.beta = beta;
    }
  }
  reset() {
    this.fx.reset();
    this.fy.reset();
  }
}
