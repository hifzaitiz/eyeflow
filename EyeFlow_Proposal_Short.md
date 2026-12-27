<style>
:root {
  --ink:      #121A24;
  --body:     #2C3A47;
  --muted:    #6B7B8C;
  --navy:     #10344F;
  --navy-2:   #1C5A82;
  --copper:   #BA6B33;
  --rule:     #DDE3E9;
  --tint:     #F4F7F9;
  --serif:    Georgia, "Cambria", "Times New Roman", serif;
  --sans:     "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif;
}

/* ============ GLOBAL ============ */
body {
  font-family: var(--serif);
  color: var(--body);
  font-size: 12pt;
  line-height: 1.6;
  counter-reset: sec;
}
p { margin: 0 0 8pt 0; text-align: justify; hyphens: auto; }
strong { color: var(--ink); font-weight: 700; }
em { color: var(--body); }
a { color: var(--navy-2); text-decoration: none; }

/* ============ COVER ============ */
.cover {
  text-align: center;
  page-break-after: always;
  margin: 0 -1in;             /* bleed sideways only; top margin stays intact */
  padding: 0;
  position: relative;
}

.cover .band {
  background: var(--navy);
  color: #fff;
  padding: 0.44in 1in 0.42in 1in;
  margin-bottom: 0.85in;
}
.cover .band .uni {
  font-family: var(--sans);
  font-size: 14pt;
  font-weight: 600;
  letter-spacing: 0.17em;
  text-transform: uppercase;
  line-height: 1.5;
  margin: 0;
}
.cover .band .dept {
  display: block;
  margin-top: 7pt;
  font-size: 9pt;
  font-weight: 400;
  letter-spacing: 0.26em;
  color: #9FC4DC;
}

.cover .eyebrow {
  font-family: var(--sans);
  font-size: 9.5pt;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: var(--copper);
  font-weight: 600;
  margin-bottom: 14pt;
}

.cover h1.title {
  font-family: var(--sans);
  font-size: 54pt;
  font-weight: 200;
  letter-spacing: 0.06em;
  line-height: 1;
  color: var(--navy);
  margin: 0;
  padding: 0;
  border: none;
}

.cover .rule {
  width: 0.9in;
  height: 2.5pt;
  background: var(--copper);
  margin: 20pt auto 18pt auto;
}

.cover .subtitle {
  font-family: var(--serif);
  font-size: 15.5pt;
  font-style: italic;
  font-weight: 400;
  color: var(--muted);
  max-width: 4.3in;
  margin: 0 auto;
  line-height: 1.5;
}

.cover .kicker {
  margin-top: 0.34in;
  font-family: var(--sans);
  font-size: 10.5pt;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--navy-2);
  font-weight: 600;
}

/* --- member cards --- */
.cover .members {
  display: flex;
  justify-content: center;
  gap: 16pt;
  margin: 0.62in auto 0 auto;
  max-width: 5in;
}
.cover .card {
  flex: 1;
  background: var(--tint);
  border-top: 2.5pt solid var(--navy);
  padding: 13pt 10pt 14pt 10pt;
}
.cover .card .nm {
  font-family: var(--sans);
  font-size: 13pt;
  font-weight: 600;
  color: var(--ink);
  letter-spacing: 0.01em;
}
.cover .card .rn {
  margin-top: 5pt;
  font-family: var(--sans);
  font-size: 11pt;
  font-weight: 600;
  letter-spacing: 0.09em;
  color: var(--copper);
}

/* --- footer meta --- */
.cover .meta {
  margin: 0.6in auto 0 auto;
  max-width: 5in;
  border-top: 1px solid var(--rule);
  padding-top: 13pt;
  display: flex;
  justify-content: space-between;
  font-family: var(--sans);
  font-size: 10.5pt;
}
.cover .meta .cell { flex: 1; }
.cover .meta .lbl {
  display: block;
  font-size: 8pt;
  letter-spacing: 0.17em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 3pt;
}
.cover .meta .val { font-weight: 600; color: var(--ink); }

