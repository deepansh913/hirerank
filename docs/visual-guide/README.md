# HireRank Visual Guide

Four animated diagrams that explain the project's structure to someone who has
never read the code. Built for viva prep, onboarding, and the project report.

## How to view

Open **`index.html`** in any browser. It shows all four animations with captions
and links to the live versions.

```
docs/visual-guide/
├── index.html              ← start here (all four, with captions)
├── diagrams/               ← the live, interactive animated versions
│   ├── 01-project-map.html
│   ├── 02-request-lifecycle.html
│   ├── 03-ai-copilot-stream.html
│   └── 04-hotel-analogy.html
├── out/
│   ├── gif/                ← looping animated GIFs (shareable anywhere)
│   └── png/                ← static "settled" frames (for documents)
└── render.mjs              ← regenerates every GIF/PNG from the HTML
```

From Windows File Explorer the path is
`\\wsl.localhost\Ubuntu\home\deepansh\hirerank\docs\visual-guide\index.html`
(or just `\\wsl$\Ubuntu\home\deepansh\hirerank\docs\visual-guide\index.html`).

## The four diagrams

| # | Title | What it teaches |
|---|---|---|
| 01 | Where everything lives | The six zones of the project and what each folder is for |
| 02 | One click, seven hand-offs | The request lifecycle every feature shares |
| 03 | The Career Copilot streams | SSE streaming, provider selection, and the quota lesson |
| 04 | If HireRank were a hotel | The analogy that makes unfamiliar filenames obvious |

## How the animations were rendered

There is no screen recorder involved. Each diagram HTML accepts a
`?t=<milliseconds>` query parameter; a five-line inline script pauses every CSS
animation in the document and sets its `currentTime` to exactly that value:

```js
var p = new URLSearchParams(location.search);
if (p.has('t')) {
  var t = parseFloat(p.get('t'));
  document.getAnimations().forEach(function(a){ a.pause(); a.currentTime = t; });
}
```

`render.mjs` then drives headless Chrome once per frame (128 frames total),
collects the PNGs, and assembles them into looping GIFs with Pillow. This gives
frame-exact, reproducible output — frame 37 is always identical.

Regenerate everything with:

```bash
node docs/visual-guide/render.mjs            # all four
node docs/visual-guide/render.mjs --only 02  # just one
```

### Environment notes

* Chrome runs as a **Windows** process (`C:\Program Files\Google\Chrome\Application\chrome.exe`).
  A Windows binary cannot read `file://` URLs from the WSL (ext4) filesystem, so
  `render.mjs` stages the HTML into a Windows temp folder first.
* `--virtual-time-budget` does **not** drive CSS animations in this Chrome build
  (verified: it produced a blank frame where `?t=` produced the correct one).
  The `?t=` mechanism is what makes the frames deterministic.
* Requires `pillow` (`python3 -m pip install --break-system-packages pillow`).

## Verified

* All four GIFs loop and contain motion throughout (packet travels x=70→1209 in
  diagram 02; Copilot tokens appear progressively 0→1469 px in diagram 03).
* All four images load on `index.html` with correct layout (Chrome DOM probe).
* No content overflow: every diagram fits exactly 1280×800 with no clipping.