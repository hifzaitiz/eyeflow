# EyeFlow

Hands-free web interaction using head pose and deliberate blinks, running
entirely in the browser. HCI semester project.

**Hifza Malook** (BCSF24M038) · **Hareem Fatima** (BCSF24M045)

---

## Running it

The camera API requires a secure context, so `file://` will not work. Serve
the folder over `localhost` — any of these is fine:

```bash
# from the eyeflow/ folder
python tools/serve.py 5500      # or: npm run serve
```

`tools/serve.py` is used in place of `python -m http.server` because the
stock server is single-threaded: while one of the ~9 MB wasm payloads is
in flight, every other request on the page queues behind it, which during
a live demo looks like a page that simply hangs.

Then open one of:

| URL | What it is |
|---|---|
| `http://localhost:5500` | **Home** — landing page |
| `http://localhost:5500/how-it-works.html` | **How it works** — design rationale and HCI grounding |
| `http://localhost:5500/lab.html` | **Test lab** — target practice plus every tuning slider |
| `http://localhost:5500/recipe.html` | **Recipe reader** — the demonstration application |
| `http://localhost:5500/fitts.html` | **Fitts's Law harness** — the study instrument |
| `http://localhost:5500/recipe.html?preview=1` | Reader with the camera off, clickable by mouse |
| `http://localhost:5500/lab.html?preview=1` | Lab with the camera off, mouse-driven, scoring still live |
| `http://localhost:5500/fitts.html?demo=1` | Results screen with fabricated data, for checking the plot and CSV |

> Firefox works but its WebGL delegate for MediaPipe is slower. Use Chrome
> for the demo.

**No internet required.** The MediaPipe runtime and the 3.7 MB face model
are committed under `vendor/`, and `face-tracker.js` loads those first,
falling back to the CDN only if they are missing. It also falls back from
the GPU delegate to CPU if the GPU one is unavailable, which costs frames
per second rather than the whole demo. Verified loading from the local
copy in about 0.7 s.

---

## How to use

1. **Enable camera and begin.**
2. **Calibrate** — five dots, about 20 seconds. Look at each dot and keep
   your head still while the ring fills. The profile is saved in
   `localStorage`, so you only do this once per browser.
3. **Target practice** — hit the highlighted tile.
   - **Dwell mode:** rest the cursor on a tile; the ring fills over 1s.
   - **Blink mode:** look at a tile, then blink deliberately (~300ms).

Escape hatches during a demo: **Esc** pauses the pointer, **Ctrl+C**
restarts calibration.

---

## File map

| File | What it does |
|---|---|
| `index.html` | Landing page. The hero target is a working dwell probe: hold a mouse pointer in it for 1000 ms and it selects, which demonstrates the rule before any camera is involved. |
| `how-it-works.html` | Design rationale: pipeline, trade-offs, HCI theory, privacy. |
| `css/base.css` | Design system: palette, the Recursive type axes, nav, footer, buttons, the time-ruler device, and the compatibility layer that re-points the app stylesheets' old variable names at the current palette. |
| `css/home.css` | Landing page. |
| `css/docs.css` | How-it-works page. |
| `js/site.js` | Nav toggle, current-page marking, and the hero dwell probe. |
| `js/docs.js` | Table-of-contents scrollspy. |
| `js/session.js` | Reusable bootstrap: owns camera, model, calibration overlay and pointer. Both pages are built on it. |
| `js/one-euro.js` | One-Euro adaptive filter (Casiez et al., CHI 2012). Kills landmark jitter without adding lag. |
| `js/face-tracker.js` | **Layer 1 — sensing.** Wraps MediaPipe FaceLandmarker; turns frames into `{yaw, pitch, ear}`. |
| `js/calibration.js` | Five-point calibration: neutral pose, comfortable range, per-user EAR baseline. |
| `js/pointer.js` | **Layer 2 — the actual project.** Mapping, gain curve, magnetic snapping, dwell ring, blink gate. |
| `js/app.js` | Test lab: screen flow, tuning panel, target practice. |
| `js/recipe.js` | **Layer 3** — the recipe reader: steps, ingredients, timers, speech. |
| `js/fitts.js` | ISO 9241-411 harness: conditions, trial loop, logging, CSV, plot. |
| `js/stats.js` | Regression, effective width, throughput. Unit-tested. |
| `test/stats.test.mjs` | `node test/stats.test.mjs` — 17 assertions on the maths. |
| `tests/` | Playwright browser tests — 22 checks covering every page, the dwell rule, the reader, the lab and the harness. |
| `css/eyeflow.css` | Shared runtime: cursor, dwell ring, calibration overlay. |
| `css/app.css` | Test-lab styling. |
| `css/recipe.css` | Reader styling. |
| `css/fitts.css` | Harness styling. |
| `vendor/` | MediaPipe runtime, WASM and the face-landmarker model, committed so a demo never depends on the network. |
| `data/pipeline_validation_mouse.csv` | 99-trial scripted mouse run used to validate the harness. Not participant data. |
| `docs/` | Demo runbook, viva preparation and the one-page handout, as markdown and PDF. |
| `css/instrument.css` | Loaded last on the three app pages. Pulls their surface into the documentation pages' system: square corners, one signal colour, no gradients or glows. |

The separation is deliberate: nothing above `face-tracker.js` knows a
landmark index exists, so the sensing layer could be swapped out without
touching the interaction design.

---

## The look

Two themes off one system. The documentation pages (`index.html`,
`how-it-works.html`) are set on pale blue-grey drawing paper; the three
application pages carry `class="instrument"` on `<body>` and invert to a
dark panel. Both use one typeface, Recursive, worked across its weight and
MONO axes so that measured quantities are visually distinct from prose
without a second family.