/* ============ HEADINGS (CSS counters) ============ */
h3 {
  font-family: var(--sans);
  font-size: 15pt;
  font-weight: 600;
  color: var(--navy);
  letter-spacing: 0.01em;
  margin: 19pt 0 9pt 0;
  padding: 0 0 0 0.46in;
  position: relative;
  border: none;
  break-after: avoid;
  page-break-after: avoid;
}
h3::before {
  counter-increment: sec;
  content: counter(sec, decimal-leading-zero);
  position: absolute;
  left: 0;
  top: -1pt;
  font-size: 11pt;
  font-weight: 700;
  color: var(--copper);
  letter-spacing: 0.04em;
}
h3::after {
  content: "";
  position: absolute;
  left: 0; bottom: -5pt;
  width: 100%;
  height: 1px;
  background: linear-gradient(to right, var(--navy) 0.36in, var(--rule) 0.36in);
}

h4 {
  font-family: var(--sans);
  font-size: 12.5pt;
  font-weight: 600;
  color: var(--navy-2);
  margin: 13pt 0 5pt 0;
  break-after: avoid;
}

/* ============ CALLOUT ============ */
blockquote {
  background: var(--tint);
  border: none;
  border-left: 3pt solid var(--copper);
  margin: 13pt 0;
  padding: 11pt 16pt 11pt 15pt;
  font-style: normal;
  color: var(--ink);
  break-inside: avoid;
}
blockquote p { margin: 0; text-align: left; }
blockquote strong { color: var(--navy); }

/* ============ LISTS ============ */
ul, ol { margin: 6pt 0 10pt 0; padding-left: 20pt; }
li { margin-bottom: 4pt; padding-left: 3pt; }
li::marker { color: var(--copper); font-weight: 700; }

/* ============ TABLES ============ */
table {
  border-collapse: collapse;
  width: 100%;
  font-family: var(--sans);
  font-size: 10.5pt;
  margin: 11pt 0 13pt 0;
  break-inside: avoid;
}
thead { display: table-header-group; }
th {
  background: var(--navy);
  color: #fff;
  text-align: left;
  font-weight: 600;
  font-size: 9.5pt;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 7pt 9pt;
  border: none;
}
td {
  padding: 6.5pt 9pt;
  border: none;
  border-bottom: 1px solid var(--rule);
  vertical-align: top;
  line-height: 1.45;
}
tbody tr:nth-child(odd) { background: var(--tint); }
td:first-child { font-weight: 600; color: var(--ink); white-space: nowrap; }
table.wide td:first-child { white-space: normal; }

/* ============ MISC ============ */
code {
  font-family: "Consolas", "Courier New", monospace;
  font-size: 10.5pt;
  color: var(--copper);
  background: var(--tint);
  padding: 1pt 3pt;
  border-radius: 2pt;
}
hr { border: none; border-top: 1px solid var(--rule); margin: 16pt 0; }

.refs {
  font-size: 10.5pt;
  line-height: 1.75;
  color: var(--muted);
  columns: 2;
  column-gap: 22pt;
}
.refs strong { color: var(--body); }
</style>

<div class="cover">

<div class="band">
<div class="uni">Punjab University of Engineering<br/>and Technology<span class="dept">Department of Computer Science</span></div>
</div>

<div class="eyebrow">Semester Project Proposal</div>

<h1 class="title">EyeFlow</h1>

<div class="rule"></div>

<div class="subtitle">A Hands-Free Head-and-Blink Interaction Interface for the Web</div>

<div class="kicker">Human–Computer Interaction &nbsp;·&nbsp; Semester 05</div>

<div class="members">
  <div class="card">
    <div class="nm">Hifza Malook</div>
    <div class="rn">BCSF24M038</div>
  </div>
  <div class="card">
    <div class="nm">Hareem Fatima</div>
    <div class="rn">BCSF24M045</div>
  </div>
</div>

<div class="meta">
  <div class="cell"><span class="lbl">Instructor</span><span class="val">Ma'am Tayyaba Tariq</span></div>
  <div class="cell"><span class="lbl">Course</span><span class="val">Human–Computer Interaction</span></div>
  <div class="cell"><span class="lbl">Session</span><span class="val">Fall 2026</span></div>
</div>

</div>

### Introduction

EyeFlow is a browser-based system that lets a user operate a web interface entirely without a mouse, keyboard, or touchscreen — using only head movement and deliberate eye blinks captured through an ordinary laptop webcam. All computer vision processing runs locally in the browser; no video is recorded, stored, or transmitted.

The project is an interaction design project rather than a computer vision one. Face tracking is a means, not the contribution. What is being designed and evaluated is the layer above it: the feedback, timing, and target behaviour that make a noisy, always-on input channel feel deliberate and controllable to a human user.

