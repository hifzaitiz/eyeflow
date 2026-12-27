/**
 * recipe.js — Layer 3, the demonstration application.
 *
 * A step-by-step cooking reader driven entirely by head and blinks.
 *
 * Why a recipe reader and not an abstract test page: the situational
 * impairment it solves (hands covered in food, phone across the counter)
 * needs no explanation to an observer. Someone watching the demo
 * understands the problem in about two seconds, which is exactly what a
 * demonstration application has to do.
 *
 * Design constraints that follow from head pointing, visible in the CSS:
 *   - four large actions, never more, so snapping is never ambiguous
 *   - targets ~92px tall: spend Fitts's Law instead of fighting it
 *   - the ingredient list is a drawer, not a column, so it does not add
 *     eleven competing targets to the main screen
 */

import { EyeFlowSession } from "./session.js";

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------- recipe -- */

const RECIPE = {
  title: "Chicken Karahi",
  ingredients: [
    "1 kg chicken, bone-in, cut small",
    "½ cup cooking oil",
    "2 tbsp ginger-garlic paste",
    "4 medium tomatoes, chopped",
    "1 tsp salt",
    "1 tsp red chilli powder",
    "1 tbsp coriander seeds, crushed",
    "½ tsp black pepper, crushed",
    "2-inch ginger, julienned",
    "4 green chillies, slit",
    "Fresh coriander to finish",
  ],
  steps: [
    {
      text: "Heat half a cup of oil in a karahi over high heat.",
      note: "A wide, heavy pan works just as well. The oil should shimmer but not smoke.",
    },
    {
      text: "Add the chicken and fry until it turns pale and releases its water.",
      note: "Keep the heat high and stir occasionally. The water that comes out will cook off later — do not drain it.",
      timer: 300,
    },
    {
      text: "Stir in the ginger-garlic paste and cook until the raw smell goes.",
      note: "It will stop smelling sharp and start smelling nutty. That is your cue.",
      timer: 120,
    },
    {
      text: "Add the chopped tomatoes, cover, and let them break down completely.",
      note: "Lower the heat slightly once covered so the tomatoes steam rather than fry.",
      timer: 480,
    },
    {
      text: "Uncover and mash the tomatoes, then add salt, red chilli, crushed coriander and black pepper.",
      note: "Mash against the side of the pan with your spoon. The sauce should turn thick and glossy.",
    },
    {
      text: "Cook on high heat until the oil separates and rises to the surface.",
      note: "This is the step people rush. Wait for a clear ring of oil around the edge — that is when the masala is done.",
      timer: 360,
    },
    {
      text: "Add the julienned ginger and green chillies, and stir through.",
      note: "Keep some ginger back for the top. It should stay sharp and fresh, not cooked soft.",
      timer: 120,
    },
    {
      text: "Rest off the heat, then finish with fresh coriander and the remaining ginger.",
      note: "Resting lets the sauce tighten around the chicken. Serve straight from the pan with naan.",
      timer: 180,
    },
  ],
};

/* ------------------------------------------------------------ session -- */

const session = new EyeFlowSession({
  pointerOptions: {
    // The reader has few, large targets, so a wider snap radius is safe
    // here and makes the interaction noticeably more forgiving.
    snapRadius: 120,
  },
  onFrame: (signal, { calibrating }) => {
    if (calibrating) return;
    if (signal.t - lastPaint > 150) {
      lastPaint = signal.t;
      $("led").classList.toggle("ok", signal.ok);
      $("led-txt").textContent = signal.ok ? "tracking" : "no face";
    }
  },
});

let lastPaint = 0;

/**
 * Preview mode: recipe.html?preview=1 opens the reader with no camera and
 * no pointer, so the interface can be developed, screenshotted for the
 * report, and clicked through with a mouse. Everything except the
 * hands-free control works exactly as it does in the real thing.
 */
const PREVIEW = new URLSearchParams(location.search).has("preview");

if (PREVIEW) {
  addEventListener("DOMContentLoaded", () => {
    showScreen("reader");
    buildIngredients();
    buildProgress();
    render();
    bindControls();
    $("led-txt").textContent = "preview";
    toast("Preview mode — camera off, mouse enabled.", 3200);
  });
}

$("btn-begin").addEventListener("click", async () => {
  const btn = $("btn-begin");
  btn.disabled = true;
  try {
    await session.start({ onStatus: (m) => ($("gate-status").textContent = m) });
    showScreen("reader");
    buildIngredients();
    buildProgress();
    render();
    bindControls();
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    $("gate-status").textContent =
      err && err.name === "NotAllowedError"
        ? "Camera permission denied. Allow it in the address bar and try again."
        : "Could not start: " + (err?.message || err);
  }
});

