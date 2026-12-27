/**
 * fitts.js — the measurement harness (ISO 9241-411 reciprocal tapping).
 *
 * This is the instrument the user study runs on. It is deliberately
 * boring: eleven circles in a ring, one highlighted, select it, repeat.
 *
 * Per trial it records movement time, whether the right target was hit,
 * and — importantly — WHERE the participant was actually pointing before
 * magnetic snapping moved the cursor. Measuring the post-snap position
 * would put every selection dead centre, collapse the spread of hits to
 * zero, and make effective width and throughput meaningless.
 *
 * Conditions: 3 amplitudes x 3 widths = 9, presented in random order.
 */

import { EyeFlowSession } from "./session.js";
import {
  shannonID,
  welfordID,
  linearRegression,
  summarise,
  mean,
} from "./stats.js";

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------- config -- */

const AMPLITUDES = [250, 400, 550]; // centre-to-centre distance, px
const WIDTHS = [40, 70, 120]; // target diameter, px
const N_TARGETS = 11; // ISO standard ring size
const STEP = (N_TARGETS - 1) / 2; // 5 -> each move crosses the ring
const STORE_KEY = "eyeflow.fitts.last";

/* -------------------------------------------------------------- state -- */

let session = null;
let cfg = null;
let plan = [];
let blockIdx = 0;
let trials = []; // every logged trial, all blocks
let aborted = false;

/* block-local */
let order = [];
let seqPos = 0;
let activeIdx = -1;
let prevIdx = -1;
let trialNo = 0;
let blockErrors = 0;
let tActivated = 0;
let geometry = [];
let lastSelectPoint = null;
let practiceBlock = false;

/* ------------------------------------------------------------ planning -- */

function buildPlan() {
  const out = [];
  for (const A of AMPLITUDES)
    for (const W of WIDTHS) out.push({ A, W, nominalA: A });
  return out;
}

function shuffle(a) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

/** The arena may be too small for the biggest ring; clamp and say so. */
function fitAmplitudes() {
  const w = innerWidth;
  const h = innerHeight - 46; // minus the HUD
  const maxW = Math.max(...WIDTHS);
  const maxRadius = Math.min(w, h) / 2 - maxW / 2 - 18;
  const maxA = Math.max(120, Math.floor(maxRadius * 2));
  const clamped = AMPLITUDES.map((A) => Math.min(A, maxA));
  return { clamped, limited: clamped.some((A, i) => A !== AMPLITUDES[i]), maxA };
}

function renderPlan() {
  const { clamped, limited, maxA } = fitAmplitudes();
  const lines = ["  A (px)   W (px)    ID (bits)"];
  for (const A of clamped)
    for (const W of WIDTHS)
      lines.push(
        `  ${String(A).padStart(5)}   ${String(W).padStart(5)}    ` +
          shannonID(A, W).toFixed(2)
      );
  const n = parseInt($("trials").value, 10) || 11;
  lines.push("");
  lines.push(`  9 conditions x ${n} trials = ${9 * n} logged selections`);
  $("plan").textContent = lines.join("\n");

  $("warn").classList.toggle("show", limited);
  if (limited) {
    $("warn").textContent =
      `This window is too small for the full amplitude set — distances are ` +
      `clamped to ${maxA}px. Maximise the window (or press F11) before ` +
      `running a real participant, and keep the window size identical ` +
      `across all participants.`;
  }
}

["trials"].forEach((id) => $(id).addEventListener("input", renderPlan));
addEventListener("resize", renderPlan);
renderPlan();

/* --------------------------------------------------------------- start -- */

