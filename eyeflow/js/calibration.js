/**
 * Calibration — establishes a per-user profile before the pointer is usable.
 *
 * Three things vary enormously between people and MUST be measured, not
 * assumed:
 *   1. neutral head pose   — nobody sits perfectly square to their laptop
 *   2. comfortable range   — how far they will actually turn their head
 *   3. EAR baseline        — eye shape, and especially eyeglasses, shift it
 *
 * The profile is saved to localStorage so a returning user skips this.
 */

const STORE_KEY = "eyeflow.profile.v1";

export const CALIBRATION_POINTS = [
  { id: "center", label: "Look at the centre dot", x: 0.5, y: 0.5 },
  { id: "left", label: "Now the left dot", x: 0.08, y: 0.5 },
  { id: "right", label: "Now the right dot", x: 0.92, y: 0.5 },
  { id: "top", label: "Now the top dot", x: 0.5, y: 0.1 },
  { id: "bottom", label: "Now the bottom dot", x: 0.5, y: 0.9 },
];

export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(p));
  } catch {
    /* private browsing — calibration just won't persist */
  }
}

export function clearProfile() {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    /* ignore */
  }
}

/** Median is used instead of mean so one bad frame cannot skew a point. */
function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export class Calibrator {
  /**
   * @param {object} opts
   * @param {number} opts.holdMs      how long to sample each point
   * @param {function} opts.onPoint   (index, point) => void
   * @param {function} opts.onProgress(0..1) => void
   * @param {function} opts.onDone    (profile) => void
   */
  constructor({ holdMs = 1600, onPoint, onProgress, onDone } = {}) {
    this.holdMs = holdMs;
    this.onPoint = onPoint || (() => {});
    this.onProgress = onProgress || (() => {});
    this.onDone = onDone || (() => {});
    this.reset();
  }

  reset() {
    this.index = -1;
    this.samples = {};
    this.earSamples = [];
    this.collecting = false;
    this.startedAt = 0;
    this.buffer = { yaw: [], pitch: [] };
    this.active = false;
  }

  start() {
    this.reset();
    this.active = true;
    this._advance();
  }

  cancel() {
    this.active = false;
  }

  _advance() {
    this.index++;
    if (this.index >= CALIBRATION_POINTS.length) {
      this._finish();
      return;
    }
    this.buffer = { yaw: [], pitch: [] };
    this.collecting = false;
    this.startedAt = 0;
    this.onPoint(this.index, CALIBRATION_POINTS[this.index]);
  }

  /** Feed every tracker frame in here while calibration is active. */
  feed(signal) {
    if (!this.active || !signal.ok) return;

    // Give the user a moment to move their head before we start sampling.
    if (!this.collecting) {
      this.collecting = true;
      this.startedAt = signal.t + 500;
      return;
    }
    if (signal.t < this.startedAt) return;

    this.buffer.yaw.push(signal.yaw);
    this.buffer.pitch.push(signal.pitch);
    this.earSamples.push(signal.ear);

    const elapsed = signal.t - this.startedAt;
    this.onProgress(Math.min(1, elapsed / this.holdMs));

    if (elapsed >= this.holdMs) {
      const point = CALIBRATION_POINTS[this.index];
      this.samples[point.id] = {
        yaw: median(this.buffer.yaw),
        pitch: median(this.buffer.pitch),
      };
      this._advance();
    }
  }

  _finish() {
    this.active = false;
    const s = this.samples;

    const yaw0 = s.center.yaw;
    const pitch0 = s.center.pitch;

    // Half-ranges, taken from whichever side the user turned further.
    // A floor of ~0.12 rad stops a lazy calibration producing a pointer
    // so twitchy it is unusable.
    const yawRange = Math.max(
      0.12,
      Math.abs(s.left.yaw - yaw0),
      Math.abs(s.right.yaw - yaw0)
    );
    const pitchRange = Math.max(
      0.10,
      Math.abs(s.top.pitch - pitch0),
      Math.abs(s.bottom.pitch - pitch0)
    );

    // Which way does yaw increase when the user looks right? Depends on the
    // camera and the mirroring, so we measure it rather than hardcode it.
    const yawSign = s.right.yaw >= s.left.yaw ? 1 : -1;
    const pitchSign = s.bottom.pitch >= s.top.pitch ? 1 : -1;

    // Open-eye EAR baseline. Calibration contains no blinks by design, but we
    // trim the lowest 10% of samples anyway in case one slipped through.
    const sorted = [...this.earSamples].sort((a, b) => a - b);
    const trimmed = sorted.slice(Math.floor(sorted.length * 0.1));
    const earOpen = median(trimmed);

    const profile = {
      yaw0,
      pitch0,
      yawRange,
      pitchRange,
      yawSign,
      pitchSign,
      earOpen,
      // A blink is "eye closed to 70% of its open height". Per-user, which is
      // what makes this work for people wearing glasses.
      earThreshold: earOpen * 0.7,
      createdAt: new Date().toISOString(),
    };

    saveProfile(profile);
    this.onDone(profile);
  }
}
