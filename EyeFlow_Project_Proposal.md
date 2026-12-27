# EyeFlow — A Hands-Free Head-and-Blink Interaction Interface for the Web

**Semester Project Proposal**
**Course:** Human–Computer Interaction (Semester 05)

| Field | Detail |
|---|---|
| Student Name | _[Your Name]_ |
| Roll Number | _[Your Roll No.]_ |
| Program / Section | _[BS CS — Section]_ |
| Supervisor / Instructor | _[Instructor Name]_ |
| Submission Date | _[Date]_ |
| Project Category | Interaction Design + Applied Computer Vision (Web-based) |

---

## 1. Abstract

EyeFlow is a browser-based interaction system that allows a user to navigate and operate a web interface entirely without a mouse, keyboard, or touchscreen — using only head movement and deliberate eye blinks captured through an ordinary laptop webcam.

The system uses real-time facial landmark detection to convert head orientation into on-screen cursor movement, and uses eye-closure duration to trigger selection. All computer vision processing runs locally inside the browser; no video is recorded, stored, or transmitted.

The project is not primarily a computer vision exercise. Its core contribution is the **interaction design layer** that sits on top of the tracking: the mechanisms that make a noisy, imprecise input channel feel controllable, predictable, and forgiving. The project will be evaluated through a controlled user study measuring selection speed, error rate, perceived workload, and system usability, with results analysed against Fitts's Law.

---

## 2. Problem Statement and Motivation

Conventional graphical user interfaces assume that the user has a free, steady hand. This assumption fails in several common situations:

**Permanent motor impairment.** Individuals with conditions affecting upper-limb motor control — including ALS, spinal cord injury, cerebral palsy, and severe arthritis — are frequently excluded from standard web interaction. Dedicated assistive hardware exists but is expensive and not widely available.

**Temporary impairment.** A fractured wrist, a post-surgical bandage, or a hand injury removes mouse and keyboard access for weeks at a time.

**Situational impairment.** A person cooking with wet or greasy hands, a mechanic with oil-covered fingers, a lab technician wearing contaminated gloves, or a clinician consulting a reference screen cannot touch an input device without breaking a task or a hygiene constraint.

The third category is important to the framing of this project. Situational impairment demonstrates that accessible interaction is not a minority concern — it is a condition that nearly every user enters temporarily. An interface that works without hands benefits a far wider population than the one it was designed for.

**The central HCI difficulty.** Replacing a mouse with head and eye input is not simply a matter of substituting one signal for another. Hands-free input introduces a well-documented interaction problem known as the **Midas Touch problem** (Jacob, 1991): the eyes and head are always active, so the system cannot inherently distinguish between *looking at* an element and *intending to activate* it. Without careful interaction design, the interface fires unintended commands continuously and becomes unusable.

The design question this project addresses is therefore:

> **How can an inherently noisy, always-on input channel be structured — through feedback, timing, and target design — so that a user experiences it as deliberate and controllable rather than accidental?**

---

## 3. Objectives

1. Implement real-time, in-browser head-pose tracking and map it to a stable on-screen cursor.
2. Implement blink detection capable of distinguishing deliberate activation blinks from involuntary blinks.
3. Design and implement two distinct selection mechanisms — **dwell-to-click** and **blink-to-click** — each with explicit visual feedback.
4. Reduce accidental activation (the Midas Touch problem) through interaction design rather than sensor accuracy alone.
5. Build a realistic demonstration application that exercises the interface on an authentic hands-free task.
6. Empirically evaluate the two selection mechanisms through a controlled within-subjects user study.
7. Analyse selection performance against Fitts's Law and report the speed–accuracy tradeoff between the two mechanisms.

---

## 4. Scope

### 4.1 In Scope

- A single-page web application running entirely in the browser.
- Head-pose-driven cursor control with signal smoothing.
- Deliberate-blink detection via Eye Aspect Ratio (EAR).
- Two selection modes with visual feedback: dwell ring and blink confirmation.
- Magnetic target snapping to assist low-precision pointing.
- A short guided calibration procedure.
- A demonstration application: a full-screen, hands-free step-by-step recipe reader with navigation, scrolling, ingredient checkoff, and a timer.
- A user study with 8–12 participants, including quantitative and subjective measures.

