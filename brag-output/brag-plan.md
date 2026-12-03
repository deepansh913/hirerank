# Brag Plan: HireRank

## What is this app?

HireRank is an AI-powered resume ranking and recruitment platform: a candidate uploads a
resume, applies to a job with one click, and gets an **explainable 0–100 match score** with a
per-criterion breakdown, matched/missing skills and verbatim evidence snippets from the resume.
Recruiters see every applicant ranked and move them through a pipeline. It runs with **zero
external AI API calls** — the ranking engine is a transparent, deterministic rule-based scorer.

## The angle

Every other hiring tool says "trust the AI." HireRank's whole pitch is the opposite: **show your
work**. The score is a weighted sum of five named criteria, every point is traceable to a line of
the resume, and the engine refuses to read anything personal. The video is a quiet premium product
film where the *restraint* is the flex — no hype, no invented stats, just the product doing the one
thing it claims to do, on screen, in real time.

The strongest proof available: the landing page runs the **real production `rankResume` engine in
the browser**. So the video can show an actual score being computed by the actual code — not a
mockup. That is the centerpiece.

## Hook (first 2-3 seconds)

The site's own hero headline, verbatim, on the site's own graphite ground with its mesh + grid-line
treatment:

> **Hire smarter with resumes that _explain themselves_**

"explain themselves" is set in Instrument Serif italic with the copper gradient — exactly the
treatment the landing page gives it (`font-display italic text-gradient`). Above it, the site's own
badge: *Explainable matching · local-first · human-in-the-loop*.

## Key moments (the middle)

- **The real engine, running.** The landing page's LiveDemo panel: a resume card and a job card
  side by side, and a cursor that moves to **"Compute match score"** and clicks it. This is the
  product's own demo, not a recreation of a metaphor.
- **80 lands.** The copper score ring draws and the number counts 0 → **80**. This number is not
  invented — it is the output of running HireRank's `rankResume` on the demo inputs (see
  `scripts/brag-compute-demo-score.ts`).
- **The five criteria, named and weighted.** Required skills 40/40 · Preferred 10/20 ·
  Experience 7.5/15 · Role relevance 20/20 · Projects 2.5/5 — the site's own `DEFAULT_WEIGHTS`,
  filling as bars.
- **Matched, with the gap admitted.** Five matched-skill chips arrive; the one preferred skill that
  is *not* evidenced (AWS) is shown as the gap, because the product's whole character is admitting
  what it cannot see.
- **The evidence.** A verbatim resume snippet behind the `demonstrated` badge — the receipt.

## Outro / punchline

The wordmark, then the site's own footer line, split for reading:

> **HireRank**
> Explainable resume matching.
> A human always makes the hiring decision.

No URL, no CTA, no "available now". The last line is the product's actual position and it is the
joke and the promise at once.

## User flow worth showing

**entry → key action → result**, taken straight from the landing page's LiveDemo:

1. **Entry** — resume text + job description pasted into the demo panel (the product's own sample:
   "Aisha Rahman — Backend Engineer" against "Senior Backend Engineer").
2. **Key action** — the user presses **Compute match score**.
3. **Result** — the 0–100 score, the five-criterion breakdown, matched/missing skills, and the
   verbatim evidence snippet.

Scenes 2–4 are this flow. Scene 1 frames it, scene 5 lands it.

## Tone

- **Preset:** `polished`
- **Creative direction:** quiet premium product film — the honesty is the flex
- **Interpretation:** 5 scenes with real holds; slow soft crossfades (0.5–0.7s) and no hard cuts
  except the one into the score payoff; light-to-medium type weight with generous tracking; copper
  used only where it means something (the score, the accent word, the focus ring). Restraint in
  audio: one warm bed, three or four quiet cues, nothing stacked.

## Format: landscape — 1920x1080 (30 fps)
## Duration: 23.46 seconds

## Visual identity (from the project)

- **Background:** `#202329` (graphite — `--background` / `--graphite` in `src/app/globals.css`)
- **Accent:** `#B77B54` (copper — `--primary` / `--copper`)
- **Text:** `#F4F2ED` (paper — `--foreground` / `--paper`)
- **Supporting:** sage `#858C70` (matched/positive), slate `#737B86` (muted), surfaces
  `#262A32` / `#2C313B` / `#343A46`
- **Display font:** Instrument Serif (italic, 400) — editorial headings only, as the site uses it
- **Body font:** Inter (bundled with Hyperframes)
- **Strongest visual element:** the copper score ring — an SVG donut on graphite, stroke
  `var(--copper)`, with the score set large and tabular in the middle. Secondary: the five
  breakdown bars, coloured sage ≥70% / copper ≥40% / slate below, exactly as
  `src/components/landing/live-demo.tsx` colours them.

## Share copy (draft)

HireRank scores every resume against the job with a breakdown you can actually read — and it never
looks at your name, age or photo. The landing page runs the real engine in your browser; this demo
scored 80/100.

## Audio direction

- **Role:** warm corporate bed, restrained
- **Music:** `happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` — "steady and clean", the
  track the tone table recommends for `polished`. Enters at 0 with a short fade-in; fades out under
  the final wordmark.
- **Music treatment:** volume 0.32; fade-in 0.6s; fade-out over the last 1.2s. No ducking (no
  voiceover).
