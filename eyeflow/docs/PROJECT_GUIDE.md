# EyeFlow
## The complete guide, in plain words

**Hifza Malook** (BCSF24M038) · **Hareem Fatima** (BCSF24M045)
Human–Computer Interaction, Semester 5 · Instructor: Tayyaba Tariq

---

### How to read this guide

Start at Part 1 and go in order. Nothing later depends on knowing
anything you haven't read yet. Technical words are introduced one at a
time, in bold, and explained the moment they appear. There is a glossary
at the end if you forget one.

If you only have twenty minutes, read Part 1, Part 3 and Part 5.

---

# Part 1 — What this project is

**EyeFlow lets a person use a website without touching anything.**

You move the mouse pointer by **moving your head**. You "click" either by
**holding still for one second**, or by **blinking deliberately**.

That's the whole idea. Everything else in this guide is detail about how
it works and why each decision was made.

It runs entirely inside a web browser. There is no app to install, no
special hardware, and no server. Just a laptop with a webcam.

---

# Part 2 — The problem it solves

Every interface ever designed assumes you have a free, steady hand. Mouse,
trackpad, touchscreen, keyboard — all of them need a hand.

That assumption breaks for three very different groups of people:

**Group 1 — permanently.** Someone with ALS, a spinal injury, cerebral
palsy, or severe arthritis. Assistive hardware exists for them, and it is
expensive enough that most people who need it don't have it.

**Group 2 — for a few weeks.** Someone with a broken wrist or a burn. Long
enough to be genuinely disabling. Short enough that nobody is going to buy
special equipment for it.

**Group 3 — for ten minutes.** Someone cooking, with hands covered in raw
chicken and dough. Or wearing gloves they can't contaminate.

Group 3 is the clever part of this project. That person isn't disabled at
all — they're just **busy**. And for those ten minutes, the interface is
exactly as unusable to them as it is to someone in Group 1.

> **The line to remember:** *"This is the case nobody designs for, and the
> one almost everybody lives through."*

That's why the demo application is a recipe. It makes the person marking
your project recognise the problem from their own life.

---

# Part 3 — What it feels like to use

Before any technical explanation, here is what actually happens on screen.
Picture it as a sequence:

**Step 1.** You open the recipe page. The browser asks for permission to
use your camera. You allow it.

**Step 2 — Calibration.** Five dots appear, one at a time: centre, left,
right, top, bottom. You look at each one and keep your head still for
about a second and a half. The whole thing takes about twenty seconds.
This happens once; after that it remembers you.

**Step 3.** A cursor appears on screen. **You turn your head left, the
cursor goes left.** Nod down, it goes down. It follows your head, not your
eyes.

**Step 4 — Selecting something.** You move the cursor onto the "Next"
button and **hold it there**. A circular ring starts drawing itself around
the button. It takes one full second to complete. When it closes —
*click*. The recipe moves to step 2.

**Step 5 — Changing your mind.** If you move the cursor away before the
ring finishes, **nothing happens**. The ring resets. No click.

**Step 6 — The faster way.** You can switch to **blink mode**. Now you
point at a button and give a long, deliberate blink. That clicks it. It's
quicker, but you can't change your mind halfway through.

Your hands never move. That's the demonstration.

---

# Part 4 — How it works, stage by stage

Think of it as a pipeline. A picture from the webcam goes in one end, and
a click comes out the other end. There are five stages.

### Stage 1 — Capture the picture

The browser asks the webcam for a picture, about 30 times every second.
Each picture is 640 by 480 pixels. This uses a standard browser feature
called `getUserMedia`.

### Stage 2 — Find the face

A free library from Google called **MediaPipe** looks at that picture and
marks **468 points** on your face — the corners of each eye, the tip of
your nose, the edges of your lips, your jawline, everything.

**Be honest about this part.** You did not write the face-finding code.
You are using a library, which is completely normal and expected. What you
built is everything that happens *after* this.

### Stage 3 — Turn 468 points into two useful numbers

468 points is far too much information. You only need two things:

**(a) Which way is the head pointing?**

MediaPipe also hands you a **transformation matrix** — a small grid of
numbers describing how your head is rotated in 3D space. From it you pull
out two angles:

- **Yaw** — turning left and right (shaking your head "no")
- **Pitch** — tilting up and down (nodding "yes")