### 4.2 Explicitly Out of Scope

The following are deliberately excluded to keep the project achievable within one semester and to concentrate effort on evaluation depth rather than feature count:

- Precise iris/gaze-point tracking (see Section 6.1 for the justification).
- Voice commands or hand-gesture recognition.
- Text entry via an on-screen keyboard.
- Any server-side component, user accounts, or data persistence.
- Mobile device support.

---

## 5. Background and Related Concepts

This project draws directly on material covered in the course.

**Fitts's Law.** The time to acquire a target is a function of its distance and size: `MT = a + b·log₂(2D/W)`. This provides the project's primary quantitative framework. It also motivates a key design decision: because head-pointing precision is poor, the system increases the *effective* target width `W` through magnetic snapping rather than attempting to reduce pointing noise alone.

**The Midas Touch problem (Jacob, 1991).** Identified in early eye-tracking research: because gaze is continuous and partly involuntary, using it directly as a selection signal produces constant false activation. Established mitigations include dwell-time thresholds, explicit confirmation actions, and designated activation regions. This project implements and compares two of them.

**Norman's interaction model — the Gulf of Evaluation.** A user must be able to perceive the system's current state and judge whether their intended action is being understood. In a hands-free interface there is no tactile feedback from a button press, so this gulf widens considerably. The dwell progress ring is the project's principal device for narrowing it: it makes an in-progress action continuously visible and, critically, cancellable before completion.

**Nielsen's usability heuristics.** Three are especially relevant and will guide design decisions: *visibility of system status* (the dwell ring, the tracking indicator), *user control and freedom* (the ability to abort a dwell by looking away), and *error prevention* (blink-duration thresholds that reject involuntary blinks).

**Feedback and control loops (Dix et al.).** The system is modelled as a continuous perception–action loop in which the user adjusts head position based on cursor feedback. Input latency and cursor jitter both degrade this loop directly, which is why signal smoothing is treated here as a usability requirement rather than an implementation detail.

---

## 6. Proposed System Design

### 6.1 Design Decision: Head Pose Rather Than Iris Gaze

A central early decision is to drive the cursor from **head orientation** rather than from eye gaze direction.

Webcam-based gaze estimation on consumer hardware is typically accurate only to within several centimetres on screen, and that accuracy degrades sharply with changes in ambient lighting, seating position, and the presence of eyeglasses. Head pose, derived from the geometry of stable facial landmarks, is substantially more robust under the same conditions.

This decision trades a small amount of conceptual novelty for a large gain in reliability and demonstrability. All of the HCI problems that motivate the project — Midas Touch, dwell-time calibration, feedback design, Fitts's Law analysis — apply identically to a head-driven pointer. The eyes are retained for the *action* (blink), where the signal is binary and far more reliable than a continuous direction estimate.

### 6.2 System Architecture

The system is structured in three layers.

**Layer 1 — Sensing and Signal Processing**

- The webcam stream is acquired via `getUserMedia` and processed frame by frame.
- MediaPipe FaceMesh returns 468 facial landmarks at approximately 30 frames per second.
- Head yaw and pitch are derived from the geometric relationship between stable landmarks (eye corners, nose bridge, chin).
- Raw landmark output is noisy. A **One-Euro filter** is applied to the derived cursor coordinates — an adaptive low-pass filter that suppresses jitter when the user is holding still while remaining responsive during fast movement. This is the single most important component for perceived quality.
- **Eye Aspect Ratio (EAR)** is computed from the vertical and horizontal distances between eyelid landmarks. A closure is registered when EAR falls below a calibrated per-user threshold.

**Layer 2 — Interaction Logic**

This layer contains the project's design contribution.

