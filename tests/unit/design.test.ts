// Design-system tests for the premium "Graphite & Copper" theme and the
// landing page. These assert the actual implementation (tokens, fonts,
// animation system, section structure, no fabricated stats) by reading the
// real source files — not by rendering.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../..");
const read = (rel: string) => readFileSync(resolve(root, rel), "utf8");

const globalsCss = read("src/app/globals.css");
const tailwindConfig = read("tailwind.config.ts");
const layout = read("src/app/layout.tsx");
const landing = read("src/app/page.tsx");
const liveDemo = read("src/components/landing/live-demo.tsx");
const reveal = read("src/components/landing/reveal.tsx");
const appShell = read("src/components/layout/app-shell.tsx");
const jobPage = read("src/app/candidate/jobs/[jobId]/page.tsx");
const roadmapBoard = read("src/components/candidate/roadmap-board.tsx");
const assistantChat = read("src/components/assistant/assistant-chat.tsx");
const research = read("docs/PRODUCT_RESEARCH.md");

describe("palette C — Graphite & Copper", () => {
  it("defines the five palette tokens as raw hex values", () => {
    expect(globalsCss).toContain("--graphite: #202329");
    expect(globalsCss).toContain("--paper: #f4f2ed");
    expect(globalsCss).toContain("--copper: #b77b54");
    expect(globalsCss).toContain("--sage: #858c70");
    expect(globalsCss).toContain("--slate: #737b86");
  });

  it("maps the HSL design tokens to the palette (background, foreground, primary, ring)", () => {
    expect(globalsCss).toContain("--background: 220 12% 14%");
    expect(globalsCss).toContain("--foreground: 43 24% 94%");
    expect(globalsCss).toContain("--primary: 24 41% 52%");
    expect(globalsCss).toContain("--ring: 24 41% 52%");
  });

  it("ships dark-first: :root and .dark use the same dark values", () => {
    const darkBlock = globalsCss.slice(globalsCss.indexOf(".dark {"));
    expect(darkBlock).toContain("--background: 220 12% 14%");
    expect(darkBlock).toContain("--primary: 24 41% 52%");
  });

  it("exposes the palette to Tailwind utilities", () => {
    expect(tailwindConfig).toContain('graphite: "var(--graphite)"');
    expect(tailwindConfig).toContain('copper: "var(--copper)"');
    expect(tailwindConfig).toContain('sage: "var(--sage)"');
    expect(tailwindConfig).toContain('slate: "var(--slate)"');
  });
});

describe("typography", () => {
  it("uses Inter as the single UI font", () => {
    expect(tailwindConfig).toContain('sans: ["var(--font-inter)"');
  });

  it("adds Instrument Serif as the display face and loads it in the layout", () => {
    expect(tailwindConfig).toContain('display: ["var(--font-instrument-serif)"');
    expect(layout).toContain("Instrument_Serif");
    expect(layout).toContain("--font-instrument-serif");
    expect(layout).toContain("${instrumentSerif.variable}");
  });
});

describe("animation system", () => {
  it("defines the reveal classes and keyframes", () => {
    expect(globalsCss).toContain(".reveal");
    expect(globalsCss).toContain(".reveal.is-visible");
    expect(globalsCss).toContain("@keyframes fade-up");
    expect(tailwindConfig).toContain('"fade-up"');
  });

  it("respects prefers-reduced-motion", () => {
    expect(globalsCss).toContain("@media (prefers-reduced-motion: reduce)");
    const block = globalsCss.slice(globalsCss.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(block).toContain("animation-duration: 0.01ms");
    expect(block).toContain("transition-duration: 0.01ms");
    expect(block).toContain("scroll-behavior: auto");
  });

  it("reveals via IntersectionObserver with a no-JS fallback", () => {
    expect(reveal).toContain("IntersectionObserver");
    expect(reveal).toContain("is-visible");
  });
});

describe("landing page structure", () => {
  it("has 13 sections with the expected ids", () => {
    const ids = [
      "hero", "demo", "how-it-works", "features", "roadmaps", "copilot",
      "candidates", "recruiters", "methodology", "security", "platform", "faq", "cta",
    ];
    for (const id of ids) {
      expect(landing).toContain(`id="${id}"`);
    }
    const sectionCount = (landing.match(/<section/g) ?? []).length;
    expect(sectionCount).toBeGreaterThanOrEqual(13);
  });

  it("uses the REAL ranking engine in the interactive demo", () => {
    expect(landing).toContain("LiveDemo");
    expect(liveDemo).toContain("rankResume");
    expect(liveDemo).toContain("@/services/ranking/engine");
  });

  it("contains no fabricated logos, testimonials or statistics", () => {
    expect(landing).not.toMatch(/Trusted by \d/i);
    expect(landing).not.toMatch(/\d{1,3}(,\d{3})+(\+)? (users|candidates|companies|recruiters)/i);
    expect(landing).not.toMatch(/99\.9% uptime/i);
    expect(landing).not.toMatch(/loved by/i);
    expect(landing).not.toContain("logoipsum");
  });

  it("shows the real scoring weights in the methodology section", () => {
    expect(landing).toContain("DEFAULT_WEIGHTS");
    expect(landing).toContain("rule-based-v1");
  });
});

describe("feature surfaces", () => {
  it("adds Roadmaps and Career Copilot to the candidate navigation", () => {
    expect(appShell).toContain('"/candidate/roadmaps"');
    expect(appShell).toContain('"/candidate/assistant"');
  });

  it("shows readiness + Prepare-for-this-job on the job page without gating Apply", () => {
    expect(jobPage).toContain("Your readiness for this role");
    expect(jobPage).toContain("PrepareForJobButton");
    expect(jobPage).toContain("never gated on this");
    expect(jobPage).toContain("ApplyDialog"); // applying stays available
  });

  it("colors roadmap nodes by status and supports selection", () => {
    expect(roadmapBoard).toContain("border-copper");
    expect(roadmapBoard).toContain("border-sage");
    expect(roadmapBoard).toContain("border-slate");
    expect(roadmapBoard).toContain("setSelectedKey");
  });

  it("gives the copilot streaming stop/regenerate/copy controls", () => {
    expect(assistantChat).toContain("Stop");
    expect(assistantChat).toContain("Regenerate");
    expect(assistantChat).toContain("Copy");
    expect(assistantChat).toContain("AbortController");
    expect(assistantChat).toContain("/api/assistant/chat");
  });

  it("renders the copilot badge from the provider-aware status (not Ollama-only)", () => {
    // Regression guard: the page must use checkAssistantStatus so a Gemini-only
    // deployment doesn't show "AI offline — not configured".
    const assistantPage = read("src/app/candidate/assistant/page.tsx");
    expect(assistantPage).toContain("checkAssistantStatus");
    expect(assistantPage).not.toContain("checkOllamaStatus");
    // Quota safety: page loads must not run the 1-token model probe.
    expect(assistantPage).toContain("probeModel: false");
  });

  it("documents the research, palette decision and verified URLs", () => {
    expect(research).toContain("Chosen: C — Graphite & Copper");
    expect(research).toContain("https://roadmap.sh/backend");
    expect(research).toContain("redis.io");
    expect(research).toContain("excluded");
  });
});