> **Why use the matrix instead of measuring distances between points?**
> Because if you measured, say, the distance from your nose to your ear,
> that distance also changes when you simply lean *closer* to the camera.
> The system would think you turned your head when you didn't. The matrix
> separates rotation from distance, so leaning in and out doesn't move the
> cursor. This is a good detail to mention in a viva.

**(b) Are the eyes open or closed?**

You measure the **Eye Aspect Ratio**, usually written **EAR**:

> **EAR = height of the eye opening ÷ width of the eye**

- Eye open → about **0.3**
- Eye closed → about **0.1**

> **Why divide by the width?** Because if you just measured height, moving
> closer to the camera would make your eye look taller, and the system
> would think you'd opened your eyes wider. Dividing by width cancels that
> out — the ratio stays the same whether you're near or far. This is
> called being *scale-invariant*.

### Stage 4 — Smooth out the shaking

Face tracking is slightly noisy. Even when you sit perfectly still, the
468 points wobble by a pixel or two every frame. Left alone, the cursor
would shiver constantly.

Fixing this properly is harder than it sounds — Part 5.2 explains it in
full.

### Stage 5 — Decide whether that counts as a click

**This stage is your actual project.** Stages 1–3 are a library. Stage 4
is a published algorithm. Stage 5 is where all your design decisions live:
dwell, blink, and snapping.

---

# Part 5 — The three hard problems

Every interesting part of this project is a response to one of these three
problems. If you understand these, you understand the project.

## 5.1 — Knowing when someone *meant* it

### The problem

Your head and eyes never stop moving. You are always looking *somewhere*.

So if "looking at a button" simply meant "click that button", the system
would fire constantly. You'd click everything your gaze passed over. The
interface would be unusable — not because the tracking is bad, but because
it can't tell the difference between **looking** and **choosing**.

This has a famous name: the **Midas Touch problem**, named by Robert Jacob
in 1991. King Midas turned everything he touched into gold, and so he
couldn't eat.

> **The crucial insight:** you cannot solve this with better tracking. A
> more accurate camera doesn't help at all. The problem isn't *where* you
> are looking — it's *whether you meant it*.

### The solution — use time as the signal

Your project's answer is that **duration separates an accident from a
decision.**

**For blinking,** the numbers come from human physiology:

| How long the eyes are closed | What it means | What EyeFlow does |
|---|---|---|
| Under 250 ms | An involuntary blink | **Ignore it** |
| 250 to 900 ms | A deliberate blink | **Click** |
| Over 900 ms | Resting your eyes | **Ignore it** |

An involuntary blink — the kind you do hundreds of times an hour without
noticing — lasts about 100 to 150 milliseconds. So the threshold is set at
250 ms, safely above it. If you hold your eyes shut longer than that, you
had to *decide* to.

> **Don't forget the upper limit.** Without the 900 ms cutoff, closing
> your eyes to think for a moment would click something. Examiners like
> this detail because it shows you thought past the obvious case.

**For dwell,** the rule is simpler: hold the cursor still on a target for
**1000 ms** and it clicks. A ring fills up while you wait, so you can see
it coming, and moving away cancels it.

### Why have two methods at all?

Because they trade off against each other, and comparing them is a real
research question:

| | **Dwell** | **Blink** |
|---|---|---|
| Speed | Slower | Faster |
| Can you cancel? | **Yes** — move away | No |
| Can you see it coming? | **Yes** — the ring | No |
| False activations | Fewer | More |
| Works with glasses? | Fine | Harder |

Dwell is safer. Blink is faster. Which is actually better is something you
**measure**, not something you assume — which is what Part 9 is about.

## 5.2 — Shaky cursor versus slow cursor

### The problem

The computer can never tell *exactly* where your head is. Every reading is
off by a pixel or two. So the cursor shivers even when you hold still.

The obvious fix is to average the last several readings. The shivering
goes away — but now you're partly using **old** readings, so when you turn
your head the cursor arrives **late**, dragging behind you.

You're stuck choosing between two bad options:

- **Little smoothing** → fast, but shivers
- **Lots of smoothing** → steady, but laggy

### The solution — the One-Euro filter

The key insight is that **you only notice each problem at different
times**:

- Shivering only bothers you when you're **holding still**, trying to aim
- Lag only bothers you when you're **moving fast**, travelling the screen