- **Cursor mapping.** Head rotation is mapped to screen position with a non-linear transfer function: small movements near the centre are fine-grained, larger rotations accelerate, so the full screen is reachable without extreme neck movement.
- **Magnetic target snapping.** The cursor is attracted to the nearest interactive element within a defined radius, with attraction strength increasing as the cursor approaches. This effectively enlarges `W` in Fitts's Law terms and is the main compensation for limited pointing precision.
- **Dwell-to-click.** Holding the cursor on a target begins a radial progress arc that completes in approximately 1.0 seconds. The arc is cancellable: moving away before completion aborts the action with a visible reset. The dwell threshold is adjustable so it can be examined as a design variable.
- **Blink-to-click.** A blink is accepted as an activation only when eye closure exceeds roughly 250 ms, which lies above the duration of a typical involuntary blink. Shorter closures are ignored. This threshold is the project's primary Midas Touch defence in this mode.
- **Calibration.** A five-point, approximately 20-second calibration sequence establishes the user's neutral head position, comfortable range of motion, and individual EAR baseline, which varies considerably between users and is strongly affected by eyeglasses.

**Layer 3 — Demonstration Application**

To evaluate the interface on an authentic task rather than on abstract targets, a **hands-free recipe reader** will be built: a full-screen, step-by-step cooking interface with next/previous navigation, scrolling, ingredient checkoff, and a cooking timer, all operable without touching the device.

This task was chosen because the situational impairment it addresses — cooking with wet or dirty hands — is immediately recognisable to any evaluator and requires no explanation.

### 6.3 Privacy Design

All processing occurs within the browser using client-side inference. No video frames are transmitted or stored at any point. Because users are reasonably sceptical of any interface that requests camera access, this guarantee will be communicated explicitly in the interface itself — through a persistent indicator and a clear pre-permission explanation — and user trust in that claim will be examined in the post-study questionnaire.

---

## 7. Technology Stack

| Component | Technology | Justification |
|---|---|---|
| Face landmark detection | MediaPipe Tasks Vision (FaceMesh) | Runs in-browser via WebGL; no server inference required |
| Application framework | React (or vanilla JavaScript) | Component structure for UI state |
| Rendering / feedback | HTML5 Canvas + SVG | Cursor overlay and dwell progress arc |
| Signal smoothing | One-Euro filter (implemented from specification) | Jitter suppression with low added latency |
| Camera access | WebRTC `getUserMedia` | Standard browser API |
| Analysis of study data | Python (pandas, matplotlib) or spreadsheet | Fitts's Law regression and figures |
| Deployment | Static hosting (GitHub Pages / Netlify) | No backend component exists |

Hardware requirement: a standard laptop with an integrated webcam. **No specialised hardware is needed**, which materially reduces project risk and makes the system reproducible by the evaluator.

---

## 8. Evaluation Methodology

The evaluation is the core academic component of this project and is planned in detail.

### 8.1 Study Design

- **Design:** Within-subjects, with condition order counterbalanced to control for learning effects.
- **Participants:** 8–12 university students. At least two participants will wear eyeglasses, since eyeglass reflections are known to degrade eyelid landmark detection and this limitation must be reported rather than avoided.
- **Conditions:**
  - **A — Dwell-to-click**
  - **B — Blink-to-click**
  - **C — Conventional mouse** (baseline for comparison)

### 8.2 Tasks

**Task 1 — Fitts's Law target acquisition.** A standard reciprocal tapping task presenting targets at three widths and three distances, with repeated trials at each combination. This yields the data needed to fit the Fitts's Law regression.

**Task 2 — Realistic application task.** Participants complete a defined sequence of steps in the recipe reader (advance through steps, check off ingredients, start the timer). This measures performance in a realistic, non-abstract context.

### 8.3 Measures

**Quantitative**

- Movement time per trial, regressed against Index of Difficulty `ID = log₂(2D/W)`; regression coefficients and R² reported per condition.
- Error rate: selections on an incorrect target.
- False activation rate per minute: unintended selections — the direct empirical measure of the Midas Touch problem.
- Task completion time for the application task.

**Subjective**

- **NASA-TLX** administered after each condition, measuring perceived mental demand, physical demand, effort, and frustration. Physical demand is expected to be a meaningful differentiator, since sustained head movement causes neck fatigue.
- **System Usability Scale (SUS)** administered at the end of the session.
- A short structured interview, including a question on whether participants believed the local-processing privacy claim.

