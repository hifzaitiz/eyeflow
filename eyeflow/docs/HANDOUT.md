# EyeFlow — hands-free web interaction
**Hifza Malook** (BCSF24M038) · **Hareem Fatima** (BCSF24M045) — HCI Semester 5 · Tayyaba Tariq

**The problem.** Interfaces assume a free, steady hand — for people with motor impairment, for a broken wrist lasting weeks, and for anyone whose hands are in bread dough for ten minutes. EyeFlow turns head movement into a pointer and a deliberate blink into a click.

**The hard part is not tracking.** Eyes never stop moving, so a system that cannot distinguish *looking* from *choosing* fires constantly — Jacob's Midas Touch problem (1991). No amount of tracking accuracy solves it. EyeFlow solves it with a clock:

| Eye closure | under 250 ms | 250–900 ms | over 900 ms |
|---|---|---|---|
| **Read as** | involuntary blink — ignored | deliberate — accepted | resting the eyes — ignored |

Dwell mode is the alternative: hold 1000 ms while a ring fills; move away to abort.

**Head pose, not gaze.** Iris tracking on a consumer webcam is accurate to a few centimetres and collapses with lighting, glasses and posture. Head pose comes from stable facial geometry. Nothing is lost academically — the eyes are kept for the action, where the signal is binary.

**Buy width, not precision.** Fitts's Law gives MT = a + b·log₂(A/W + 1). A head pointer cannot win on accuracy, so the cursor is attracted to the nearest target, raising *effective* W without changing what is drawn.

**Measurement.** ISO 9241-411 reciprocal tapping; 3 amplitudes × 3 widths = 9 conditions; ID 1.6–4.0 bits; 26 columns per trial, exported as CSV.

> With snapping on, logging the post-snap position would put every selection dead centre, collapse the spread of hits to zero, and make effective width — and therefore throughput — meaningless. The harness logs the **pre-snap** position: where the participant was actually pointing. Snapping is a study variable, not a fixed feature.

**Built:** sensing pipeline, One-Euro filter, per-user calibration, dwell + blink + snapping, recipe reader, test lab, measurement harness. **Study:** week 7.

**Instrument validation.** Driven with a generator set to MT = 180 + 170 × ID, the harness recovered **MT = 176.3 + 172.7 × ID, R² = 0.982** (baseline throughput 4.13 bits/s), proving the chain from trial logging to regression. *Participant data not yet collected.*

**Privacy.** Frames pass into the WASM model in page memory and are discarded. Nothing is recorded or transmitted — the project is static files, so there is no server. Only a five-number calibration profile persists, in localStorage.

**Theory applied.** Fitts (1954) · Midas Touch (Jacob, 1991) · Gulf of Evaluation (Norman) · Nielsen's heuristics — mapped onto the dwell ring, the abort and the blink threshold.