$("btn-go").addEventListener("click", async () => {
  const btn = $("btn-go");
  btn.disabled = true;

  const { clamped } = fitAmplitudes();
  cfg = {
    participant: $("pid").value.trim() || "P00",
    method: $("method").value,
    // Snapping is a property of the head pointer. In the mouse baseline
    // it does not exist, so it is recorded as off rather than as the
    // value of a dropdown that had no effect.
    snapping: $("snap").value === "on" && $("method").value !== "mouse",
    trialsPerCondition: Math.max(5, parseInt($("trials").value, 10) || 11),
    practice: $("practice").checked,
    amplitudes: clamped,
    startedAt: new Date().toISOString(),
  };

  try {
    if (cfg.method !== "mouse") {
      session = new EyeFlowSession({
        pointerOptions: { snapRadius: cfg.snapping ? 120 : 0 },
      });
      session.onFrame = (signal, { calibrating }) => {
        if (calibrating) return;
        $("hud-led").classList.toggle("ok", signal.ok);
        $("hud-face").textContent = signal.ok ? "tracking" : "no face";
      };
      await session.start({
        onStatus: (m) => ($("setup-status").textContent = m),
      });
      session.setMode(cfg.method);
    } else {
      $("hud-led").classList.add("ok");
      $("hud-face").textContent = "mouse";
    }
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    $("setup-status").textContent =
      err && err.name === "NotAllowedError"
        ? "Camera permission denied. Allow it and try again."
        : "Could not start: " + (err?.message || err);
    return;
  }

  plan = shuffle(buildPlan()).map((c, i) => ({
    ...c,
    A: cfg.amplitudes[AMPLITUDES.indexOf(c.nominalA)] ?? c.A,
    index: i,
  }));

  trials = [];
  blockIdx = 0;
  aborted = false;
  showScreen("task");

  if (cfg.practice) {
    practiceBlock = true;
    startBlock({ A: cfg.amplitudes[1], W: WIDTHS[1], index: -1 }, true);
  } else {
    practiceBlock = false;
    startBlock(plan[0]);
  }
});

/* -------------------------------------------------------------- blocks -- */

function startBlock(cond, isPractice = false) {
  practiceBlock = isPractice;
  $("between").classList.remove("show");

  const arena = $("arena");
  arena.innerHTML = "";
  geometry = [];

  const rect = arena.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const radius = cond.A / 2;

  for (let i = 0; i < N_TARGETS; i++) {
    const ang = (i / N_TARGETS) * Math.PI * 2 - Math.PI / 2;
    const x = cx + radius * Math.cos(ang);
    const y = cy + radius * Math.sin(ang);

    const b = document.createElement("button");
    b.className = "t";
    b.dataset.ef = "";
    b.dataset.i = i;
    b.style.width = cond.W + "px";
    b.style.height = cond.W + "px";
    b.style.left = x - cond.W / 2 + "px";
    b.style.top = y - cond.W / 2 + "px";
    arena.appendChild(b);

    // Page coordinates, which is what the pointer reports in.
    geometry.push({ x: x + rect.left, y: y + rect.top, el: b });
  }

  // Standard ISO order: each selection crosses the ring.
  order = [];
  let cur = 0;
  for (let k = 0; k < N_TARGETS; k++) {
    order.push(cur);
    cur = (cur + STEP) % N_TARGETS;
  }

  currentCondition = cond;
  seqPos = 0;
  trialNo = 0;
  blockErrors = 0;
  prevIdx = -1;
  activeIdx = -1;

  updateHud();
  activateNext(); // first selection just gets the participant onto the ring
}

let currentCondition = null;

function activateNext() {
  if (activeIdx >= 0) geometry[activeIdx].el.classList.remove("active");
  prevIdx = activeIdx;
  activeIdx = order[seqPos % order.length];
  seqPos++;
  geometry[activeIdx].el.classList.add("active");
  tActivated = performance.now();
}

function updateHud() {
  const total = plan.length;
  $("hud-block").textContent = practiceBlock
    ? "Practice"
    : `Block ${blockIdx + 1} of ${total}`;
  $("hud-trial").textContent = `Trial ${trialNo} of ${cfg.trialsPerCondition}`;
  $("hud-cond").textContent = `A ${currentCondition.A} · W ${currentCondition.W}`;
  $("hud-err").textContent = `${blockErrors} error${blockErrors === 1 ? "" : "s"}`;
}

/* ---------------------------------------------------------- selection -- */

// The pointer dispatches this BEFORE it calls element.click(), so the
// click handler below can read where the user was really aiming.
window.addEventListener("eyeflow:select", (e) => {
  lastSelectPoint = e.detail.pointRaw || e.detail.point;
});