### 8.4 Expected Outcome

The anticipated result is a clear speed–accuracy tradeoff: blink-to-click is expected to be faster but to produce more false activations, while dwell-to-click is expected to be slower but substantially more reliable. Confirming, refuting, or qualifying this expectation — with measured data — is the intended contribution of the project.

---

## 9. Timeline

| Week | Milestone | Deliverable |
|---|---|---|
| 1 | Literature review; environment setup; MediaPipe FaceMesh running on live webcam | Working landmark detection demo |
| 2 | Head-pose extraction; raw cursor mapping; jitter measurement | Moving (unstable) cursor |
| 3 | One-Euro filter implementation and tuning; calibration screen | Stable, controllable cursor |
| 4 | Dwell ring, EAR blink detection, magnetic snapping | Both selection modes functional |
| 5 | Recipe reader application; visual design and feedback polish | Complete demonstration system |
| 6 | Fitts's Law test harness; pilot study with 2 participants; fixes | Study instrument ready |
| 7 | Full user study with 8–12 participants | Raw dataset collected |
| 8 | Statistical analysis; Fitts's regression and figures; report; demo rehearsal | Final report and presentation |

---

## 10. Deliverables

1. Complete, documented source code in a public repository.
2. A deployed, publicly accessible web application.
3. A user study report containing methodology, results, Fitts's Law regression plots, NASA-TLX and SUS scores, and discussion.
4. A final written report covering design rationale, implementation, evaluation, and limitations.
5. A live demonstration and presentation.

---

## 11. Risks and Mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Poor lighting in the demonstration room degrades landmark detection | High — demo failure | Test in the actual presentation room in advance; bring a portable desk lamp; record a backup demonstration video |
| Cursor jitter makes the system feel broken | High — affects all results | Dedicate a full week (Week 3) to filter tuning; treat it as a usability requirement, not polish |
| Eyeglass reflections impair blink detection | Medium | Recruit participants with glasses deliberately; use a per-user calibrated EAR threshold; report the limitation honestly |
| Neck fatigue during extended sessions | Medium | Limit study sessions to approximately 20 minutes; capture fatigue explicitly via NASA-TLX physical demand |
| Insufficient time for the user study | High — the study is the core contribution | Freeze all feature development at the end of Week 5 |
| Scope creep (voice, gestures, text entry) | High | Explicitly declared out of scope in Section 4.2 |

---

## 12. Limitations

The system assumes a single seated user facing the camera in reasonable lighting. It is not intended as a replacement for clinical-grade assistive technology, and no participants with motor impairments will be recruited for the study — the evaluation uses able-bodied participants under simulated hands-free conditions. This is a genuine limitation on the generalisability of the findings and will be stated as such in the final report.

---

## 13. References

1. Dix, A., Finlay, J., Abowd, G. D., & Beale, R. *Human–Computer Interaction* (3rd ed.). Pearson. *(Course textbook)*
2. Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement. *Journal of Experimental Psychology*, 47(6).
3. Jacob, R. J. K. (1991). The use of eye movements in human–computer interaction techniques: what you look at is what you get. *ACM Transactions on Information Systems*, 9(2).
4. Casiez, G., Roussel, N., & Vogel, D. (2012). 1€ Filter: A simple speed-based low-pass filter for noisy input in interactive systems. *Proceedings of CHI 2012*.
5. Soukoreff, R. W., & MacKenzie, I. S. (2004). Towards a standard for pointing device evaluation: Perspectives on 27 years of Fitts' law research in HCI. *International Journal of Human–Computer Studies*, 61(6).
6. Hart, S. G., & Staveland, L. E. (1988). Development of NASA-TLX: Results of empirical and theoretical research. *Human Mental Workload*.
7. Brooke, J. (1996). SUS: A quick and dirty usability scale. *Usability Evaluation in Industry*.
8. Nielsen, J. (1994). *Ten Usability Heuristics for User Interface Design*. Nielsen Norman Group.
9. Soukupová, T., & Čech, J. (2016). Real-time eye blink detection using facial landmarks. *Computer Vision Winter Workshop*.
