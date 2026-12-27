# EyeFlow

Hands-free web interaction using head pose and deliberate blinks, running
entirely in the browser. No hardware beyond a webcam, no server, and no
video leaving the machine.

**Hifza Malook** (BCSF24M038) · **Hareem Fatima** (BCSF24M045)
Human–Computer Interaction, semester project · Punjab University of
Engineering and Technology · Instructor: Tayyaba Tariq

---

## What's here

| Path | What it is |
|---|---|
| [`eyeflow/`](eyeflow/) | The application — five pages, the tracking pipeline, and the measurement harness |
| [`EyeFlow_Project_Proposal.md`](EyeFlow_Project_Proposal.md) | Full proposal |
| [`EyeFlow_Proposal_Short.md`](EyeFlow_Proposal_Short.md) | Condensed proposal |
| [`EyeFlow_Proposal.pdf`](EyeFlow_Proposal.pdf) | Submitted PDF |

## Running it

The camera API needs a secure context, so opening the HTML files directly
will not work — serve them over `localhost`:

```bash
cd eyeflow
python tools/serve.py 5500
```

Then open <http://localhost:5500>. Full page list, camera-free preview
modes and browser notes are in [`eyeflow/README.md`](eyeflow/README.md).

Nothing is fetched at runtime: the MediaPipe runtime and the face model
are committed under `eyeflow/vendor/`, so the demo works with the network
unplugged.

## The short version of how it works

A webcam frame goes to MediaPipe FaceLandmarker, which returns 468 facial
landmarks and a 4×4 head transformation matrix. Yaw and pitch are read
from that matrix — not from iris position, which proved too noisy at
webcam resolution — then smoothed with a One-Euro filter and mapped to
screen coordinates through a non-linear gain curve. Selection happens
either by dwelling on a target or by a blink held long enough to be
deliberate, measured by eye aspect ratio against a per-user calibrated
threshold.

The design problem underneath all of it is the Midas Touch problem
(Jacob, 1991): when looking *is* clicking, you cannot look at anything
without activating it. Every timing threshold in the system exists to
separate intent from incidental movement.

Reasoning behind each decision is written up in the *How it works* page
and in [`eyeflow/docs/PROJECT_GUIDE.md`](eyeflow/docs/PROJECT_GUIDE.md).

## Measurement

[`eyeflow/fitts.html`](eyeflow/fitts.html) is an ISO 9241-411 reciprocal
tapping harness: 11 targets in a ring, three amplitudes × three widths,
logging effective width and throughput per condition and exporting CSV.

`eyeflow/data/pipeline_validation_mouse.csv` contains a **mouse-driven
validation run of the instrument itself**, not a user study. It exists to
show the harness recovers a known Fitts relationship (it returns
R² = 0.982 against a generator set to MT = 180 + 170 × ID). No
participants have been run.

## Tests

```bash
cd eyeflow
npm install
npm test        # 17 unit tests + 22 Playwright end-to-end tests
```

## Licence and credits

Coursework, shared for review. MediaPipe Tasks Vision under `vendor/` is
Google's, Apache 2.0.
