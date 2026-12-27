/**
 * Pointer — Layer 2 of EyeFlow. THIS IS THE PROJECT.
 *
 * Everything here is interaction design, not computer vision:
 *
 *   mapping     head rotation -> screen position, with a non-linear gain
 *               curve so the centre is precise and the edges are reachable
 *   smoothing   One-Euro filter (see one-euro.js)
 *   snapping    magnetic attraction to targets = larger effective W in
 *               Fitts's Law, which is how we beat poor pointing precision
 *   dwell       1.0s radial ring, cancellable -> narrows Norman's Gulf of
 *               Evaluation by making an in-progress action visible
 *   blink       >250ms closure only -> rejects involuntary blinks, which is
 *               our Midas Touch defence
 *
 * Emits DOM CustomEvents on window:
 *   eyeflow:select  { detail: { element, mode, point } }
 *   eyeflow:hover   { detail: { element } }
 *   eyeflow:cancel  { detail: { element } }   dwell aborted before firing
 */

import { OneEuroPoint } from "./one-euro.js";

const TARGET_SELECTOR = "[data-ef], button, a[href], [role='button']";

export const DEFAULTS = {
  mode: "dwell", // 'dwell' | 'blink'
  dwellMs: 1000,
  blinkMinMs: 250, // below this = involuntary, ignore
  blinkMaxMs: 900, // above this = resting eyes, ignore
  snapRadius: 90, // px
  gain: 1.6, // non-linear exponent: >1 = fine in the centre
  minCutoff: 1.0, // One-Euro: lower = steadier when still
  beta: 0.012, // One-Euro: higher = more responsive when moving
  reactivateMs: 600, // cooldown so one dwell cannot fire twice
};

export class Pointer {
  constructor(profile, opts = {}) {
    this.profile = profile;
    this.cfg = { ...DEFAULTS, ...opts };

    this.filter = new OneEuroPoint({
      minCutoff: this.cfg.minCutoff,
      beta: this.cfg.beta,
    });

    this.pos = { x: innerWidth / 2, y: innerHeight / 2 };
    this.preSnap = { x: innerWidth / 2, y: innerHeight / 2 };
    this.raw = { x: 0.5, y: 0.5 };
    this.enabled = false;

    // dwell state
    this.hovered = null;
    this.dwellStart = 0;
    this.dwellProgress = 0;
    this.lockedUntil = 0;

    // blink state
    this.eyeClosedAt = 0;
    this.eyeIsClosed = false;

    this.stats = { selections: 0, cancels: 0, blinksRejected: 0 };

    this._buildDom();
    this._onResize = () => this._buildMetrics();
    addEventListener("resize", this._onResize);
  }

  /* ------------------------------------------------------------------ DOM */

  _buildDom() {
    const el = document.createElement("div");
    el.id = "ef-cursor";
    el.innerHTML = `
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle class="ef-ring-bg" cx="24" cy="24" r="19"></circle>
        <circle class="ef-ring" cx="24" cy="24" r="19"></circle>
        <circle class="ef-dot" cx="24" cy="24" r="4.5"></circle>
      </svg>`;
    document.body.appendChild(el);

    this.el = el;
    this.ring = el.querySelector(".ef-ring");
    this.circumference = 2 * Math.PI * 19;
    this.ring.style.strokeDasharray = `${this.circumference}`;
    this.ring.style.strokeDashoffset = `${this.circumference}`;
  }

  destroy() {
    removeEventListener("resize", this._onResize);
    this.el?.remove();
  }

  /* ------------------------------------------------------------- lifecycle */

  enable() {
    this.enabled = true;
    this.el.classList.add("is-on");
  }

  disable() {
    this.enabled = false;
    this.el.classList.remove("is-on");
    this._clearHover();
  }

  setMode(mode) {
    this.cfg.mode = mode;
    this._resetDwell();
    this.el.dataset.mode = mode;
  }

  setConfig(patch) {
    Object.assign(this.cfg, patch);
    this.filter.setParams({
      minCutoff: this.cfg.minCutoff,
      beta: this.cfg.beta,
    });
  }