### Problem Statement

Graphical user interfaces assume the user has a free, steady hand. That assumption fails in three distinct situations:

- **Permanent motor impairment** — ALS, spinal cord injury, cerebral palsy, or severe arthritis. Dedicated assistive hardware exists but is expensive and not widely available.
- **Temporary impairment** — a fractured wrist, a post-surgical bandage, or a hand injury removes mouse and keyboard access for weeks.
- **Situational impairment** — cooking with wet or greasy hands, working with oily or gloved fingers, or consulting a screen under a hygiene constraint.

The third category is central to how this project is framed. Situational impairment is a state nearly every user enters temporarily, which means hands-free interaction is not a minority accessibility concern but a broadly useful interaction mode. Designing for the permanently impaired user produces a system that serves everyone else in their worst moments.

**The core HCI difficulty.** Substituting head and eye input for a mouse is not a straightforward signal swap. It introduces the **Midas Touch problem** (Jacob, 1991): the head and eyes are always active, so the system cannot inherently separate *looking at* an element from *intending to activate* it. Without deliberate interaction design, such an interface fires unintended commands continuously and becomes unusable regardless of how accurate the tracking is.

> **Research question.** How can an inherently noisy, always-on input channel be structured — through feedback, timing, and target design — so that the user experiences it as deliberate rather than accidental?

### Objectives

1. Track head pose in real time in the browser and map it to a stable, controllable on-screen cursor.
2. Detect deliberate blinks reliably while rejecting involuntary ones.
3. Design, implement, and compare two selection mechanisms: **dwell-to-click** and **blink-to-click**.
4. Mitigate the Midas Touch problem through interaction design rather than sensor accuracy alone.
5. Build a realistic demonstration application exercising the interface on an authentic hands-free task.
6. Evaluate both mechanisms in a controlled user study and analyse performance against Fitts's Law.

### Theoretical Grounding

**Fitts's Law** (`MT = a + b·log₂(2D/W)`) supplies the project's quantitative framework and also drives a design choice: since head-pointing precision is inherently poor, the system increases the *effective* target width `W` through magnetic snapping instead of chasing lower pointing noise.

**Norman's Gulf of Evaluation** is unusually wide here — a hands-free interface offers no tactile confirmation that a press has registered. The dwell progress ring exists specifically to narrow it, making an in-progress action continuously visible and cancellable.

**Nielsen's heuristics** guide three decisions directly: *visibility of system status* (dwell ring, tracking indicator), *user control and freedom* (abort a dwell by looking away), and *error prevention* (blink-duration thresholds).

### Proposed System

#### Layer 1 — Sensing

MediaPipe FaceMesh returns 468 facial landmarks at roughly 30 fps. Head yaw and pitch are derived from stable landmarks (eye corners, nose bridge, chin). Raw output is noisy, so cursor coordinates are smoothed with a **One-Euro filter** — an adaptive low-pass filter that suppresses jitter while the user holds still yet remains responsive during fast movement. Eye Aspect Ratio (EAR), computed from eyelid landmark distances, detects eye closure.

**Design decision — head pose, not iris gaze.** Webcam-based gaze estimation on consumer hardware is accurate only to within several centimetres on screen and degrades sharply with lighting, posture, and eyeglasses. Head pose, derived from facial geometry, is substantially more robust. This trades a little conceptual novelty for a large gain in reliability, and costs nothing academically: Midas Touch, dwell calibration, feedback design, and Fitts's Law analysis all apply identically to a head-driven pointer. The eyes are reserved for the *action*, where the signal is binary and far more reliable than a continuous direction estimate.

#### Layer 2 — Interaction logic (the design contribution)

| Mechanism | Behaviour and rationale |
|---|---|
| Cursor mapping | A non-linear transfer function makes small central movements fine-grained and larger rotations accelerate, so the whole screen is reachable without extreme neck movement. |
| Magnetic snapping | The cursor is attracted to the nearest interactive element within a radius, strength rising on approach. Enlarges effective `W` to compensate for imprecise pointing. |
| Dwell-to-click | A radial progress arc fills over ~1.0 s; moving away before completion aborts with a visible reset. The threshold is adjustable so it can be studied as a design variable. |
| Blink-to-click | Only closures exceeding ~250 ms register, above the duration of a typical involuntary blink. The primary Midas Touch defence in this mode. |
| Calibration | A five-point, ~20-second sequence establishing neutral head position, comfortable range of motion, and individual EAR baseline, which varies widely between users. |

