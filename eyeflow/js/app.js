/**
 * app.js — the lab page.
 *
 * Target practice plus every tuning control, used for feeling the
 * interaction out and for running conditions during the user study.
 * All the camera/calibration machinery lives in session.js.
 */

import { EyeFlowSession } from "./session.js";

const $ = (id) => document.getElementById(id);

const session = new EyeFlowSession({
  video: $("video"),
  onFrame: (signal, { calibrating }) => {
    if (!calibrating) paintStatus(signal);
  },
});

/* ------------------------------------------------------------- screens -- */

function show(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.toggle("is-active", s.id === id));
}

let toastTimer = null;
function toast(msg, ms = 2200) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

/* -------------------------------------------------------------- preview -- */

/**
 * Preview mode: lab.html?preview=1 opens the lab with no camera and no
 * pointer, driven by the mouse. It exists so that a dead webcam, a denied
 * permission or a machine with no camera at all cannot strand a
 * demonstration: the layout, the tuning panel and the scoring all still
 * work, and only the hands-free control is missing.
 */
const PREVIEW = new URLSearchParams(location.search).has("preview");

if (PREVIEW) {
  addEventListener("DOMContentLoaded", () => {
    show("screen-app");
    bindControls();
    buildGrid();
    nextTarget();

    $("txt-face").textContent = "preview";
    $("txt-fps").textContent = "--";
    $("r-thr").textContent = "--";

    // No pointer means no eyeflow:select, so a plain click stands in for
    // one. The scoring path below is then exactly the same path the real
    // pointer drives.
    $("grid").addEventListener("click", (e) => {
      const tile = e.target.closest(".tile");
      if (!tile) return;
      window.dispatchEvent(
        new CustomEvent("eyeflow:select", {
          detail: { element: tile, mode: "preview" },
        })
      );
    });

    toast("Preview mode - camera off, mouse enabled.", 3200);
  });
}

/* --------------------------------------------------------------- start -- */

$("btn-start").addEventListener("click", async () => {
  const btn = $("btn-start");
  const status = $("intro-status");
  btn.disabled = true;

  try {
    const { calibrated } = await session.start({
      onStatus: (m) => (status.textContent = m),
    });
    show("screen-app");
    bindControls();
    buildGrid();
    nextTarget();
    $("r-thr").textContent = session.profile.earThreshold.toFixed(3);
    toast(
      calibrated
        ? "Calibrated. You are in control now."
        : "Using your saved calibration — press Recalibrate to redo it."
    );
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    status.textContent =
      err && err.name === "NotAllowedError"
        ? "Camera permission denied. Allow it in the address bar and try again."
        : "Could not start: " + (err?.message || err);
  }
});

/* ------------------------------------------------------------ controls -- */

let bound = false;
function bindControls() {
  if (bound) return;
  bound = true;

  $("btn-recalib").addEventListener("click", async () => {
    if (PREVIEW) return toast("Calibration needs the camera. Reload without ?preview=1.");
    await session.recalibrate();
    $("r-thr").textContent = session.profile.earThreshold.toFixed(3);
    toast("Recalibrated.");
  });

  $("btn-pause").addEventListener("click", () => {
    if (PREVIEW) return toast("Nothing to pause in preview - the pointer is off.");
    const paused = session.toggle();
    $("btn-pause").textContent = paused ? "Resume" : "Pause";
    toast(paused ? "Pointer paused." : "Pointer active.");
  });

  document.querySelectorAll("#mode-switch button").forEach((b) => {
    b.addEventListener("click", () => {
      document
        .querySelectorAll("#mode-switch button")
        .forEach((x) => x.classList.toggle("on", x === b));
      session.setMode(b.dataset.mode);
      toast(
        b.dataset.mode === "dwell"
          ? "Dwell mode — hold the cursor on a target."
          : "Blink mode — look, then blink deliberately."
      );
    });
  });

  const slider = (id, valId, key, fmt) => {
    const el = $(id);
    el.addEventListener("input", () => {
      const v = parseFloat(el.value);
      $(valId).textContent = fmt(v);
      session.setConfig({ [key]: v });
    });
  };

  slider("s-dwell", "v-dwell", "dwellMs", (v) => v);
  slider("s-blink", "v-blink", "blinkMinMs", (v) => v);
  slider("s-snap", "v-snap", "snapRadius", (v) => v);
  slider("s-gain", "v-gain", "gain", (v) => v.toFixed(2));
  slider("s-mc", "v-mc", "minCutoff", (v) => v.toFixed(2));
  slider("s-beta", "v-beta", "beta", (v) => v.toFixed(3));
}

