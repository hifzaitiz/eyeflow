# EyeFlow — demo runbook

Everything you need to run the live demonstration, in order, with a
fallback for every way it can fail.

---

## Before you leave the house

1. **Start the server once and check all five pages load.**

   ```bash
   cd eyeflow
   python -m http.server 5500
   ```

   Open `http://localhost:5500` and click through every nav link.

2. **Hard-reload each page once** (Ctrl+Shift+R). If you have been testing
   today, your browser may be holding an old stylesheet and the pages will
   look wrong for no reason.

3. **Delete your old calibration.** It was recorded under different
   lighting and may be stale:

   - F12 → Application → Local Storage → `http://localhost:5500`
   - Delete the key `eyeflow.profile.v1`

4. **Calibrate fresh, in the clothes and glasses you will wear tomorrow.**
   Then run the recipe reader end to end once. If it works at home it will
   work there, provided the lighting is similar.

5. **Check the room if you can.** Light should be *on your face*, not
   behind you. A window behind you is the single most common cause of the
   tracker losing your face.

> **No internet needed.** The MediaPipe runtime and the 3.7 MB face model
> are committed under `vendor/`, so the demo works on a dead network.
> Verified: loads from the local copy in about 0.7 s.

---

## The demo, in order (about 6 minutes)

### 1. Open on the landing page — 45 seconds

`http://localhost:5500`

**Do:** rest your mouse pointer inside the hero square and hold it. The
ring fills, the counter climbs to 1000, the bar advances along the ruler,
and it selects.

**Say:**
> "The whole project is about one number. A selection takes one full
> second of held attention. If I leave early, nothing happens — and that
> *nothing* is the feature, not a limitation."

Then move away before it completes, so they see the abort.

**Why open here:** it demonstrates the core rule with no camera involved,
so if the camera later misbehaves, the examiner has already seen the idea
work.

### 2. Scroll to the 250 ms figure — 45 seconds

**Say:**
> "Eyes never stop moving, so a system that cannot tell looking from
> choosing fires constantly. Jacob called this the Midas Touch problem in
> 1991. We solve it with a clock: an involuntary blink is 100 to 150
> milliseconds, so we only accept closures longer than 250."

Point at the hatched bars — those are the rejected ranges.

### 3. The recipe reader — 2 minutes *(the centrepiece)*

`http://localhost:5500/recipe.html` → **Enable camera and start cooking**

Calibration: five dots, about 20 seconds. Narrate it:
> "It is learning my neutral head position and my own eye aspect ratio,
> because everyone's eyes are a different shape."

Then, hands visibly off the desk:
- Move your head to **Next**, hold → step advances
- Open **Ingredients**, check off two items
- Start a **Timer**
- Switch to **Blink** mode and select something with a deliberate blink

**Say while your hands are in the air:**
> "This is the case nobody designs for. Your hands are in the dough. You
> are not disabled, you are just *busy* — and for ten minutes the
> interface is as unusable as if you were."

### 4. The test lab — 1 minute

`http://localhost:5500/lab.html`

Show the tuning panel. Drag **Dwell time** down to 400 ms and try to hit a
target; it fires on things you did not mean. Put it back to 1000.

**Say:**
> "Every design variable is exposed because each one is a condition in the
> study. This panel is the instrument, not a debug screen."

Point at **Rejected blinks** in the readout:
> "Every count there is an involuntary blink that did not become a click.
> That is the Midas Touch defence firing, live."

### 5. The measurement harness — 1.5 minutes

`http://localhost:5500/fitts.html`

Do **not** run a full session — it takes too long. Instead:

- Show the setup screen: 9 conditions, 3 amplitudes × 3 widths
- Click **Recover last session** to bring up the validation results
- Show the scatter plot, the regression line, R² = 0.982
- Click **Download CSV** and open it so they see 26 columns per trial

**Say:**
> "A design claim without data is an opinion. This is ISO 9241-411
> reciprocal tapping. We fed it a generator set to MT = 180 + 170 × ID and
> it recovered 176.3 + 172.7, R² of 0.982 — so the chain from trial
> logging through regression is proven correct. The human study runs next
> week."

**Be honest about what this is.** If asked whether this is study data, say
plainly: *"No — this is a scripted mouse run that validates the
instrument. We have not collected participant data yet."* Do not let an
examiner believe it is a user study.

---

## When something goes wrong

| Symptom | Do this |
|---|---|
| Camera permission denied | Click the camera icon in the address bar, allow, reload. |
| "no face" / cursor frozen | Check the light is on your face. Click **Recalibrate**. |
| Cursor drifts or overshoots | Lab page → drop **Gain curve** to about 1.2, raise **Min cutoff**. |
| Blink mode fires constantly | Raise **Blink threshold** toward 300 ms. Say *why* you are doing it — that is the Midas Touch trade-off, live. |
| Tracking is hopeless (bad light) | Fall back to preview mode, below. Keep talking; do not go silent. |
| Nothing loads at all | Check the terminal is still running `python -m http.server 5500`. |

### The fallback that saves the demo

Every page runs without a camera:

| URL | What it gives you |
|---|---|
| `recipe.html?preview=1` | The full reader, mouse-driven. Every feature except hands-free control. |
| `lab.html?preview=1` | The lab with scoring and all tuning controls, mouse-driven. |
| `fitts.html?demo=1` | The results screen with the plot and table. |

**If you have to use these, say so out loud and explain why:**
> "The light here is working against the tracker, so I am switching to
> preview mode — same application, mouse instead of head, so you can still
> see the interaction design."

An examiner respects a prepared fallback. Silently fumbling is what costs
marks.

---

## Escape hatches during the demo

- **Esc** — pauses the pointer (use this the moment it misbehaves)
- **Ctrl+C** — restarts calibration
- **Recalibrate** button — top right of the lab and the reader

---

## The three sentences to land

If you only get to say three things, say these:

1. *"The hard problem is not tracking a face. It is knowing when someone
   meant it."*
2. *"A head is a blunt instrument, so rather than chase precision we buy
   width — which is Fitts's Law spent deliberately."*
3. *"Whether snapping actually helps is a question with an answer, so the
   harness can turn it off and records the setting in every row."*