#### Layer 3 — Demonstration application

A full-screen, hands-free **recipe reader** with step navigation, scrolling, ingredient checkoff, and a cooking timer. This task was chosen because the situational impairment it addresses is immediately recognisable and needs no explanation to an observer.

**Privacy.** All inference is client-side; no frames leave the device. Because users are reasonably sceptical of any interface requesting camera access, this will be communicated explicitly in the UI, and whether participants *believe* the claim will be examined in the post-study interview.

**Stack.** MediaPipe Tasks Vision, JavaScript/React, HTML5 Canvas and SVG, WebRTC `getUserMedia`, static hosting. No backend and no specialised hardware — a standard laptop webcam suffices, which keeps the system reproducible by the evaluator.

### Evaluation Plan

**Design.** Within-subjects, condition order counterbalanced to control for learning effects. 8–12 participants, including at least two who wear eyeglasses, since reflections are a known limitation that should be measured rather than avoided.

**Conditions.** A — dwell-to-click; B — blink-to-click; C — conventional mouse (baseline).

**Tasks.** (1) A Fitts's Law reciprocal tapping task across three target widths and three distances with repeated trials. (2) A realistic task sequence in the recipe reader: advance through steps, check off ingredients, start the timer.

| Measure | Type | What it captures |
|---|---|---|
| Movement time vs. `ID = log₂(2D/W)` | Quantitative | Fitts's Law fit; coefficients and R² per condition |
| Error rate | Quantitative | Selections landing on an incorrect target |
| False activations / minute | Quantitative | Direct empirical measure of the Midas Touch problem |
| Task completion time | Quantitative | Performance on the realistic application task |
| NASA-TLX | Subjective | Mental and physical demand, effort, frustration |
| System Usability Scale | Subjective | Overall usability as a single 0–100 score |

Physical demand is expected to differentiate the conditions meaningfully, since sustained head movement causes neck fatigue.

**Expected outcome.** A measurable speed–accuracy tradeoff: blink-to-click faster but more error-prone, dwell-to-click slower but substantially more reliable. Confirming, refuting, or qualifying this with data is the intended contribution.

### Scope Boundaries

Deliberately excluded, to keep the project achievable and the evaluation deep rather than the feature list long: precise iris or gaze-point tracking, voice commands, hand-gesture recognition, on-screen text entry, any server-side component, and mobile device support.

### Timeline

| Weeks | Work | Deliverable |
|---|---|---|
| 1–2 | FaceMesh pipeline; head-pose extraction; raw cursor mapping | Moving (unstable) cursor |
| 3 | One-Euro filter tuning; calibration screen | Stable, controllable cursor |
| 4 | Dwell ring, EAR blink detection, magnetic snapping | Both selection modes working |
| 5 | Recipe reader; feedback and visual polish | Complete demonstration system |
| 6 | Fitts's test harness; pilot study; fixes — **feature freeze** | Study instrument ready |
| 7 | Full user study, 8–12 participants | Raw dataset |
| 8 | Analysis, regression plots, report, demo rehearsal | Final report and presentation |

### Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Poor lighting degrades tracking during the demo | Test in the actual presentation room beforehand; bring a desk lamp; record a backup demo video |
| Cursor jitter makes the system feel broken | Dedicate Week 3 entirely to filter tuning; treat smoothing as a usability requirement, not polish |
| Eyeglass reflections impair blink detection | Per-user calibrated EAR threshold; recruit glasses-wearers deliberately and report the limitation |
| Too little time left for the user study | Hard feature freeze at the end of Week 5 — the study is the core contribution |
| Scope creep into voice or gestures | Explicitly declared out of scope |

### Deliverables

Documented source code in a public repository; a deployed web application; a user study report containing Fitts's Law regression plots, NASA-TLX and SUS results; a final written report covering design rationale, implementation, and evaluation; and a live demonstration.

### Limitations

The system assumes a single seated user facing the camera in reasonable lighting, and is not intended as a replacement for clinical-grade assistive technology. The study recruits able-bodied participants under simulated hands-free conditions rather than users with motor impairments — a genuine limit on generalisability that will be stated explicitly in the final report.