The recurring device is a **time ruler**: a scale with real tick marks, on
which a bar is literally as long as the duration it describes. It appears
in the hero (where it tracks the dwell clock live), in the blink-threshold
figure, and in the filter trade-off on the design-notes page. The point is
that this project's entire argument is about duration, so duration is what
the page draws to scale.

---

## Testing

```bash
npm test          # both suites
npm run test:unit # the maths only (fast)
npm run test:e2e  # the browser tests
```

**17 unit assertions** on the statistics, and **22 Playwright tests** in a
real browser covering: every page loading without console errors or failed
requests, every internal link resolving, the mobile nav toggle, the dwell
probe completing at 1000 ms *and* cancelling when you leave early, the
millisecond readout agreeing with the ruler bar, all eight recipe steps
forward and back, the ingredients drawer, the harness results, and the lab
scoring and sliders.

The dwell tests measure real elapsed time, so the config runs them two
workers at a time rather than fully parallel — CPU contention made them
flaky, which was a fault in the test setup, not the page.

---

## The tuning panel

The side panel exposes every design variable live. This is not a debug
convenience — it is the instrument for the user study. Each slider is a
condition you can test:

| Control | HCI question it answers |
|---|---|
| Dwell time | Where is the speed/accuracy crossover? |
| Blink threshold | How short can a deliberate blink be before involuntary ones leak through? |
| Snap radius | How much effective `W` does magnetic snapping buy, in Fitts's Law terms? |
| Gain curve | Does a non-linear transfer function reduce overshoot? |
| Min cutoff / Beta | The jitter-vs-lag tradeoff in the One-Euro filter. |

The **Rejected blinks** counter in the readout is the Midas Touch defence
firing — every count is an involuntary blink that did not become a click.

---

## Status

| Proposal week | State |
|---|---|
| 1–2 Sensing pipeline, head pose, raw cursor | Done |
| 3 One-Euro filter, calibration | Done |
| 4 Dwell ring, blink gate, magnetic snapping | Done |
| 5 Recipe reader demo application | Done |
| 6 Fitts's Law test harness | Done — pilot still to run |
| 7 User study | Not started |
| 8 Analysis and report | Not started |

The target-practice grid on the lab page is a playground for feeling the
interaction out. The real measurement happens in `fitts.html`.

---

## The recipe reader

`recipe.html` is the demonstration application from the proposal. Eight steps
of Chicken Karahi, cooked without touching anything:

- **Next / Back** step navigation
- **Ingredients** drawer with hands-free checkoff
- **Timers** attached to the steps that need them, with a synthesised chime
- **Read aloud** (speech *output* only — voice commands stay out of scope)
- **Scroll buttons** that appear only when the text actually overflows

Three design decisions follow directly from head pointing, and are worth
pointing at during the demo:

1. **Four actions, never more.** Every extra target is another snap
   candidate competing for the cursor.
2. **92px tall targets.** Fitts's Law says a coarse pointer needs a large
   `W`. Rather than fight that, the layout spends it.
3. **Ingredients live in a drawer.** Eleven checkboxes on the main screen
   would wreck snapping; behind a drawer they cost nothing until wanted.

## The Fitts's Law harness

`fitts.html` is the study instrument. ISO 9241-411 reciprocal tapping:
eleven targets in a ring, each selection crossing to the far side.

**Conditions.** 3 amplitudes (250 / 400 / 550 px) x 3 widths
(40 / 70 / 120 px) = 9, presented in random order, ID spanning roughly
1.6 to 4.0 bits. An optional practice block runs first and is not logged.

**Per trial it records** movement time, whether the correct target was hit,
`dx` (signed distance from the target centre along the movement axis),
actual distance travelled, both Index of Difficulty formulations, every
pointer setting in force, and the raw coordinates. 26 columns, exported as
CSV.

**One measurement decision worth defending.** With magnetic snapping on,
the cursor is pulled to the target centre, so measuring the post-snap
position would put every selection dead centre, collapse the spread of
hits to zero, and make effective width (and therefore throughput)
meaningless. The harness therefore logs the **pre-snap** position — where
the participant was actually pointing. `pointer.js` exposes this as
`preSnap` specifically for this purpose.

**Snapping is a study variable, not a fixed feature.** The setup screen
can turn it off, and the setting is recorded in every row, so
"does magnetic snapping measurably increase throughput?" is a question
this harness can answer rather than assume.

**Reported:** throughput (bits/s), R² of the MT-vs-ID fit, error rate,
mean movement time, slope `b` in ms/bit, plus a per-condition table with
effective width and effective ID. The scatter plot with the fitted line is
the figure to put in the report.

**Notes for running it.** Maximise the window first — the setup screen
warns if the window is too small for the full amplitude set and clamps the
distances. Keep the window size identical across all participants, or the
conditions are not comparable. Trials autosave to `localStorage` after
every selection, and **Recover last session** rebuilds the results if the
browser dies mid-run. Download the CSV anyway; that is the real backup.

**Verified end to end.** `node test/stats.test.mjs` passes 17 assertions.
Driving the live harness through all nine conditions with a generator set
to `MT = 180 + 170 x ID` recovered `MT = 176.3 + 172.7 x ID`, R² = 0.982,
baseline throughput 4.13 bits/s — so the chain from trial logging through
grouping to regression is correct. The 99 trials are in
`data/pipeline_validation_mouse.csv` and the figure in
`docs/figures/`.

**This is not study data.** It is a scripted mouse run that validates the
instrument. No participant data has been collected; that is week 7.

## Privacy

Frames go from the `<video>` element straight into the WASM model in page
memory and are discarded. Nothing is recorded, stored, or transmitted —
there is no server. The only persisted data is the calibration profile in
`localStorage`, which is five numbers about your head.
