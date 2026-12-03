#!/usr/bin/env node
/**
 * Renders the animated teaching diagrams to PNG frames and assembles them
 * into looping animated GIFs.
 *
 * How it works
 * ------------
 * Each diagram HTML accepts `?t=<milliseconds>`. A tiny inline script pauses
 * every CSS animation in the document and sets its `currentTime` to exactly
 * that value. That gives us *deterministic* frame control — we can render
 * frame 37 of an animation without a screen recorder.
 *
 * Chrome must run as a Windows process (WSL cannot serve file:// URLs from the
 * Linux filesystem to a Windows binary), so the HTML is staged into a Windows
 * temp folder first.
 *
 * Usage:  node docs/visual-guide/render.mjs [--only 02]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = process.cwd();
const GUIDE = path.join(ROOT, "docs", "visual-guide");
const OUT = path.join(GUIDE, "out");

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const CHROME_POSIX = "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe";
const WIN_STAGE = "C:\\Users\\dasat\\AppData\\Local\\Temp\\hirerank-viz";
const WIN_STAGE_POSIX = "/mnt/c/Users/dasat/AppData/Local/Temp/hirerank-viz";

const W = 1280, H = 800;

/** name, duration(ms), frame step(ms), gif fps */
const DIAGRAMS = [
  { file: "01-project-map.html",        dur: 2200, step: 80,  fps: 12 },
  { file: "02-request-lifecycle.html",  dur: 6000, step: 200, fps: 10 },
  { file: "03-ai-copilot-stream.html",  dur: 8000, step: 250, fps: 10 },
  { file: "04-hotel-analogy.html",      dur: 2200, step: 80,  fps: 12 },
];

const only = process.argv.includes("--only")
  ? process.argv[process.argv.indexOf("--only") + 1]
  : null;

fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
fs.mkdirSync(path.join(OUT, "png"), { recursive: true });
fs.mkdirSync(path.join(OUT, "gif"), { recursive: true });
fs.mkdirSync(WIN_STAGE_POSIX, { recursive: true });

function shot(htmlName, tMs, outName) {
  const url = `file:///C:/Users/dasat/AppData/Local/Temp/hirerank-viz/${htmlName}?t=${tMs}`;
  execFileSync(
    CHROME_POSIX,
    [
      "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
      "--force-device-scale-factor=1", "--disable-lcd-text",
      `--window-size=${W},${H}`,
      `--screenshot=C:\\Users\\dasat\\AppData\\Local\\Temp\\hirerank-viz\\${outName}`,
      url,
    ],
    { stdio: ["ignore", "ignore", "ignore"], timeout: 90_000 }
  );
}

for (const d of DIAGRAMS) {
  const slug = d.file.replace(".html", "");
  if (only && !slug.includes(only)) continue;

  const src = path.join(GUIDE, "diagrams", d.file);
  fs.copyFileSync(src, path.join(WIN_STAGE_POSIX, d.file));

  const frames = [];
  const frameDir = path.join(OUT, "frames", slug);
  fs.rmSync(frameDir, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });

  const count = Math.round(d.dur / d.step);
  process.stdout.write(`\n▶ ${slug}  (${count} frames)\n`);

  for (let i = 0; i <= count; i++) {
    const t = i * d.step;
    const name = `f${String(i).padStart(4, "0")}.png`;
    shot(d.file, t, name);
    const produced = path.join(WIN_STAGE_POSIX, name);
    if (!fs.existsSync(produced)) {
      throw new Error(`Chrome did not produce frame ${name} for ${slug} at t=${t}`);
    }
    const dest = path.join(frameDir, name);
    fs.copyFileSync(produced, dest);
    fs.rmSync(produced, { force: true });
    frames.push(dest);
    if (i % 5 === 0) process.stdout.write(`  t=${t}ms\n`);
  }

  // Static "settled" snapshot = the last frame
  const finalPng = path.join(OUT, "png", `${slug}.png`);
  fs.copyFileSync(frames[frames.length - 1], finalPng);

  // Assemble the GIF
  const gifPath = path.join(OUT, "gif", `${slug}.gif`);
  const listFile = path.join(frameDir, "frames.txt");
  fs.writeFileSync(listFile, frames.map((f) => `file '${f}'`).join("\n"));

  const py = [
    "from PIL import Image",
    "import sys",
    "srcs, dst = sys.argv[1:-1], sys.argv[-1]",
    "frames = [Image.open(p).convert('RGB') for p in srcs]",
    "pal = frames[0].quantize(colors=128, method=Image.MEDIANCUT)",
    "rest = [f.quantize(palette=pal, dither=Image.FLOYDSTEINBERG) for f in frames[1:]]",
    `pal.save(dst, save_all=True, append_images=rest,`,
    `         duration=${Math.round(1000 / d.fps)}, loop=0, optimize=True)`,
  ].join("\n");

  execFileSync("python3", ["-c", py, ...frames, gifPath], { stdio: "inherit" });

  const kb = (fs.statSync(gifPath).size / 1024).toFixed(0);
  process.stdout.write(`  ✔ ${path.relative(ROOT, gifPath)}  (${kb} KB)\n`);
}

process.stdout.write("\nDone.\n");