  /* ---------------------------------------------------------------- update */

  /** Called once per tracker frame. */
  update(signal) {
    if (!this.enabled) return;

    if (!signal.ok) {
      this.el.classList.add("is-lost");
      this._resetDwell();
      return;
    }
    this.el.classList.remove("is-lost");

    this._updatePosition(signal);
    this._updateTarget(signal.t);

    if (this.cfg.mode === "dwell") this._updateDwell(signal.t);
    else this._updateBlink(signal);

    this._render();
  }

  _updatePosition(signal) {
    const p = this.profile;

    // 1. Normalise head rotation to -1..1 against the calibrated range.
    let nx = ((signal.yaw - p.yaw0) / p.yawRange) * p.yawSign;
    let ny = ((signal.pitch - p.pitch0) / p.pitchRange) * p.pitchSign;

    nx = Math.max(-1.6, Math.min(1.6, nx));
    ny = Math.max(-1.6, Math.min(1.6, ny));

    // 2. Non-linear gain. Raising |n| to a power >1 keeps small movements
    //    near the centre fine-grained while still letting a bigger turn
    //    reach the screen edge. This is a pure interaction-design knob.
    const curve = (n) => Math.sign(n) * Math.pow(Math.abs(n), this.cfg.gain);
    const cx = curve(nx);
    const cy = curve(ny);

    // 3. Map to screen.
    const targetX = (cx * 0.5 + 0.5) * innerWidth;
    const targetY = (cy * 0.5 + 0.5) * innerHeight;

    // 4. Smooth. Without this the cursor is unusable.
    const sm = this.filter.filter(targetX, targetY, signal.t);

    this.raw = { x: targetX, y: targetY };
    this.pos = {
      x: Math.max(4, Math.min(innerWidth - 4, sm.x)),
      y: Math.max(4, Math.min(innerHeight - 4, sm.y)),
    };
  }

  /* --------------------------------------------------------- magnetic snap */