They never bother you at the same moment. So instead of picking one
setting and living with it, **change it automatically**:

> **Moving slowly? Smooth hard.** You're aiming — steadiness is what
> matters.
> **Moving fast? Barely smooth.** You're travelling — speed is what
> matters.

That's the **One-Euro filter** (Casiez, Roussel & Vogel, 2012). It watches
how fast your head is moving and adjusts its own smoothing moment by
moment.

**A familiar comparison:** it's image stabilisation on a phone camera. A
good one removes your hand tremor, but when you deliberately swing the
camera sideways it keeps up instead of fighting you.

### Its two settings

| Setting | Default | In plain terms |
|---|---|---|
| **Min cutoff** | 1.0 | How steady the cursor is when you hold still. Lower = steadier. |
| **Beta** | 0.012 | How fast it reacts once you start moving. Higher = more responsive. |

**If asked to tune it live:** cursor shivers when still → lower the min
cutoff. Cursor lags when you move → raise beta.

## 5.3 — A head is an imprecise pointer

### The problem

Even perfectly smoothed, head pointing isn't accurate. You'll land within
roughly 50 pixels of where you meant. No amount of filtering fixes that —
it's a limit of the human neck, not of the software.

### Fitts's Law

**Fitts's Law** (Paul Fitts, 1954) is one of the oldest and most reliable
findings in HCI. It says:

> **How long it takes to hit a target depends on how far away it is and
> how big it is.**

Far and small is hard. Near and big is easy. Obvious — but Fitts turned it
into a formula you can actually calculate with:

> **MT = a + b × log₂(A / W + 1)**

| Symbol | Meaning |
|---|---|
| **MT** | Movement time — how long the person took |
| **A** | Amplitude — the distance to the target |
| **W** | Width — how big the target is |
| **a**, **b** | Two numbers you get by fitting the equation to real data |

The `log₂(A/W + 1)` part is called the **Index of Difficulty**, or **ID**,
and it's measured in **bits**. A high ID means a hard target.

### The solution — buy width instead of precision

Look at the formula again. You want MT to be small. There are only two
things you can change: make **A** smaller (targets closer together) or
make **W** bigger (targets wider).

You cannot make the head more accurate. But you *can* make the targets
effectively wider — **magnetic snapping**. The cursor is attracted toward
the nearest button, pulled harder as it gets closer. The button *looks*
the same size on screen, but it behaves like a much bigger one.

> **The line to remember:** *"A head is a blunt instrument, so rather than
> chase precision, we buy width."*

This is also why the recipe reader has only four buttons and why each one
is 92 pixels tall. That's not a lazy layout — it's Fitts's Law applied
deliberately.

---

# Part 6 — Calibration

### Why it's needed

Three things differ from person to person, and the system can't guess any
of them:

1. **Your neutral head position.** Where is your head when you're relaxed
   and looking at the middle of the screen? Everyone sits differently.
2. **Your comfortable range.** How far can you turn your head without
   straining? This maps to the edges of the screen.
3. **Your eyes.** Everyone's eyes are a different shape, so "open" is a
   different EAR number for each person. A threshold that works for you
   might read as permanently-closed for someone else.

### What actually happens

Five dots appear one at a time — centre, left, right, top, bottom. You
look at each and hold still.

While you hold, the system records many readings and takes the **median**
(the middle value) rather than the average. That's deliberate: if you
twitch once, the median ignores it, while an average would be dragged off
by it.

### What it produces

Eight numbers, saved in your browser's **localStorage** under the key
`eyeflow.profile.v1`:

- Your neutral yaw and pitch
- Your comfortable range in each direction
- Which direction counts as positive in each axis
- Your personal open-eye EAR
- Your blink threshold — calculated as **70% of your own open value**

That last one matters. The threshold isn't a fixed number copied from a
paper; it's derived from *your* eyes.

### One more piece — the gain curve

Once calibrated, head angle gets mapped onto screen position. But not in a
straight line. The mapping raises the movement to a power of **1.6**,
which means:

- **Small head movements near the centre** → very small cursor movements,
  so you can aim precisely
- **Large head movements** → large cursor movements, so you can cross the
  screen without straining your neck

This is a standard trick called a **non-linear transfer function**. Mice
do the same thing — it's why a fast mouse swipe travels further than two
slow ones covering the same distance.

---

# Part 7 — The five pages

