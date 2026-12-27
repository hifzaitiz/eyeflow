/* ===================================================================
   site.js

   Two jobs only.

   1. The mobile nav toggle.
   2. The hero dwell probe: hold a pointer still inside the target for
      DWELL_MS and it selects. This is the same rule the real system
      uses (pointer.js DEFAULTS.dwellMs), driven by a mouse instead of
      a head so the page can demonstrate the idea before anybody turns
      a camera on.

   Deliberately absent: scroll-triggered fades, count-up numbers and
   magnetic buttons. Motion here answers something the reader did.
   =================================================================== */

const DWELL_MS = 1000;

/* ---------------------------------------------------------- nav ----- */

const toggle = document.querySelector(".nav-toggle");
const menu = document.querySelector(".nav ul");

if (toggle && menu) {
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }
  });
}

/* Mark the current page in the nav without hand-editing each file. */
const here = location.pathname.split("/").pop() || "index.html";
document.querySelectorAll(".nav ul a").forEach((a) => {
  if (a.getAttribute("href") === here) a.setAttribute("aria-current", "page");
});

/* -------------------------------------------------------- probe ----- */

const target = document.getElementById("target");

if (target) {
  const fill = document.getElementById("fill");
  const hint = document.getElementById("hint");
  const read = document.getElementById("elapsed");
  const caption = document.getElementById("caption");
  const probefill = document.getElementById("probefill");

  const CIRC = 2 * Math.PI * 46;
  fill.style.strokeDasharray = String(CIRC);
  fill.style.strokeDashoffset = String(CIRC);

  // Our own cursor, so the probe feels like the real pointer rather
  // than a hover state. The target sets cursor:none for this reason.
  const dot = document.createElement("span");
  Object.assign(dot.style, {
    position: "absolute",
    width: "10px",
    height: "10px",
    marginLeft: "-5px",
    marginTop: "-5px",
    borderRadius: "50%",
    background: "var(--sig)",
    pointerEvents: "none",
    opacity: "0",
    transition: "opacity .15s",
  });
  target.appendChild(dot);

  let raf = 0;
  let startedAt = 0;
  let inside = false;
  let done = false;

  const reset = (message) => {
    cancelAnimationFrame(raf);
    raf = 0;
    startedAt = 0;
    fill.style.strokeDashoffset = String(CIRC);
    if (probefill) probefill.style.width = "0%";
    read.textContent = "0";
    target.classList.remove("armed");
    if (message) hint.textContent = message;
  };

  const tick = () => {
    const held = Math.min(performance.now() - startedAt, DWELL_MS);
    read.textContent = String(Math.round(held));
    fill.style.strokeDashoffset = String(CIRC * (1 - held / DWELL_MS));
    if (probefill) probefill.style.width = (held / DWELL_MS) * 100 + "%";

    if (held >= DWELL_MS) {
      done = true;
      target.classList.remove("armed");
      target.classList.add("done");
      hint.textContent = "selected";
      caption.textContent =
        "That is a selection. With a camera, your head moved the pointer " +
        "there and the same clock decided you meant it.";
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const enter = () => {
    if (done) return;
    inside = true;
    target.classList.add("armed");
    hint.textContent = "holding";
    startedAt = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const leave = () => {
    if (done) return;
    inside = false;
    dot.style.opacity = "0";
    reset("left early, nothing happened");
  };

  target.addEventListener("pointerenter", enter);
  target.addEventListener("pointerleave", leave);

  target.addEventListener("pointermove", (e) => {
    const r = target.getBoundingClientRect();
    dot.style.left = e.clientX - r.left + "px";
    dot.style.top = e.clientY - r.top + "px";
    dot.style.opacity = done ? "0" : "1";
  });

  // Keyboard equivalent: hold the key, same clock.
  target.addEventListener("keydown", (e) => {
    if ((e.key === " " || e.key === "Enter") && !raf && !done) {
      e.preventDefault();
      enter();
    }
  });
  target.addEventListener("keyup", leave);
  target.addEventListener("blur", leave);

  // Click resets it so the demonstration can be repeated.
  target.addEventListener("click", () => {
    if (!done) return;
    done = false;
    target.classList.remove("done");
    caption.textContent =
      "A selection needs one full second of held attention. Leave early " +
      "and nothing happens \u2014 which is the whole idea.";
    reset("rest the pointer here");
    if (inside) enter();
  });
}


/* ---------------------------------------------------- reveal on scroll */

/*
 * Two kinds of arrival, both driven by one observer.
 *
 *   [data-rise]  a block fades up once, the first time it is seen.
 *   [data-draw]  a figure whose bars ARE durations: each bar grows from
 *                zero to the length it is supposed to be. The point is
 *                that the measurement happens in front of the reader
 *                rather than being there already.
 *
 * Everything degrades to "just show it" when the browser asks for
 * reduced motion, or when IntersectionObserver is missing.
 */

const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Each bar's target length lives in its inline style. Lift it into a
// custom property so CSS can animate to it from zero.
document.querySelectorAll("[data-draw] i").forEach((bar) => {
  const target = bar.style.width;
  if (target) bar.style.setProperty("--to", target);
});

const revealAll = () => {
  document.querySelectorAll("[data-rise]").forEach((el) => el.classList.add("risen"));
  document.querySelectorAll("[data-draw]").forEach((el) => el.classList.add("drawn"));
};

if (!("IntersectionObserver" in window) || !motionOK) {
  revealAll();
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        el.classList.add(el.hasAttribute("data-draw") ? "drawn" : "risen");
        io.unobserve(el);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.2 }
  );

  document.querySelectorAll("[data-rise], [data-draw]").forEach((el) => io.observe(el));

  // A safety net: if anything is still hidden after three seconds,
  // show it. A blank section is far worse than a missing animation.
  setTimeout(revealAll, 3000);
}

/* Current year, where a page prints one. */
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});