  _candidates() {
    const out = [];
    for (const el of document.querySelectorAll(TARGET_SELECTOR)) {
      if (el.dataset.efIgnore !== undefined) continue;
      if (el.disabled) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.bottom < 0 || r.top > innerHeight) continue;
      out.push({ el, r });
    }
    return out;
  }

  /**
   * Find the best target and pull the cursor toward it.
   *
   * Fitts's Law framing: the attraction effectively widens W. A 40px button
   * with a 90px snap radius behaves much more like a 180px button, which is
   * why a head pointer that is only accurate to ~50px can still hit it.
   */
  _updateTarget(t) {
    let best = null;
    let bestDist = Infinity;

    for (const c of this._candidates()) {
      const cx = c.r.left + c.r.width / 2;
      const cy = c.r.top + c.r.height / 2;

      const inside =
        this.pos.x >= c.r.left &&
        this.pos.x <= c.r.right &&
        this.pos.y >= c.r.top &&
        this.pos.y <= c.r.bottom;

      // Distance to the rectangle, not to its centre — otherwise wide
      // elements lose to small ones that happen to sit nearer.
      const dx = Math.max(c.r.left - this.pos.x, 0, this.pos.x - c.r.right);
      const dy = Math.max(c.r.top - this.pos.y, 0, this.pos.y - c.r.bottom);
      const d = inside ? 0 : Math.hypot(dx, dy);

      if (d < bestDist && d <= this.cfg.snapRadius) {
        bestDist = d;
        best = { ...c, cx, cy, d };
      }
    }

    // Where the user was ACTUALLY pointing, before snapping moved the
    // cursor. The Fitts's Law harness needs this: if it measured the
    // post-snap position, every selection would land dead centre, the
    // spread of hits would be zero, and effective width (and therefore
    // throughput) would be meaningless.
    this.preSnap = { x: this.pos.x, y: this.pos.y };

    if (best) {
      // Attraction rises as the cursor closes in: 0 at the radius edge,
      // ~0.55 when touching. Gentle enough that the user still feels in
      // control rather than yanked around.
      const pull = 0.55 * (1 - best.d / this.cfg.snapRadius);
      this.pos.x += (best.cx - this.pos.x) * pull;
      this.pos.y += (best.cy - this.pos.y) * pull;
    }

    const nextEl = best ? best.el : null;
    if (nextEl !== this.hovered) {
      if (this.hovered) {
        if (this.dwellProgress > 0.05) {
          this.stats.cancels++;
          this._dispatch("cancel", { element: this.hovered });
        }
        this.hovered.classList.remove("ef-hover");
      }
      this.hovered = nextEl;
      if (nextEl) {
        nextEl.classList.add("ef-hover");
        this._dispatch("hover", { element: nextEl });
      }
      this.dwellStart = t;
      this.dwellProgress = 0;
    }
  }

  /* ----------------------------------------------------------------- dwell */

  _updateDwell(t) {
    if (!this.hovered || t < this.lockedUntil) {
      this.dwellProgress = 0;
      return;
    }
    const elapsed = t - this.dwellStart;
    this.dwellProgress = Math.min(1, elapsed / this.cfg.dwellMs);

    if (this.dwellProgress >= 1) {
      this._fire(this.hovered, "dwell");
      this.dwellStart = t;
      this.dwellProgress = 0;
      this.lockedUntil = t + this.cfg.reactivateMs;
    }
  }

  /* ----------------------------------------------------------------- blink */

  _updateBlink(signal) {
    const closed = signal.ear < this.profile.earThreshold;

    if (closed && !this.eyeIsClosed) {
      this.eyeIsClosed = true;
      this.eyeClosedAt = signal.t;
    } else if (!closed && this.eyeIsClosed) {
      this.eyeIsClosed = false;
      const duration = signal.t - this.eyeClosedAt;

      // Fire on RE-OPEN, not on closure. The user sees the world again at
      // the instant the action happens, which keeps cause and effect joined.
      if (duration >= this.cfg.blinkMinMs && duration <= this.cfg.blinkMaxMs) {
        if (this.hovered && signal.t >= this.lockedUntil) {
          this._fire(this.hovered, "blink");
          this.lockedUntil = signal.t + this.cfg.reactivateMs;
        }
      } else if (duration < this.cfg.blinkMinMs) {
        // Involuntary blink, correctly rejected. Counting these gives us the
        // Midas Touch defence rate to report in the study.
        this.stats.blinksRejected++;
      }
    }

    // Visual feedback: the ring fills as the eyes stay shut, so the user can
    // see how long a "deliberate" blink needs to be.
    this.dwellProgress = this.eyeIsClosed
      ? Math.min(1, (signal.t - this.eyeClosedAt) / this.cfg.blinkMinMs)
      : 0;
  }

  /* ------------------------------------------------------------------ fire */

  _fire(element, mode) {
    this.stats.selections++;
    element.classList.add("ef-fired");
    setTimeout(() => element.classList.remove("ef-fired"), 220);

    this._dispatch("select", {
      element,
      mode,
      point: { ...this.pos },            // after magnetic snapping
      pointRaw: { ...(this.preSnap || this.pos) }, // where the user aimed
    });

    // Also drive a real click so ordinary handlers work unchanged.
    element.click();
  }

  _dispatch(name, detail) {
    window.dispatchEvent(new CustomEvent(`eyeflow:${name}`, { detail }));
  }

  _clearHover() {
    if (this.hovered) this.hovered.classList.remove("ef-hover");
    this.hovered = null;
    this._resetDwell();
  }

  _resetDwell() {
    this.dwellStart = 0;
    this.dwellProgress = 0;
    if (this.ring) this.ring.style.strokeDashoffset = `${this.circumference}`;
  }

  /* ---------------------------------------------------------------- render */

  _render() {
    this.el.style.transform = `translate(${this.pos.x}px, ${this.pos.y}px)`;
    this.ring.style.strokeDashoffset = `${
      this.circumference * (1 - this.dwellProgress)
    }`;
    this.el.classList.toggle("has-target", !!this.hovered);
  }
}