/* ------------------------------------------------------------- screens -- */

function showScreen(id) {
  document
    .querySelectorAll(".screen")
    .forEach((s) => s.classList.toggle("is-active", s.id === id));
}

let toastTimer = null;
function toast(msg, ms = 2000) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms);
}

/* --------------------------------------------------------------- state -- */

let stepIndex = 0;
const checked = new Set();
let voiceOn = false;

/* -------------------------------------------------------- ingredients -- */

function buildIngredients() {
  const list = $("ing-list");
  list.innerHTML = "";
  RECIPE.ingredients.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "ing";
    b.dataset.ef = "";
    b.dataset.i = i;
    b.innerHTML = `<span class="box"></span><span class="label">${name}</span>`;
    b.addEventListener("click", () => toggleIngredient(i, b));
    list.appendChild(b);
  });
  updateIngCount();
}

function toggleIngredient(i, el) {
  if (checked.has(i)) checked.delete(i);
  else checked.add(i);
  el.classList.toggle("checked", checked.has(i));
  updateIngCount();
}

function updateIngCount() {
  $("ing-count").textContent = `${checked.size} of ${RECIPE.ingredients.length} ready`;
}

/* ------------------------------------------------------------- progress -- */

function buildProgress() {
  const p = $("progress");
  p.innerHTML = "";
  RECIPE.steps.forEach(() => p.appendChild(document.createElement("i")));
}

/* --------------------------------------------------------------- render -- */

function render() {
  const step = RECIPE.steps[stepIndex];

  $("step-no").textContent = `Step ${stepIndex + 1} of ${RECIPE.steps.length}`;
  $("step-text").textContent = step.text;
  $("step-note").textContent = step.note || "";
  $("scroller").scrollTop = 0;

  // Re-trigger the turn animation. Removing the class, forcing a reflow
  // and adding it back is the only reliable way to restart a CSS
  // animation on an element that never leaves the DOM.
  const sc = $("scroller");
  sc.classList.remove("turned");
  void sc.offsetWidth;
  sc.classList.add("turned");

  // Seeing the next step without selecting anything is the hands-free
  // equivalent of glancing down the page: it costs no interaction.
  const after = RECIPE.steps[stepIndex + 1];
  $("upnext").innerHTML = "";
  if (after) {
    const b = document.createElement("b");
    b.textContent = `Next, step ${stepIndex + 2}`;
    $("upnext").append(b, document.createTextNode(after.text));
  }

  [...$("progress").children].forEach((el, i) => {
    el.classList.toggle("done", i < stepIndex);
    el.classList.toggle("now", i === stepIndex);
  });

  $("a-back").disabled = stepIndex === 0;

  const last = stepIndex === RECIPE.steps.length - 1;
  $("a-next").querySelector("small").textContent = last
    ? "finish"
    : `step ${stepIndex + 2} of ${RECIPE.steps.length}`;
  $("a-next").childNodes[0].nodeValue = last ? "Finish" : "Next";

  // Timer button reflects whether THIS step has a timer.
  const t = $("a-timer");
  if (step.timer) {
    t.disabled = false;
    $("timer-sub").textContent = running
      ? "tap to stop"
      : `start ${fmt(step.timer)}`;
  } else {
    t.disabled = true;
    $("timer-sub").textContent = "no timer here";
  }

  speak(step.text);
}

/* ---------------------------------------------------------------- timer -- */

let running = false;
let remaining = 0;
let ticker = null;

function fmt(s) {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function startTimer(seconds) {
  stopTimer(true);
  running = true;
  remaining = seconds;
  $("timer-chip").classList.add("on");
  $("timer-chip").classList.remove("done");
  paintTimer();

  ticker = setInterval(() => {
    remaining--;
    paintTimer();
    if (remaining <= 0) finishTimer();
  }, 1000);

  render();
  toast(`Timer started — ${fmt(seconds)}`);
}

function paintTimer() {
  $("timer-txt").textContent = fmt(Math.max(0, remaining));
}

function stopTimer(silent = false) {
  clearInterval(ticker);
  ticker = null;
  running = false;
  $("timer-chip").classList.remove("on", "done");
  if (!silent) {
    render();
    toast("Timer stopped.");
  }
}

function finishTimer() {
  clearInterval(ticker);
  ticker = null;
  running = false;
  $("timer-chip").classList.add("done");
  $("timer-txt").textContent = "DONE";
  beep();
  speak("Timer finished.");
  toast("Timer finished.", 4000);
  render();
}

/**
 * A short two-tone chime, synthesised rather than loaded, so the project
 * stays dependency-free and works offline.
 */
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1180].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain).connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.22;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  } catch {
    /* audio blocked — the visual flash still fires */
  }
}

