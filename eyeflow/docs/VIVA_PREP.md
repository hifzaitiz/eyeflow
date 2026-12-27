# EyeFlow — viva preparation

The questions an HCI examiner is most likely to ask, and a short,
defensible answer for each. Answers are written the way you would say
them out loud, not the way a textbook would write them.

---

## Design decisions they will probe

**Why head pose instead of eye gaze? Isn't gaze the more interesting
problem?**

> Gaze is more interesting and much less reliable. On a consumer webcam
> iris tracking is accurate to a few centimetres, and it degrades with
> lighting, with glasses reflections, and whenever you shift in your
> chair. Head pose comes from stable facial geometry, so it survives all
> of that. And we lose nothing academically — Midas Touch, dwell
> calibration, feedback design and Fitts's Law analysis apply identically
> to a head-driven pointer. We kept the eyes for the *action*, where the
> signal is binary and far more reliable than a continuous direction
> estimate.

**Where does 250 ms come from?**

> It sits above the duration of an involuntary blink, which is roughly 100
> to 150 milliseconds. Below the threshold we assume you blinked; between
> 250 and 900 we assume you chose; above 900 we assume you are resting
> your eyes. The upper bound matters as much as the lower one.

**Why is dwell a full second? That feels slow.**

> It is slow, deliberately. Dwell trades speed for the ability to cancel.
> The ring is visible the whole time, so you always know what is about to
> happen and you can abort by moving away — Nielsen's visibility of system
> status and user control and freedom, both in one widget. Blink mode is
> the fast alternative, and comparing the two is the point of the study.

**What is the Midas Touch problem?**

> Jacob, 1991. If an input channel is always on, every glance looks like a
> command, so the system fires constantly. Eyes never stop moving, so you
> cannot fix it with better tracking — you need an explicit commitment
> step. Our two defences are the dwell threshold and the blink duration
> gate.

**What is the Gulf of Evaluation and where does it appear here?**

> Norman's term for the gap between what the system is doing and what you
> can perceive it doing. Hands-free input has no tactile confirmation —
> nothing clicks under your finger — so that gulf is wide. The dwell ring
> exists specifically to narrow it: it shows the action forming before it
> commits.

---

## Fitts's Law — expect to be pressed here

**State the law.**

> Movement time depends on how far a target is and how wide it is:
> MT = a + b·log₂(A/W + 1). The log term is the Index of Difficulty, in
> bits. We use the Shannon form and also log the Welford form.

**How does your project use it?**

> Two ways. As a design argument: a head pointer is coarse, so rather than
> chase precision we buy width — the cursor is attracted to the nearest
> target, which raises *effective* W without changing what is drawn. And
> as a measurement: the harness runs ISO 9241-411 reciprocal tapping to
> get throughput in bits per second.

**What is effective width, and why bother with it?**

> We = 4.133 × the standard deviation of where selections actually landed.
> It normalises for how carefully someone was aiming — if a participant
> was being sloppy and missing, nominal W overstates their accuracy.
> Effective width uses the observed spread instead, so throughput is
> comparable across people.

**⚠ The question most likely to catch you out: doesn't magnetic snapping
invalidate your Fitts's Law measurement?**

This is the sharpest question available, and you have a genuinely good
answer. Learn this one properly.

> It would, if we measured the wrong thing. With snapping on, the cursor
> is pulled to the target centre, so if we logged the post-snap position
> every selection would land dead centre, the spread of hits would be
> zero, and effective width — and therefore throughput — would be
> meaningless. So the harness logs the **pre-snap** position: where the
> participant was actually pointing before the assist moved the cursor.
> `pointer.js` exposes it as `preSnap` for exactly this purpose.
>
> And snapping is a study variable, not a fixed feature. The setup screen
> turns it off, and the setting is recorded in every row, so "does
> magnetic snapping measurably increase throughput?" is a question this
> harness can answer rather than assume.

**What throughput would you expect?**

> A mouse is usually around 4 to 5 bits per second. Our scripted mouse
> baseline came out at 4.1, which is the right order. A head pointer
> should be meaningfully lower — that gap is one of the things the study
> measures.

---

## Technical questions

**What does the One-Euro filter do, and why not a normal low-pass?**