$("arena").addEventListener("click", (e) => {
  const el = e.target.closest(".t");
  if (!el || !currentCondition) return;

  const clickedIdx = parseInt(el.dataset.i, 10);
  const now = performance.now();

  // Mouse condition reports its own coordinates; pointer conditions use
  // the pre-snap position captured above.
  const pt =
    cfg.method === "mouse"
      ? { x: e.clientX, y: e.clientY }
      : lastSelectPoint || { x: e.clientX, y: e.clientY };

  // The very first selection of a block is not a measured trial — it only
  // gets the participant onto the ring, with no defined starting point.
  if (prevIdx < 0) {
    activateNext();
    return;
  }

  const from = geometry[prevIdx];
  const to = geometry[activeIdx];

  const vx = to.x - from.x;
  const vy = to.y - from.y;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;

  // dx: signed distance from the target centre ALONG the movement axis.
  // Positive = overshoot. This is what effective width is computed from.
  const dx = (pt.x - to.x) * ux + (pt.y - to.y) * uy;

  // Actual distance travelled, used for effective amplitude.
  const aActual = Math.hypot(pt.x - from.x, pt.y - from.y);

  const error = clickedIdx !== activeIdx;
  if (error) {
    blockErrors++;
    el.classList.add("bad");
    setTimeout(() => el.classList.remove("bad"), 200);
  }

  if (!practiceBlock) {
    trials.push({
      participant: cfg.participant,
      method: cfg.method,
      snapping: cfg.snapping ? 1 : 0,
      snapRadius: session ? session.pointer.cfg.snapRadius : 0,
      dwellMs: session ? session.pointer.cfg.dwellMs : "",
      blinkMinMs: session ? session.pointer.cfg.blinkMinMs : "",
      gain: session ? session.pointer.cfg.gain : "",
      minCutoff: session ? session.pointer.cfg.minCutoff : "",
      beta: session ? session.pointer.cfg.beta : "",
      block: blockIdx + 1,
      A: currentCondition.A,
      W: currentCondition.W,
      ID_shannon: shannonID(currentCondition.A, currentCondition.W),
      ID_welford: welfordID(currentCondition.A, currentCondition.W),
      trial: trialNo + 1,
      mt: now - tActivated,
      dx,
      aActual,
      error,
      fromX: from.x, fromY: from.y,
      toX: to.x, toY: to.y,
      clickX: pt.x, clickY: pt.y,
      t: new Date().toISOString(),
    });
    autosave();
  }

  trialNo++;
  updateHud();

  if (trialNo >= cfg.trialsPerCondition) {
    endBlock();
    return;
  }
  activateNext();
}, true);

function endBlock() {
  geometry[activeIdx]?.el.classList.remove("active");
  currentCondition = null;

  const isLast = !practiceBlock && blockIdx >= plan.length - 1;

  if (isLast) {
    finish();
    return;
  }

  $("between-title").textContent = practiceBlock
    ? "Practice done"
    : `Block ${blockIdx + 1} of ${plan.length} complete`;
  $("between-sub").textContent = practiceBlock
    ? "The real session starts next. Nine blocks, same task."
    : "Rest for a moment. Continue when you are ready.";
  $("between").classList.add("show");
}

$("btn-continue").addEventListener("click", () => {
  if (practiceBlock) {
    practiceBlock = false;
    blockIdx = 0;
    startBlock(plan[0]);
  } else {
    blockIdx++;
    startBlock(plan[blockIdx]);
  }
});

$("btn-abort").addEventListener("click", abort);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") abort();
});

function abort() {
  if (!cfg || $("results").classList.contains("is-active")) return;
  aborted = true;
  session?.pause();
  finish();
}

/* ------------------------------------------------------------ persist -- */

function autosave() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ cfg, trials }));
  } catch {
    /* quota or private mode — the CSV download is the real safety net */
  }
}

$("btn-recover").addEventListener("click", (e) => {
  e.preventDefault();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return ($("setup-status").textContent = "No saved session found.");
    const data = JSON.parse(raw);
    cfg = data.cfg;
    trials = data.trials;
    if (!trials.length)
      return ($("setup-status").textContent = "Saved session has no trials.");
    finish(true);
  } catch {
    $("setup-status").textContent = "Could not read the saved session.";
  }
});

/* ------------------------------------------------------------ results -- */