- **Music cue guidance:** bundled preset read —
  `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json`
  (tempo 109.96 BPM, beat spacing ≈0.545s). Strong cues used: **8.74s** (0.99), **17.47s** (0.99),
  **19.66s** (0.96). Beat-grid windows for sequential events: bars on 9.83 / 10.37 / 10.93 / 11.46 /
  12.02; chips and labels on 12.55 / 13.11 / 15.84 / 20.19 / 20.75.
- **Audio-reactive treatment:** subtle. Music RMS/bass gently breathes the copper glow behind the
  hero word and the score ring's halo (3–6% scale, soft glow only). No waveform, no equalizer, no
  strobing. Extracted per-frame data: `assets/music/audio-data.json` (30 fps, 8 bands).
- **SFX posture:** sparse — 4 cues total, all low/medium HF-risk per `sfx-analysis.md`.
- **Audio-coupled moments:** the cursor click on *Compute match score*; the score ring landing; the
  evidence snippet landing; the final wordmark.
- **Restraint rule:** nothing stacks, nothing repeats, no whoosh on every transition. The bed carries
  the film; the cues only mark the four moments that matter.

## Storyboard

### Scene 1 — Hook — 4.39s (0.00 → 4.39)

Graphite ground with the landing hero's mesh gradient and grid lines. The badge chip
*Explainable matching · local-first · human-in-the-loop* settles first, then the headline arrives
word by word: **Hire smarter with resumes that _explain themselves_** — "explain themselves" in
Instrument Serif italic with the copper gradient. Everything holds, dead still, until the crossfade.

Sequential/interaction: yes — the headline reveals per word (blur 6px → 0, 0.13s, 0.067s apart),
then holds.
Audio intent: the bed opens up; nothing else. The headline carries itself.
Audio-coupled idea: none — deliberate silence under the hook so the score payoff later has room.
Music: warm steady bed, fade-in over 0.6s.
Transition mood: soft crossfade (0.56s) → Scene 2

### Scene 2 — The engine — 4.35s (4.39 → 8.74)

The LiveDemo panel, full and legible: a **Resume** card ("Aisha Rahman — Backend Engineer", skills
line) and a **Job** card ("Senior Backend Engineer", required + preferred skills), with the copper
**Compute match score** button below. A cursor slides in from the right, tracks to the button, and
clicks it. The button takes its pressed state; a thin copper progress hairline sweeps under it.

Sequential/interaction: yes — simulated cursor movement and a real click on the button.
Audio intent: one precise, quiet click. The only sound in the first half of the film.
Audio-coupled idea: `interface/click_003.ogg` on the cursor press (low HF risk, 0.01s).
Music: bed continues, unchanged.
Transition mood: hard cut on the click's rebound → Scene 3 (the payoff comes in slightly large and
settles — a match cut on the click)

### Scene 3 — The score — 5.99s (8.74 → 14.73)

The result panel lands. The copper ring draws and the number counts 0 → **80**, settling on
**80** with "Overall match score" and "rule-based-v1" beneath. Then the five breakdown bars fill in
order — Required skills 40/40, Preferred skills 10/20, Experience 7.5/15, Role relevance 20/20,
Projects 2.5/5 — coloured sage / copper / slate by percentage, exactly as the product colours them.
Then "All required skills found" and the five matched chips (TypeScript, Node.js, PostgreSQL,
REST APIs, Docker) arrive together, with AWS noted as the one preferred skill not evidenced. The
full set holds, still, until the crossfade.

Sequential/interaction: yes — five bars fill one by one on the beat grid, then the chip set arrives
as one group and holds.
Audio intent: one warm soft-thud as the score lands; the bed does the rest.
Audio-coupled idea: `impact/impactSoft_medium_001.ogg` at the ring landing (low HF risk, 0.12s);
`casino/card-slide-1.ogg` under the chip set (medium HF risk, used once, quiet).
Music: bed; the ring's copper halo breathes with RMS.
Transition mood: soft crossfade (0.56s) → Scene 4

### Scene 4 — Evidence — 3.83s (14.73 → 18.56)

The receipt. A card headed **Evidence from your resume**; the skill chip **PostgreSQL** with its
`demonstrated` badge; then the verbatim snippet fades in —
*"…processed 2M transactions/day and reduced latency by 40%."* — and holds.

Sequential/interaction: none — one card, one reveal, one hold.
Audio intent: near silence; the bed only.
Audio-coupled idea: none. This scene is the exhale.
Music: bed, dropping slightly in presence.
Transition mood: soft crossfade (0.54s) → Scene 5

### Scene 5 — Outro — 4.90s (18.56 → 23.46)

Graphite, almost empty. The **HireRank** wordmark lands with the copper ring mark beside it, then
two lines settle beneath it: **Explainable resume matching.** and **A human always makes the hiring
decision.** The bed fades out under them and the frame holds.

Sequential/interaction: none — three elements, three beats, then a long hold.
Audio intent: one deep bell on the wordmark, then the bed fades away.
Audio-coupled idea: `impact/impactBell_heavy_000.ogg` on the wordmark landing (medium HF risk, used
once); music fade-out over the final 1.2s.
Music: fade to silence under the last line.
Transition mood: none — this is the end card.

**Music mood for this video:** warm, steady, clean corporate bed at low volume — restraint as the
creative choice.
**Audio summary:** a single steady bed under the whole film with four quiet cues (one click, one
soft thud, one card slide, one bell), fading out under the final line.