| Page | What it is | What to do on it |
|---|---|---|
| `index.html` | **Home.** Explains the project | Hold your *mouse* in the hero box for one second — it demonstrates dwell with no camera needed |
| `how-it-works.html` | **Design notes.** Your reasoning written out | Read it — it's essentially your viva answers in order |
| `recipe.html` | **Recipe reader.** The main demo | Cook hands-free through 8 steps |
| `lab.html` | **Test lab.** Target practice plus every setting on a slider | Show that each design variable is adjustable and testable |
| `fitts.html` | **Measurement harness.** The scientific instrument | Show the results screen and the graph |

**The lab page matters more than it looks.** Those sliders aren't a debug
panel. **Each slider is a variable in your experiment.** "What is the best
dwell time?" is a question you answer by moving one and measuring.

**Every page also runs without a camera** — add `?preview=1` to the
address for the recipe or lab, or `?demo=1` for the harness. This is your
safety net if the webcam fails during a demonstration.

---

# Part 8 — The recipe reader in detail

This is the demo application: **Chicken Karahi**, eight steps, cooked
without touching the laptop.

### On screen

- **Top bar:** recipe name, serves 4, 40 minutes, plus controls for mode
  (Dwell/Blink), read-aloud, recalibrate and pause
- **Progress bar:** eight segments showing where you are
- **Middle:** the current step in large text, with a cooking note under it
- **Bottom:** four large buttons

| Button | What it does |
|---|---|
| **Back** | Previous step |
| **Ingredients** | Opens a drawer with all 11 ingredients, tickable hands-free |
| **Timer** | Starts this step's timer, if it has one |
| **Next** | Next step |

### The eight steps

1. Heat half a cup of oil in a karahi over high heat
2. Add the chicken and fry until pale — *5 min timer*
3. Stir in ginger-garlic paste until the raw smell goes — *2 min timer*
4. Add tomatoes, cover, let them break down — *8 min timer*
5. Mash the tomatoes, add salt, chilli, coriander, black pepper
6. Cook on high until the oil separates and rises — *6 min timer*
7. Add julienned ginger and green chillies — *2 min timer*
8. Rest off the heat, finish with fresh coriander — *3 min timer*

Six of the eight have timers. When one finishes it plays a two-tone chime,
generated in the browser rather than loaded as a sound file.

It can also **read each step aloud** using the browser's built-in speech
feature. Note that this is speech *output* only — there are no voice
commands, deliberately, because that's a different project.

### Three design decisions worth defending

**1. Only four buttons, ever.** Every extra button is another thing the
magnetic snapping might grab by mistake. Fewer targets means less
competition for the cursor.

**2. The buttons are 92 pixels tall.** Fitts's Law says a coarse pointer
needs big targets. Instead of fighting that, the layout spends the space.

**3. The 11 ingredients live in a drawer, not on the main screen.** Eleven
checkboxes visible at once would wreck the snapping — eleven competing
targets packed close together. Behind a drawer, they cost nothing until
you actually want them.

> If asked *"why is the layout so empty?"* — that's your answer. It isn't
> empty because you ran out of ideas. It's empty because of Fitts's Law.

---

# Part 9 — How it is measured

A design claim without data is just an opinion. So the project includes a
measuring instrument.

### The standard test

`fitts.html` runs **ISO 9241-411 reciprocal tapping** — an international
standard for measuring pointing devices. Eleven targets are arranged in a
ring, and each selection sends you to the opposite side, so every movement
crosses the full distance.

### The conditions

| | |
|---|---|
| Distances (A) | 250, 400, 550 pixels |
| Target sizes (W) | 40, 70, 120 pixels |
| Total conditions | 3 × 3 = **9** |
| Difficulty range | about 1.6 to 4.0 bits |
| Order | Randomised, so learning effects don't bias one condition |

### What gets recorded

**26 columns for every single trial**, exported as a CSV file: how long it
took, whether the right target was hit, how far from the centre the click
landed, the actual distance travelled, both forms of the difficulty
calculation, and every single setting that was active at the time.

### What it reports

- **Throughput** — bits per second. The headline number for comparing
  input devices. A mouse is typically 4–5 bits/s.
- **R²** — how well the data fits Fitts's Law. Close to 1.0 means the
  model describes the behaviour well.
- **Error rate** — percentage of wrong targets hit
- **Effective width (We)** — explained below
- A **scatter plot** with the fitted line

