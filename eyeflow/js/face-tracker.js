/**
 * FaceTracker — Layer 1 of EyeFlow (sensing).
 *
 * Wraps MediaPipe FaceLandmarker and turns each video frame into a small,
 * clean signal object:
 *
 *   { ok, yaw, pitch, roll, ear, earL, earR, t }
 *
 * Everything above this file deals in those numbers only. No landmark
 * indices leak upward.
 *
 * Nothing is recorded or uploaded: frames go straight from the <video>
 * element into the WASM model in page memory and are discarded.
 */

/* ---- where the runtime and the model come from ----------------------
 * Local copies first, CDN second. The local copies are committed under
 * vendor/ so a demo never depends on the room's wifi; the CDN fallback
 * exists only for the case where someone checks out the source without
 * them.
 *
 * The import has to be dynamic rather than a top-level `import ... from`
 * so that a missing local file can fall through to the CDN instead of
 * killing the whole module.                                            */

const SOURCES = [
  {
    name: "local",
    bundle: new URL("../vendor/vision_bundle.mjs", import.meta.url).href,
    wasm: new URL("../vendor/wasm", import.meta.url).href,
    model: new URL("../vendor/model/face_landmarker.task", import.meta.url).href,
  },
  {
    name: "cdn",
    bundle:
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs",
    wasm: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
    model:
      "https://storage.googleapis.com/mediapipe-models/face_landmarker/" +
      "face_landmarker/float16/1/face_landmarker.task",
  },
];

/* ---- Eye Aspect Ratio landmark indices (MediaPipe 468-point mesh) ----
 * EAR = (vertical eyelid distance) / (horizontal eye width).
 * Open eye ~0.3, closed eye ~0.1. Dividing by width makes it scale-invariant,
 * so leaning closer to the camera does not register as a blink.          */
const EYE = {
  left: { top: 159, bottom: 145, inner: 133, outer: 33 },
  right: { top: 386, bottom: 374, inner: 362, outer: 263 },
};

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function eyeAspectRatio(lm, eye) {
  const vertical = dist(lm[eye.top], lm[eye.bottom]);
  const horizontal = dist(lm[eye.inner], lm[eye.outer]);
  return horizontal === 0 ? 0 : vertical / horizontal;
}

/**
 * Pull yaw / pitch / roll out of MediaPipe's 4x4 facial transformation
 * matrix (column-major). We only need the rotation part.
 *
 * Using the transformation matrix rather than hand-measuring landmark
 * geometry is what makes head pose stable across distances and lighting.
 */
function poseFromMatrix(data) {
  const r02 = data[8];
  const r12 = data[9];
  const r22 = data[10];
  const r10 = data[1];
  const r11 = data[5];

  const pitch = Math.asin(Math.max(-1, Math.min(1, -r12)));
  const yaw = Math.atan2(r02, r22);
  const roll = Math.atan2(r10, r11);
  return { yaw, pitch, roll };
}

export class FaceTracker {
  constructor() {
    this.landmarker = null;
    this.video = null;
    this.stream = null;
    this.running = false;
    this.lastVideoTime = -1;
    this.listeners = new Set();
    this.fps = 0;
    this._frames = 0;
    this._fpsWindowStart = 0;
  }

  /** Subscribe to per-frame signal objects. Returns an unsubscribe fn. */
  onFrame(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  async init(videoEl) {
    this.video = videoEl;

    let lastError;

    for (const src of SOURCES) {
      try {
        const { FaceLandmarker, FilesetResolver } = await import(
          /* @vite-ignore */ src.bundle
        );
        const fileset = await FilesetResolver.forVisionTasks(src.wasm);

        // GPU is faster, but the delegate is not available on every
        // machine or driver. Falling back to CPU costs frames per second,
        // never the demo itself.
        for (const delegate of ["GPU", "CPU"]) {
          try {
            this.landmarker = await FaceLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: src.model, delegate },
              runningMode: "VIDEO",
              numFaces: 1,
              outputFacialTransformationMatrixes: true,
              outputFaceBlendshapes: false,
            });
            this.source = src.name;
            this.delegate = delegate;
            return;
          } catch (err) {
            lastError = err;
          }
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw new Error(
      "Could not load the face model from the local copy or the CDN. " +
        (lastError?.message || lastError || "")
    );
  }

  async startCamera() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._fpsWindowStart = performance.now();
    this._frames = 0;
    requestAnimationFrame(() => this._loop());
  }

  stop() {
    this.running = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
  }

  _emit(signal) {
    for (const fn of this.listeners) fn(signal);
  }

  _loop() {
    if (!this.running) return;

    const now = performance.now();

    // Only run inference when the video actually advanced a frame.
    if (this.video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = this.video.currentTime;

      let result = null;
      try {
        result = this.landmarker.detectForVideo(this.video, now);
      } catch (err) {
        console.warn("[EyeFlow] detect failed", err);
      }

      const hasFace =
        result &&
        result.faceLandmarks &&
        result.faceLandmarks.length > 0 &&
        result.facialTransformationMatrixes &&
        result.facialTransformationMatrixes.length > 0;

      if (hasFace) {
        const lm = result.faceLandmarks[0];
        const { yaw, pitch, roll } = poseFromMatrix(
          result.facialTransformationMatrixes[0].data
        );
        const earL = eyeAspectRatio(lm, EYE.left);
        const earR = eyeAspectRatio(lm, EYE.right);

        this._emit({
          ok: true,
          yaw,
          pitch,
          roll,
          earL,
          earR,
          ear: (earL + earR) / 2,
          t: now,
        });
      } else {
        this._emit({ ok: false, t: now });
      }

      // Rolling FPS, shown in the status bar so tracking health is visible.
      this._frames++;
      if (now - this._fpsWindowStart >= 1000) {
        this.fps = Math.round(
          (this._frames * 1000) / (now - this._fpsWindowStart)
        );
        this._frames = 0;
        this._fpsWindowStart = now;
      }
    }

    requestAnimationFrame(() => this._loop());
  }
}
