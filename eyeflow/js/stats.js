/**
 * stats.js — the analysis maths, kept separate from the UI so it can be
 * checked independently (and so the marker can read it without wading
 * through DOM code).
 *
 * References:
 *   Fitts (1954)                       — the original law
 *   MacKenzie (1992)                   — Shannon formulation
 *   Soukoreff & MacKenzie (2004)       — effective width, throughput,
 *                                        and why you should use them
 */

export const mean = (xs) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;

/** Sample standard deviation (n-1). This is what We requires. */
export function sd(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1);
  return Math.sqrt(v);
}

/**
 * Index of Difficulty, Shannon formulation (MacKenzie 1992):
 *     ID = log2(A / W + 1)
 * Always positive, better empirical fit. This is the one to report.
 */
export const shannonID = (A, W) => Math.log2(A / W + 1);

/**
 * Index of Difficulty, Welford / classic form:
 *     ID = log2(2A / W)
 * Included because this is the form written in our proposal, so both
 * appear in the exported data and the report can use either.
 */
export const welfordID = (A, W) => Math.log2((2 * A) / W);

/**
 * Least-squares fit of MT = a + b * ID.
 * @param {Array<{x:number,y:number}>} pts  x = ID, y = movement time (ms)
 * @returns {{a:number, b:number, r2:number, n:number}}
 */
export function linearRegression(pts) {
  const n = pts.length;
  if (n < 2) return { a: 0, b: 0, r2: 0, n };

  const mx = mean(pts.map((p) => p.x));
  const my = mean(pts.map((p) => p.y));

  let sxy = 0;
  let sxx = 0;
  for (const p of pts) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) ** 2;
  }

  const b = sxx === 0 ? 0 : sxy / sxx;
  const a = my - b * mx;

  // Coefficient of determination.
  let ssRes = 0;
  let ssTot = 0;
  for (const p of pts) {
    ssRes += (p.y - (a + b * p.x)) ** 2;
    ssTot += (p.y - my) ** 2;
  }
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;

  return { a, b, r2, n };
}

/**
 * Effective width: the width the user ACTUALLY used, derived from the
 * spread of their selection points rather than the width we drew.
 *
 *     We = 4.133 * SD(dx)
 *
 * 4.133 comes from 96% of a normal distribution. This is the single
 * adjustment that makes throughput comparable across conditions, because
 * it absorbs a participant who trades accuracy for speed (or the reverse).
 */
export const effectiveWidth = (dxs) => 4.133 * sd(dxs);

/**
 * Throughput in bits per second — the standard single-number summary of
 * an input device's performance.
 *
 *     TP = IDe / MT,   IDe = log2(Ae / We + 1)
 */
export function throughput(Ae, We, meanMTms) {
  if (We <= 0 || meanMTms <= 0) return 0;
  return shannonID(Ae, We) / (meanMTms / 1000);
}

/**
 * Full summary for one condition (one A x W block).
 * @param {Array} trials  [{A, W, mt, dx, error}]
 */
export function summarise(trials) {
  const hits = trials.filter((t) => !t.error);
  const mts = hits.map((t) => t.mt);
  const dxs = hits.map((t) => t.dx);
  const As = hits.map((t) => t.aActual ?? t.A);

  const Ae = mean(As);
  const We = effectiveWidth(dxs);
  const mt = mean(mts);

  return {
    n: trials.length,
    hits: hits.length,
    errors: trials.length - hits.length,
    errorRate: trials.length ? (trials.length - hits.length) / trials.length : 0,
    meanMT: mt,
    sdMT: sd(mts),
    Ae,
    We,
    IDe: We > 0 ? shannonID(Ae, We) : 0,
    throughput: throughput(Ae, We, mt),
  };
}