/* -------------------------------------------------------- target game -- */

const TILES = [
  ["Home", "main view"],
  ["Search", "find anything"],
  ["Messages", "3 unread"],
  ["Calendar", "2 events"],
  ["Files", "recent"],
  ["Photos", "album"],
  ["Music", "playlist"],
  ["Notes", "draft"],
  ["Settings", "preferences"],
  ["Profile", "account"],
  ["Help", "support"],
  ["Sign out", "end session"],
];

let targetIndex = -1;
let targetShownAt = 0;
const score = { hits: 0, miss: 0, times: [] };

function buildGrid() {
  const g = $("grid");
  if (g.children.length) return;
  TILES.forEach(([name, sub], i) => {
    const b = document.createElement("button");
    b.className = "tile";
    b.dataset.ef = "";
    b.dataset.index = i;
    b.innerHTML = `${name}<small>${sub}</small>`;
    g.appendChild(b);
  });
}

function nextTarget() {
  document
    .querySelectorAll(".tile")
    .forEach((t) => t.classList.remove("target"));
  let i;
  do {
    i = Math.floor(Math.random() * TILES.length);
  } while (i === targetIndex && TILES.length > 1);
  targetIndex = i;
  document.querySelector(`.tile[data-index="${i}"]`).classList.add("target");
  targetShownAt = performance.now();
}

window.addEventListener("eyeflow:select", (e) => {
  const el = e.detail.element;
  if (!el.classList.contains("tile")) return;

  if (parseInt(el.dataset.index, 10) === targetIndex) {
    score.hits++;
    score.times.push(performance.now() - targetShownAt);
    nextTarget();
  } else {
    score.miss++;
    toast("Wrong tile — the highlighted one is the target.", 1400);
  }
  renderScore();
});

window.addEventListener("eyeflow:cancel", renderScore);

function renderScore() {
  $("sc-hits").textContent = score.hits;
  $("sc-miss").textContent = score.miss;
  $("sc-cancel").textContent = session.pointer ? session.pointer.stats.cancels : 0;
  $("sc-time").textContent = score.times.length
    ? (
        score.times.reduce((a, b) => a + b, 0) /
        score.times.length /
        1000
      ).toFixed(2) + "s"
    : "—";
}

/* -------------------------------------------------------------- status -- */

let lastPaint = 0;
function paintStatus(signal) {
  if (signal.t - lastPaint < 120) return;
  lastPaint = signal.t;

  $("led-face").classList.toggle("ok", signal.ok);
  $("txt-face").textContent = signal.ok ? "tracking" : "no face";
  $("txt-fps").textContent = session.fps;

  if (signal.ok) {
    $("r-yaw").textContent = signal.yaw.toFixed(3);
    $("r-pitch").textContent = signal.pitch.toFixed(3);
    $("r-ear").textContent = signal.ear.toFixed(3);
    if (session.pointer)
      $("r-rej").textContent = session.pointer.stats.blinksRejected;
  }
}

/* Escape hatches, so you are never trapped during a demo. */
addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    session.pause();
    $("btn-pause").textContent = "Resume";
    toast("Pointer paused (Esc).");
  }
  if (e.key === "c" && e.ctrlKey) session.recalibrate();
});
