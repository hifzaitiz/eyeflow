/**
 * EyeFlowSession — the reusable bootstrap.
 *
 * Any page that wants hands-free control does this and nothing else:
 *
 *   const session = new EyeFlowSession({ onFrame: s => {...} });
 *   await session.start({ onStatus: msg => {...} });
 *   // session.pointer is now live and driving the page
 *
 * It owns the camera, the model, the calibration overlay (which it injects
 * itself, so no page has to carry that markup) and the Pointer. Both the
 * lab page and the recipe reader are built on this.
 */

import { FaceTracker } from "./face-tracker.js";
import { Calibrator, loadProfile, clearProfile } from "./calibration.js";
import { Pointer, DEFAULTS } from "./pointer.js";

const CIRC = 2 * Math.PI * 24;

export class EyeFlowSession {
  constructor({ video = null, onFrame = null, pointerOptions = {} } = {}) {
    this.tracker = new FaceTracker();
    this.video = video || this._makeVideo();
    this.profile = loadProfile();
    this.pointer = null;
    this.paused = false;
    this.pointerOptions = pointerOptions;
    this.onFrame = onFrame || (() => {});
    this.started = false;

    this._buildCalibOverlay();

    this.calibrator = new Calibrator({
      holdMs: 1600,
      onPoint: (i, pt) => this._calibPoint(i, pt),
      onProgress: (p) => {
        this.$progress.style.strokeDashoffset = `${CIRC * (1 - p)}`;
      },
      onDone: (profile) => {
        this.profile = profile;
        this.$overlay.classList.remove("is-open");
        this._ensurePointer();
        this.pointer.profile = profile;
        this.pointer.enable();
        this._resolveCalib?.(profile);
      },
    });

    this.tracker.onFrame((s) => this._frame(s));
  }

  /* --------------------------------------------------------------- setup */

  _makeVideo() {
    const v = document.createElement("video");
    v.playsInline = true;
    v.muted = true;
    v.id = "ef-video";
    v.className = "ef-offscreen";
    document.body.appendChild(v);
    return v;
  }

  _buildCalibOverlay() {
    const o = document.createElement("div");
    o.className = "ef-calib";
    o.innerHTML = `
      <div class="ef-calib-msg"></div>
      <div class="ef-calib-dot">
        <svg viewBox="0 0 54 54">
          <circle class="pr-bg" cx="27" cy="27" r="24"></circle>
          <circle class="pr" cx="27" cy="27" r="24"></circle>
        </svg>
        <div class="core"></div>
      </div>
      <div class="ef-calib-step"></div>`;
    document.body.appendChild(o);

    this.$overlay = o;
    this.$msg = o.querySelector(".ef-calib-msg");
    this.$dot = o.querySelector(".ef-calib-dot");
    this.$step = o.querySelector(".ef-calib-step");
    this.$progress = o.querySelector(".pr");
    this.$progress.style.strokeDasharray = `${CIRC}`;
    this.$progress.style.strokeDashoffset = `${CIRC}`;
  }

  _calibPoint(i, pt) {
    this.$msg.textContent = pt.label;
    this.$step.textContent = `Step ${i + 1} of 5`;
    this.$dot.style.left = pt.x * 100 + "%";
    this.$dot.style.top = pt.y * 100 + "%";
    this.$progress.style.strokeDashoffset = `${CIRC}`;
  }

  /* --------------------------------------------------------------- start */

  /**
   * Loads the model, opens the camera, calibrates if needed.
   * Resolves once the pointer is live.
   */
  async start({ onStatus = () => {} } = {}) {
    if (!this.started) {
      onStatus("Loading the face model (first run downloads ~3 MB)…");
      await this.tracker.init(this.video);

      onStatus("Requesting camera…");
      await this.tracker.startCamera();

      this.tracker.start();
      this.started = true;
      onStatus("");
    }

    if (this.profile) {
      this._ensurePointer();
      this.pointer.enable();
      return { calibrated: false, profile: this.profile };
    }

    await this.calibrate();
    return { calibrated: true, profile: this.profile };
  }

  /** Run (or re-run) calibration. Resolves with the new profile. */
  calibrate() {
    this.pointer?.disable();
    this.$overlay.classList.add("is-open");
    this.calibrator.start();
    return new Promise((resolve) => {
      this._resolveCalib = resolve;
    });
  }

  recalibrate() {
    clearProfile();
    this.profile = null;
    return this.calibrate();
  }

  _ensurePointer() {
    if (!this.pointer) {
      this.pointer = new Pointer(this.profile, {
        ...DEFAULTS,
        ...this.pointerOptions,
      });
    }
  }

  /* ------------------------------------------------------------- control */

  pause() {
    this.paused = true;
    this.pointer?.disable();
  }

  resume() {
    this.paused = false;
    this.pointer?.enable();
  }

  toggle() {
    this.paused ? this.resume() : this.pause();
    return this.paused;
  }

  setMode(mode) {
    this.pointer?.setMode(mode);
  }

  setConfig(patch) {
    this.pointer?.setConfig(patch);
  }

  get fps() {
    return this.tracker.fps;
  }

  /* ---------------------------------------------------------------- loop */

  _frame(signal) {
    // Calibration owns the signal while it is running.
    if (this.calibrator.active) {
      this.calibrator.feed(signal);
      this.onFrame(signal, { calibrating: true });
      return;
    }
    if (this.pointer && !this.paused) this.pointer.update(signal);
    this.onFrame(signal, { calibrating: false });
  }
}

export { DEFAULTS };