> Raw landmarks wobble a few pixels every frame even when you hold still.
> An ordinary low-pass filter removes the wobble but adds lag, and the
> perception-action loop falls apart. The One-Euro filter — Casiez,
> Roussel and Vogel, CHI 2012 — adapts its cutoff to the speed of the
> signal: it cuts hard when you are still, so no jitter, and opens up when
> you move fast, so no lag. Two parameters, minimum cutoff and beta.

**How do you get head pose from the landmarks?**

> From MediaPipe's 4×4 facial transformation matrix rather than by
> hand-measuring distances between landmarks. Yaw is atan2(r02, r22),
> pitch is asin(−r12), roll is atan2(r10, r11). Using the matrix is why
> the pointer stays stable when you lean toward the screen and back —
> a distance-based method would read that as movement.

**How do you detect a blink?**

> Eye Aspect Ratio: the vertical eyelid distance divided by the horizontal
> eye width. Dividing by width makes it scale-invariant, so leaning closer
> to the camera is not read as a blink. Open is around 0.3, closed around
> 0.1, and the threshold is calibrated per person at 70% of their own
> measured open value — because everyone's eyes are a different shape.

**What does calibration actually capture?**

> Five points — centre, left, right, top, bottom — held about 1.6 seconds
> each, sampled by median so a twitch does not poison it. It derives your
> neutral yaw and pitch, your comfortable range in each axis, the sign of
> each axis, and your personal open-eye EAR. Five numbers, stored in
> localStorage.

**What is the architecture?**

> Three layers. `face-tracker.js` is sensing — it wraps MediaPipe and
> emits `{yaw, pitch, ear}`. `pointer.js` is the interaction design —
> mapping, gain, snapping, dwell, blink gate. Then the applications on
> top. Nothing above the tracker knows a landmark index exists, so the
> sensing layer could be swapped out entirely without touching the
> interaction design.

**Privacy — what happens to the video?**

> Frames go from the video element straight into the WASM model in page
> memory and are discarded. Nothing is recorded, stored or transmitted;
> the whole project is static files, so there is no server to send
> anything to. The only persisted data is the calibration profile — five
> numbers about your head — in localStorage.

---

## Questions about scope and honesty

**Is this a real user study? Where is your data?**

Answer this one straight. Do not oversell.

> Not yet. What we have is a validated instrument. We fed the harness a
> generator set to MT = 180 + 170 × ID and it recovered 176.3 + 172.7 with
> an R² of 0.982, which proves the chain from trial logging through
> grouping to regression is correct. The participant study is week seven
> of the plan. We would rather show you a proven instrument than invented
> numbers.

**What are the limitations?**

> Three honest ones. It needs reasonable lighting on your face. Blink mode
> is harder with glasses, because reflections interfere with the eye
> aspect ratio. And head pointing is tiring over long sessions — which is
> part of why the recipe reader has only four actions on screen at a time.

**What would you do with more time?**

> Three things. Run the study properly with counterbalanced participants.
> Add a second commitment gesture — a held closure of both eyes versus a
> wink — to see whether a richer vocabulary beats a faster one. And test
> with someone who actually needs this, because we have only tested it on
> ourselves, and that is the biggest gap in the work.

**Why a recipe reader, of all things?**

> Because it is the case almost nobody designs for and almost everybody
> lives through. Permanent motor impairment is well served by expensive
> assistive hardware. A broken wrist lasts weeks — long enough to be
> disabling, short enough that nobody buys equipment. And hands in dough
> lasts ten minutes. Same interaction problem, three very different users,
> and the ten-minute one makes the case to people who think this does not
> apply to them.

---

## If you are asked something you do not know

Say so, then show how you would find out. "I don't know, but I'd test it
on the lab page by changing X and watching the rejected-blink counter" is
a much better answer than a confident guess. The lab page exists precisely
so that questions become experiments.

---

## Numbers worth memorising

| Thing | Value |
|---|---|
| Dwell to commit | 1000 ms |
| Blink accepted between | 250–900 ms |
| Involuntary blink | 100–150 ms |
| Landmarks | 468 |
| Drawn target / snap radius | 40 px / 120 px |
| Conditions | 3 amplitudes × 3 widths = 9 |
| ID range | ~1.6 to 4.0 bits |
| CSV columns per trial | 26 |
| Validation fit | MT = 176.3 + 172.7 × ID, R² = 0.982 |
| Baseline throughput (mouse) | 4.13 bits/s |
| Unit tests | 17, all passing |