function finish(recovered = false) {
  session?.pause();
  showScreen("results");

  $("res-meta").textContent =
    `${cfg.participant}  —  ${labelMethod(cfg.method)}  —  ` +
    (cfg.method === "mouse"
      ? "no snapping (baseline)"
      : `snapping ${cfg.snapping ? "on" : "off"}`) +
    `  —  ${trials.length} trials` +
    (aborted ? "  —  aborted early" : "") +
    (recovered ? "  —  recovered from storage" : "");

  // Group by condition.
  const byCond = new Map();
  for (const t of trials) {
    const k = `${t.A}x${t.W}`;
    if (!byCond.has(k)) byCond.set(k, []);
    byCond.get(k).push(t);
  }

  const rows = [...byCond.entries()]
    .map(([k, ts]) => {
      const s = summarise(ts);
      return {
        key: k,
        A: ts[0].A,
        W: ts[0].W,
        ID: ts[0].ID_shannon,
        ...s,
      };
    })
    .sort((a, b) => a.ID - b.ID);

  // Regression on condition means — the standard way to report the fit.
  const fit = linearRegression(rows.map((r) => ({ x: r.ID, y: r.meanMT })));

  const allHits = trials.filter((t) => !t.error);
  const overallTP = mean(rows.map((r) => r.throughput));
  const overallErr = trials.length
    ? (trials.length - allHits.length) / trials.length
    : 0;

  $("headline").innerHTML = `
    ${kpi(overallTP.toFixed(2), "bits/s", "Throughput")}
    ${kpi(fit.r2.toFixed(3), "", "R² of fit")}
    ${kpi((overallErr * 100).toFixed(1), "%", "Error rate")}
    ${kpi(Math.round(mean(allHits.map((t) => t.mt))), "ms", "Mean movement time")}
    ${kpi(Math.round(fit.b), "ms/bit", "Slope b")}`;

  $("fit-eq").textContent =
    `MT = ${fit.a.toFixed(1)} + ${fit.b.toFixed(1)} × ID    ` +
    `(R² = ${fit.r2.toFixed(3)}, n = ${fit.n} conditions)`;

  drawPlot(rows, fit);
  drawTable(rows);
}

const labelMethod = (m) =>
  ({ dwell: "Dwell to click", blink: "Blink to click", mouse: "Mouse" }[m] || m);

const kpi = (n, unit, label) =>
  `<div class="kpi"><div class="n">${n}<small>${unit}</small></div>
   <div class="l">${label}</div></div>`;

function drawTable(rows) {
  const head = `<thead><tr>
    <th>Condition</th><th>ID</th><th>n</th><th>MT ms</th><th>SD</th>
    <th>Err %</th><th>We</th><th>IDe</th><th>TP</th></tr></thead>`;
  const body = rows
    .map(
      (r) => `<tr>
        <td>A ${r.A} · W ${r.W}</td>
        <td>${r.ID.toFixed(2)}</td>
        <td>${r.n}</td>
        <td>${Math.round(r.meanMT)}</td>
        <td>${Math.round(r.sdMT)}</td>
        <td>${(r.errorRate * 100).toFixed(1)}</td>
        <td>${r.We.toFixed(1)}</td>
        <td>${r.IDe.toFixed(2)}</td>
        <td>${r.throughput.toFixed(2)}</td>
      </tr>`
    )
    .join("");
  $("table").innerHTML = head + "<tbody>" + body + "</tbody>";
}

