# Hyperframes Composition Brief: HireRank

## Objective

Create a short launch-style brag video for **HireRank** — an explainable, deterministic resume
ranking platform. Tone: quiet premium product film where restraint is the flex. The video shows the
product's own landing-page demo computing a real score with the real engine.

## Output

- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: **landscape — 1920x1080**, 30 fps
- Duration: **23.46 s** (5 scenes; sums exactly to 23.46)

## Source Material

- Project root: `/home/deepansh/hirerank`
- Primary files read:
  - `src/app/page.tsx` — landing page: hero headline, badge copy, section structure
  - `src/app/globals.css` — "Graphite & Copper" palette tokens
  - `src/app/layout.tsx` — Inter + Instrument Serif
  - `src/components/landing/live-demo.tsx` — the interactive demo that runs the real engine
  - `src/app/candidate/applications/[applicationId]/page.tsx` — score breakdown + evidence UI
  - `src/lib/types.ts` — `SCORE_CRITERIA`, `DEFAULT_WEIGHTS`, `RankingResult`, `EvidenceItem`
  - `src/services/ranking/engine.ts` — `rankResume`
  - `README.md`
- Product name: **HireRank**
- Tagline / strongest claim: *"Hire smarter with resumes that explain themselves"* (hero H1) and
  *"Explainable matching · local-first · human-in-the-loop"* (hero badge)
- Key UI or visual moment to recreate: the **LiveDemo result panel** — copper SVG score ring,
  five per-criterion breakdown bars, matched/missing skill badges — plus the **evidence snippet
  list** from the application detail page.
- Copy that must appear verbatim:
  - `Hire smarter with resumes that explain themselves`
  - `Explainable matching · local-first · human-in-the-loop`
  - `Compute match score`
  - `Overall match score`
  - `rule-based-v1`
  - `All required skills found`
  - `Evidence from your resume`
  - `demonstrated`
  - `Explainable resume matching.`
  - `A human always makes the hiring decision.`
- **Grounded numbers** (computed by running the real engine — see
  `scripts/brag-compute-demo-score.ts`, output 80): overall **80**; Required skills **40/40**;
  Preferred skills **10/20**; Experience **7.5/15**; Role relevance **20/20**; Projects **2.5/5**;
  matched skills **TypeScript, Node.js, PostgreSQL, REST APIs, Docker**; preferred not evidenced:
  **AWS**; confidence **LOW**; method **rule-based**; methodology **rule-based-v1**.
- **No real personal data.** The demo resume subject ("Aisha Rahman — Backend Engineer") is the
  product's own fictional placeholder from `live-demo.tsx`. Nothing from the seeded database, no
  real candidate names, no exports.

## Creative Direction

- Tone preset: **`polished`**
- Creative direction: quiet premium product film — the honesty is the flex
- Interpretation: 5 scenes with genuine holds; soft crossfades 0.5–0.7s; one hard cut only, on the
  button click into the score payoff; light-to-medium weights, generous tracking; copper reserved
  for meaning (the score, the accent word, the focus ring). Audio restraint: one bed, four cues.
- Angle: every hiring tool says "trust the AI"; HireRank shows its work. The film is the product
  doing the one thing it claims — computing an explainable score — on screen, in real time, with the
  receipt visible.
- Hook: the hero headline, verbatim, on the site's graphite ground with its mesh + grid treatment.
- Outro / punchline: the wordmark, then `Explainable resume matching.` and
  `A human always makes the hiring decision.`
- Avoid:
  - Generic SaaS language ("streamline your workflow", "10x faster", "supercharge")
  - Abstract filler visuals, color washes, particle systems
  - Unrelated visual redesign — this is HireRank's palette and type, not a new brand
  - Invented statistics of any kind

## Visual Identity

- Background: `#202329` (graphite)
- Text: `#F4F2ED` (paper)
- Accent: `#B77B54` (copper)
- Supporting: sage `#858C70` (matched / ≥70% bars), slate `#737B86` (muted / <40% bars),
  surfaces `#262A32`, `#2C313B`, `#343A46`
- Display font: **Instrument Serif** italic 400 — shipped as
  `assets/fonts/instrument-serif-italic.woff2` (+ normal face) with `@font-face`, because it is not
  a bundled Hyperframes family. Used only for the italic accent phrase and the wordmark, exactly as
  the site uses it.
- Body font: **Inter** (bundled with Hyperframes — resolves by name, no `@font-face` needed)
- Visual references from the project:
  - the hero's `mesh-bg` radial glow + `grid-lines` hairline grid
  - the copper SVG score ring (`stroke: var(--copper)`, `stroke-width: 8`, `-rotate-90`)
  - the breakdown bar colour rule: sage ≥70%, copper ≥40%, slate below
  - success / destructive badge pair for matched / missing skills
  - `rounded-lg` cards on `--card` with a `--border` hairline

## Storyboard

Creative contract: `brag-output/brag-plan.md`. Scene summary:

1. **Hook** — 4.39s (0.00 → 4.39) — badge chip, then the hero headline revealing per word;
   "explain themselves" in Instrument Serif italic with the copper gradient. Soft crossfade out.