/* ---------------------------------------------------------------- voice -- */

/**
 * Speech OUTPUT only. Voice *commands* are out of scope for this project;
 * reading the step aloud is just another feedback channel, and it is the
 * one that actually matters when you are looking at a pan and not a screen.
 */
function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

/* ------------------------------------------------------------- controls -- */

function bindControls() {
  $("a-next").addEventListener("click", () => {
    if (stepIndex === RECIPE.steps.length - 1) {
      stopTimer(true);
      showScreen("done");
      speak("All done. The karahi is ready.");
      return;
    }
    stepIndex++;
    render();
  });

  $("a-back").addEventListener("click", () => {
    if (stepIndex === 0) return;
    stepIndex--;
    render();
  });

  $("a-ing").addEventListener("click", () => {
    const open = $("drawer").classList.toggle("open");
    toast(open ? "Ingredients open." : "Ingredients closed.");
  });

  $("a-timer").addEventListener("click", () => {
    const step = RECIPE.steps[stepIndex];
    if (!step.timer) return;
    running ? stopTimer() : startTimer(step.timer);
  });

  $("a-restart").addEventListener("click", () => {
    stepIndex = 0;
    checked.clear();
    document
      .querySelectorAll(".ing")
      .forEach((el) => el.classList.remove("checked"));
    updateIngCount();
    showScreen("reader");
    render();
  });

  $("m-mode").addEventListener("click", () => {
    if (!session.pointer) return toast("Pointer is not running (preview mode).");
    const next = session.pointer.cfg.mode === "dwell" ? "blink" : "dwell";
    session.setMode(next);
    $("m-mode").textContent = `Mode: ${next === "dwell" ? "Dwell" : "Blink"}`;
    toast(
      next === "dwell"
        ? "Dwell mode — hold the cursor on a button."
        : "Blink mode — look, then blink deliberately."
    );
  });

  $("m-voice").addEventListener("click", () => {
    voiceOn = !voiceOn;
    $("m-voice").textContent = `Read aloud: ${voiceOn ? "on" : "off"}`;
    $("m-voice").classList.toggle("on", voiceOn);
    if (voiceOn) speak(RECIPE.steps[stepIndex].text);
    else speechSynthesis.cancel();
  });

  $("m-recal").addEventListener("click", () => {
    if (!session.pointer) return toast("Pointer is not running (preview mode).");
    session.recalibrate();
  });

  $("m-pause").addEventListener("click", () => {
    if (!session.pointer) return toast("Pointer is not running (preview mode).");
    const paused = session.toggle();
    $("m-pause").textContent = paused ? "Resume" : "Pause";
    toast(paused ? "Pointer paused." : "Pointer active.");
  });

  buildScrollButtons();

  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      session.pause();
      $("m-pause").textContent = "Resume";
      toast("Pointer paused (Esc).");
    }
  });
}

/* --------------------------------------------------------- scrolling --- */

/**
 * A long note can overflow. With no hands there is no scroll wheel, so
 * the page grows its own scroll targets — and only when they are needed,
 * because an always-visible pair would be two more snap candidates
 * competing with the real actions.
 */
function buildScrollButtons() {
  const wrap = document.createElement("div");
  wrap.className = "scroll-btns";
  wrap.innerHTML = `
    <button class="scroll-btn" data-ef data-dir="-1" aria-label="Scroll up">▲</button>
    <button class="scroll-btn" data-ef data-dir="1" aria-label="Scroll down">▼</button>`;
  $("reader").querySelector(".main").appendChild(wrap);

  wrap.querySelectorAll(".scroll-btn").forEach((b) => {
    b.addEventListener("click", () => {
      $("scroller").scrollBy({ top: 220 * parseInt(b.dataset.dir, 10) });
    });
  });

  const sc = $("scroller");
  const sync = () => {
    const overflow = sc.scrollHeight - sc.clientHeight > 12;
    wrap.classList.toggle("show", overflow);
    wrap.children[0].disabled = sc.scrollTop <= 2;
    wrap.children[1].disabled =
      sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2;
  };
  sc.addEventListener("scroll", sync);
  new ResizeObserver(sync).observe(sc);
  sync();
}