### Effective width — and the trap question

**Effective width** is calculated as `4.133 × the standard deviation of
where the clicks actually landed`. In plain terms: instead of using how
big you *drew* the target, you use how spread out the person's clicks
actually were. This corrects for someone being deliberately sloppy or
unusually careful, so throughput can be compared fairly between people.

Now, the sharpest question an examiner can ask you:

> ### "Doesn't your magnetic snapping ruin your own measurement?"

It's a genuinely good question, and you have a genuinely good answer.
**Learn this one properly.**

> It *would*, if we measured the wrong position. With snapping on, the
> cursor gets pulled to the centre of the target. So if we recorded where
> the cursor *ended up*, every single click would be dead centre, the
> spread would be exactly zero, effective width would collapse, and
> throughput would be meaningless.
>
> So we don't record that. We record where the person was pointing
> **before** the snap moved them. The code exposes this as `preSnap`,
> and it exists for exactly this reason.
>
> And snapping isn't a fixed feature — it's a **study variable**. The
> setup screen can turn it off, and whether it was on is written into
> every row of data. So "does magnetic snapping actually increase
> throughput?" is a question this harness can *answer* rather than assume.

### Is the instrument trustworthy?

Yes, and you can prove it. The harness was driven through all nine
conditions by a script set to behave exactly according to
`MT = 180 + 170 × ID`. If the instrument is correct, it should recover
those numbers.

It recovered **MT = 176.3 + 172.7 × ID**, with **R² = 0.982**.

That's within about 4% on both numbers — so the entire chain from
recording trials, to grouping them by condition, to fitting the
regression, to drawing the plot, is working correctly.

> ### ⚠ Say this clearly if asked
>
> **That is not a user study.** It is a scripted test that proves the
> instrument works. **No participant data has been collected yet** — that
> is week 7 of the plan. Never let anyone believe otherwise. "We'd rather
> show you a proven instrument than invented numbers" is a strong answer;
> getting caught overselling is the one thing that could genuinely sink
> the viva.

---

# Part 10 — Privacy

Asking someone to switch on their camera is a big request, so the answer
needs to be precise rather than merely reassuring.

| Claim | Why it's true |
|---|---|
| **No server** | The whole project is static files. There is literally nothing to upload to. |
| **No recording** | Frames go from the video element straight into the model in page memory, and are discarded immediately. |
| **No transmission** | All the analysis runs inside your browser. Nothing crosses the network. |
| **One stored thing** | Your calibration profile — eight numbers about your head — in localStorage. |

The face model itself is stored in the project folder, so the whole thing
works with the network cable unplugged.

---

# Part 11 — What's built and what isn't

| Stage of the plan | State |
|---|---|
| Sensing pipeline, head pose, raw cursor | **Done** |
| One-Euro filter, calibration | **Done** |
| Dwell ring, blink gate, magnetic snapping | **Done** |
| Recipe reader | **Done** |
| Test lab | **Done** |
| Measurement harness | **Done and validated** |
| Study with real participants | **Week 7 — not started** |
| Analysis and report | **Week 8 — not started** |

### Honest limitations

Say these before you're asked; it reads as confidence, not weakness.

1. **It needs reasonable light on your face.** A bright window *behind*
   you is the most common cause of the tracker losing you.
2. **Blink mode is harder with glasses**, because reflections interfere
   with the eye aspect ratio measurement.
3. **Head pointing is tiring** over long sessions — which is part of why
   the recipe reader keeps only four actions on screen.
4. **It has only been tested on us.** Testing with someone who actually
   needs it is the biggest gap in the work.

---

# Part 12 — The code, file by file

| File | What it does |
|---|---|
| `js/face-tracker.js` | **Sensing.** Wraps MediaPipe, turns frames into yaw, pitch and EAR. |
| `js/one-euro.js` | The adaptive smoothing filter. |
| `js/calibration.js` | The five-dot calibration, and the profile it produces. |
| `js/pointer.js` | **The core of the project.** Mapping, gain curve, snapping, dwell ring, blink gate. |
| `js/session.js` | Shared setup — owns the camera, the model and the calibration overlay, so all three apps reuse it. |
| `js/recipe.js` | The recipe reader. |
| `js/app.js` | The test lab. |
| `js/fitts.js` | The measurement harness. |
| `js/stats.js` | The maths: regression, effective width, throughput. Unit-tested. |
| `js/site.js` | The website's navigation and the hero demo. |
| `js/stats.js` and `test/` | The maths, with 17 unit tests. |
| `tests/` | 22 browser tests that drive the real pages. |
| `vendor/` | The face model and runtime, stored locally so no internet is needed. |