2. **The engine** — 4.35s (4.39 → 8.74) — the LiveDemo panel: Resume card + Job card + the copper
   `Compute match score` button; a cursor tracks in and clicks it; a copper progress hairline
   sweeps. Hard cut on the click into scene 3.
3. **The score** — 5.99s (8.74 → 14.73) — result panel lands; copper ring draws and counts 0 → 80;
   `Overall match score` + `rule-based-v1`; five breakdown bars fill on the beat grid; then
   `All required skills found` and the five matched chips arrive as one group, with AWS noted as the
   preferred skill not evidenced. Soft crossfade out.
4. **Evidence** — 3.83s (14.73 → 18.56) — `Evidence from your resume` card; `PostgreSQL` chip with
   the `demonstrated` badge; the verbatim snippet fades in and holds. Soft crossfade out.
5. **Outro** — 4.90s (18.56 → 23.46) — wordmark + copper ring mark, then
   `Explainable resume matching.` and `A human always makes the hiring decision.`; bed fades out;
   long hold.

## Audio

- Audio role: warm corporate bed, restrained
- Audio arc: bed opens under the hook and stays flat and calm; four quiet cues mark the click, the
  score landing, the chip set and the wordmark; the bed fades out under the last line.
- Music: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3` (copied in)
- Music treatment: `data-volume` 0.32, `data-fade-in` 0.6, `data-fade-out` 1.2. No ducking — there is
  no voiceover.
- Music cue guidance: bundled preset at
  `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json`
  (109.96 BPM). **Strong-cue locks (3):** 8.74s (intensity 0.99) for the score ring landing;
  17.47s (0.99) for the evidence snippet; 19.66s (0.96) for the wordmark. **Beat-grid sequential
  events:** the five breakdown bars at 9.83 / 10.37 / 10.93 / 11.46 / 12.02 (±0.10s); the
  `All required skills found` label at 12.55 and the chip group at 13.11; evidence card elements at
  15.29 / 15.84; outro lines at 20.19 / 20.75. Cues are hints — readability and pacing win.
- Audio-reactive treatment: **subtle**. Per-frame data extracted to
  `assets/music/audio-data.json` (30 fps, 8 bands, `{fps, totalFrames, frames:[{time,rms,bands}]}`).
  Wire **at least one** brand element to it: the copper glow behind the hero accent phrase and the
  score ring's halo should breathe 3–6% with RMS/bass. No waveform, no equalizer bars, no musical
  notes, no strobing, no text scaling that hurts readability.
- Audio-coupled moments:
  - Scene 2 — cursor press on `Compute match score` — simulated interaction → `interface/click_003.ogg`
  - Scene 3 — score ring landing — major reveal → `impact/impactSoft_medium_001.ogg`
  - Scene 3 — matched chip group arriving — sequential item set → `casino/card-slide-1.ogg`
  - Scene 5 — wordmark landing — logo payoff → `impact/impactBell_heavy_000.ogg`
- SFX selection guidance: all four are low or medium HF-risk per `sfx-analysis.md` (copied to
  `brag-output/sfx-analysis.md`). Each fires at the **start** of its animation, peaks one frame after
  its picture, sits 3–6 dB over the bed, and is used exactly once. Rotate nothing — four distinct
  sounds, four distinct moments.
- SFX analysis guidance: `brag-output/sfx-analysis.md` — prefer low/medium HF risk; the casino
  family is 41/51 high-risk, so `card-slide-1` (medium) is the one casino file used, once, quiet.
- Exact SFX choice: filenames above are fixed by the plan; timestamps, density and volume are
  Hyperframes' to set against the implemented animation.
- Audio files: music, cue JSON, audio-data JSON and the four SFX are already copied into
  `brag-output/composition/assets/`.

## Hyperframes Instructions

Load the Hyperframes skills (`hyperframes` + `references/format.md`, `references/motion.md`,
`references/look.md`; `hyperframes-registry`; `media-use`; `hyperframes-cli`). This is `/brag`'s own
workflow — skip the `hyperframes` storyline step: no `references/types/*`, no `references/story.md`,
no proposed storylines, no `SPEC.md`. The brag plan and this brief replace them, including the LOOK
line. Skip `usage`, `history`, `feedback` and `REVIEW.md`; `check` is the gate. Do not route into the
generic launch-video workflow. Prefer native Hyperframes conventions over anything in `/brag`.

Requirements:

- Show at least one real UI element from the source project — the LiveDemo result panel and the
  evidence card are the requirement, and both are recreations of real components.
- Keep all text readable in the final render. Reading floors: short label ≈0.8s settled; a sentence
  ≈0.3s per word; the film's last line ≥2s.
- Total duration 23.46s, inside the 15–25s window.
- Include the music bed and the four SFX.
- Treat the audio notes as guidance, not a cue sheet; choose exact SFX timestamps after the visual
  animation exists.
- Treat cue metadata as optional timing hints; ignore any cue that hurts readability or pacing.
- Major reveals may move toward a strong cue within ±0.15s; smaller entrances within ±0.10s. Three
  strong-cue locks total.
- Use local assets for all audio and fonts. No network fetches, no remote runtimes.
- Declare the palette and fonts as `data-composition-variables` on the root `<html>` so the film is
  re-brandable from Studio.
- Run `npx hyperframes check` before render — it is the single gate.
- Keep creation and rendering local. No remote or publishing workflows.