/** Scatter of condition means with the fitted line. Plain SVG, no library. */
function drawPlot(rows, fit) {
  const W = 560;
  const H = 360;
  const m = { l: 56, r: 16, t: 14, b: 42 };

  if (!rows.length) return ($("plot").innerHTML = "");

  const xs = rows.map((r) => r.ID);
  const ys = rows.map((r) => r.meanMT);
  const x0 = Math.min(...xs) - 0.3;
  const x1 = Math.max(...xs) + 0.3;
  const y0 = 0;
  const y1 = Math.max(...ys) * 1.15;

  const px = (v) => m.l + ((v - x0) / (x1 - x0)) * (W - m.l - m.r);
  const py = (v) => H - m.b - ((v - y0) / (y1 - y0)) * (H - m.t - m.b);

  let g = "";

  // y grid + labels
  const ticks = 5;
  for (let i = 0; i <= ticks; i++) {
    const v = y0 + ((y1 - y0) * i) / ticks;
    g += `<line class="gr" x1="${m.l}" y1="${py(v)}" x2="${W - m.r}" y2="${py(v)}"/>`;
    g += `<text class="lbl" x="${m.l - 8}" y="${py(v) + 3.5}" text-anchor="end">${Math.round(v)}</text>`;
  }
  // x labels
  for (let i = 0; i <= 4; i++) {
    const v = x0 + ((x1 - x0) * i) / 4;
    g += `<text class="lbl" x="${px(v)}" y="${H - m.b + 16}" text-anchor="middle">${v.toFixed(1)}</text>`;
  }

  g += `<line class="ax" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;
  g += `<line class="ax" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;

  // fitted line
  const fy0 = fit.a + fit.b * x0;
  const fy1 = fit.a + fit.b * x1;
  g += `<line class="fit" x1="${px(x0)}" y1="${py(fy0)}" x2="${px(x1)}" y2="${py(fy1)}"/>`;

  // points
  for (const r of rows)
    g += `<circle class="pt" cx="${px(r.ID)}" cy="${py(r.meanMT)}" r="5"/>`;

  g += `<text class="lbl" x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle">Index of Difficulty (bits)</text>`;
  g += `<text class="lbl" transform="translate(14,${(H - m.b) / 2}) rotate(-90)" text-anchor="middle">Movement time (ms)</text>`;

  $("plot").innerHTML = `<svg viewBox="0 0 ${W} ${H}">${g}</svg>`;
}

/* ---------------------------------------------------------------- CSV -- */

const CSV_COLUMNS = [
  "participant", "method", "snapping", "snapRadius", "dwellMs", "blinkMinMs",
  "gain", "minCutoff", "beta", "block", "A", "W", "ID_shannon", "ID_welford",
  "trial", "mt", "dx", "aActual", "error",
  "fromX", "fromY", "toX", "toY", "clickX", "clickY", "t",
];

$("btn-csv").addEventListener("click", () => {
  const esc = (v) =>
    typeof v === "string" && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

  const lines = [CSV_COLUMNS.join(",")];
  for (const t of trials)
    lines.push(
      CSV_COLUMNS.map((c) => {
        const v = t[c];
        if (typeof v === "number") return Number.isInteger(v) ? v : v.toFixed(4);
        if (typeof v === "boolean") return v ? 1 : 0;
        return esc(v ?? "");
      }).join(",")
    );

  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `eyeflow_${cfg.participant}_${cfg.method}_${
    cfg.snapping ? "snap" : "nosnap"
  }.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$("btn-again").addEventListener("click", () => location.reload());

/* -------------------------------------------------------------- utils -- */

function showScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.toggle("is-active", s.id === id));
}

/* Dev/preview: fitts.html?demo=1 fabricates a plausible dataset so the
   results screen, the plot and the CSV can be checked without a
   participant. Never use it for real data. */
if (new URLSearchParams(location.search).has("demo")) {
  cfg = {
    participant: "DEMO",
    method: "dwell",
    snapping: true,
    trialsPerCondition: 11,
    amplitudes: AMPLITUDES,
  };
  trials = [];
  for (const A of AMPLITUDES)
    for (const W of WIDTHS) {
      const id = shannonID(A, W);
      for (let i = 0; i < 11; i++) {
        const noise = (Math.random() - 0.5) * 180;
        trials.push({
          participant: "DEMO", method: "dwell", snapping: 1, snapRadius: 120,
          dwellMs: 1000, blinkMinMs: 250, gain: 1.6, minCutoff: 1, beta: 0.012,
          block: 1, A, W,
          ID_shannon: id, ID_welford: welfordID(A, W),
          trial: i + 1,
          mt: 480 + 310 * id + noise,
          dx: (Math.random() - 0.5) * W * 0.8,
          aActual: A + (Math.random() - 0.5) * 20,
          error: Math.random() < 0.05,
          fromX: 0, fromY: 0, toX: 0, toY: 0, clickX: 0, clickY: 0,
          t: new Date().toISOString(),
        });
      }
    }
  addEventListener("DOMContentLoaded", () => finish());
}