### How you know it works

Two layers of testing, and you can run both with one command (`npm test`):

**17 unit tests** check the mathematics on its own — the regression, the
effective-width calculation, the throughput formula.

**22 browser tests** drive the real pages in a real browser: every page
loads with no errors, every link works, the dwell probe genuinely takes
1000 ms *and* genuinely cancels if you leave early, all eight recipe steps
work forwards and backwards, the ingredients drawer opens and ticks off,
the harness produces a fit and a nine-row table, and the lab's scoring and
sliders respond.

> If asked *"how do you know it works?"* — that's the answer. Not "we
> clicked around and it seemed fine", but a suite that re-checks the
> behaviour every time.

### The architecture point worth making

The code is in three layers, and **nothing above `face-tracker.js` knows
that a facial landmark exists.** The tracker emits three plain numbers,
and everything above works only with those.

That means the entire sensing layer could be swapped out — for a different
library, or even a completely different sensor — without touching a single
line of the interaction design. That's the sign of a clean separation, and
it's worth pointing out if you're asked about your code structure.

---

# Part 13 — Glossary

| Term | Plain meaning |
|---|---|
| **Dwell** | Holding the cursor still on something to select it |
| **EAR** | Eye Aspect Ratio — eye height ÷ eye width. Tells you if an eye is open |
| **Effective width** | How spread out someone's clicks actually were, used instead of the drawn target size |
| **Fitts's Law** | Time to hit a target depends on its distance and its size |
| **Gain curve** | Mapping small head movements to small cursor movements and large to large |
| **ID** | Index of Difficulty, in bits — how hard a target is to hit |
| **Landmark** | One of the 468 marked points on a face |
| **localStorage** | A small storage space a website gets inside your browser |
| **Magnetic snapping** | Pulling the cursor toward the nearest button |
| **MediaPipe** | Google's library that finds faces in pictures |
| **Midas Touch problem** | When an always-on input fires constantly because it can't tell looking from choosing |
| **One-Euro filter** | Smoothing that adapts to how fast you're moving |
| **Pitch** | Nodding up and down |
| **Pre-snap position** | Where the person was pointing *before* snapping moved the cursor |
| **Throughput** | Bits per second — the standard score for an input device |
| **WASM** | WebAssembly — lets heavy code run fast inside a browser |
| **Yaw** | Turning left and right |

---

# Part 14 — Viva cheat sheet

### The three sentences

1. **"The hard part isn't tracking a face. It's knowing when someone meant
   it."**
2. **"A head is a blunt instrument, so rather than chase precision, we buy
   width."**
3. **"Whether snapping actually helps is a question with an answer — so we
   can switch it off, and we record it in every row."**

### Numbers to know

| | |
|---|---|
| Dwell to select | 1000 ms |
| Blink accepted between | 250–900 ms |
| Involuntary blink | 100–150 ms |
| Face landmarks | 468 |
| Snap radius | 90 px (120 in the study harness) |
| Gain exponent | 1.6 |
| Conditions in the study | 9 (3 distances × 3 sizes) |
| Columns logged per trial | 26 |
| Validation result | MT = 176.3 + 172.7 × ID, R² = 0.982 |
| Unit tests | 17, all passing |

### Names and years

- **Fitts**, 1954 — the law
- **Jacob**, 1991 — the Midas Touch problem
- **Casiez, Roussel & Vogel**, 2012 — the One-Euro filter
- **Norman** — the Gulf of Evaluation (the gap between what a system is
  doing and what you can perceive; the dwell ring exists to narrow it)
- **Nielsen**, 1994 — the usability heuristics. Three apply directly:
  *visibility of system status* (the ring), *user control and freedom*
  (you can abort), *error prevention* (the blink threshold)

### If you don't know an answer

Say so, then say how you'd find out. *"I don't know, but I'd test it on
the lab page by changing that slider and watching the rejected-blink
counter"* is a far better answer than a confident guess. The lab page
exists precisely so that questions can become experiments.
