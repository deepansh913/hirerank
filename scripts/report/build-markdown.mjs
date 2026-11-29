// Generates Project_Report_Source.md — the full report as Markdown (the
// editable source of truth behind the PDF/DOCX editions).
import { writeFileSync } from "node:fs";
import { frontMatter, chapter1, chapter2 } from "./content-front.mjs";
import { chapter3, chapter4, chapter5 } from "./content-mid.mjs";
import { chapter6, chapter7, chapter8, references, appendices } from "./content-back.mjs";
import { TOC, FIGURES, TABLES, ABBR, REFS } from "./report-data.mjs";

const PAGES = [...frontMatter, ...chapter1, ...chapter2, ...chapter3, ...chapter4, ...chapter5, ...chapter6, ...chapter7, ...chapter8, ...references, ...appendices];
const out = [];

out.push("# AI-Powered Resume Ranking and Career Guidance System (HireRank)");
out.push("");
out.push("*Professional project report — 40 pages. Generated from `scripts/report/`; the PDF and DOCX editions are built from the same source.*");
out.push("");
out.push("---");
out.push("");

for (const page of PAGES) {
  for (const b of page.blocks) {
    switch (b.type) {
      case "cover":
        out.push("## Cover Page", "");
        out.push("**AI-Powered Resume Ranking and Career Guidance System (HireRank)**", "");
        out.push("Submitted by: [STUDENT NAME] · Roll Number: [ROLL NUMBER] · Registration Number: [REGISTRATION NUMBER]", "");
        out.push("Department: [DEPARTMENT] · [INSTITUTION NAME] · [UNIVERSITY NAME]", "");
        out.push("Project Supervisor: [SUPERVISOR NAME] · Academic Session: [SESSION] · Date: [DD/MM/YYYY]", "");
        out.push("*Bracketed items are placeholders; no identity has been invented.*", "");
        break;
      case "h1": case "chapter": out.push(`# ${b.text}`, ""); break;
      case "h2": out.push(`## ${b.text}`, ""); break;
      case "p": out.push(b.text, ""); break;
      case "p-bold": out.push(`**${b.text}**`, ""); break;
      case "p-center": out.push(`<center>${b.text}</center>`, ""); break;
      case "p-right": out.push(`<div align="right">${b.text}</div>`, ""); break;
      case "p-small": out.push(`*${b.text}*`, ""); break;
      case "spacer": out.push("", ""); break;
      case "ul": b.items.forEach((i) => out.push(`- ${i}`)); out.push(""); break;
      case "ol": b.items.forEach((i, n) => out.push(`${n + 1}. ${i}`)); out.push(""); break;
      case "table":
        out.push(`**${b.caption}**`, "");
        out.push(`| ${b.headers.join(" | ")} |`);
        out.push(`| ${b.headers.map(() => "---").join(" | ")} |`);
        b.rows.forEach((r) => out.push(`| ${r.join(" | ")} |`));
        out.push("");
        break;
      case "figure":
        out.push(`![${b.caption}](Project_Report_Assets/${b.file})`, "");
        out.push(`*${b.caption}*`, "");
        break;
      case "code": out.push("```", b.text, "```", ""); break;
      case "note": out.push(`> ${b.text}`, ""); break;
      case "signature":
        out.push(b.left.split("\n").map((l) => l).join("  ·  "), "");
        out.push(b.right.split("\n").map((l) => l).join("  ·  "), "");
        break;
      case "toc":
        out.push("## Table of Contents", "");
        TOC.forEach(([label, page, sub]) => {
          out.push(`- **${label}** — page ${page}`);
          if (sub) out.push(`  - ${sub}`);
        });
        out.push("");
        break;
      case "figure-list":
        out.push("### List of Figures", "");
        FIGURES.forEach((f) => out.push(`- ${f}`));
        out.push("");
        break;
      case "table-list":
        out.push("### List of Tables", "");
        TABLES.forEach((t) => out.push(`- ${t}`));
        out.push("");
        break;
      case "abbr-list":
        out.push("### List of Abbreviations", "");
        ABBR.forEach(([k, v]) => out.push(`- **${k}** — ${v}`));
        out.push("");
        break;
      case "refs":
        out.push("## References", "");
        REFS.forEach((r) => out.push(r, ""));
        break;
      default: break;
    }
  }
  out.push("---", "");
}

writeFileSync("project_report/Project_Report_Source.md", out.join("\n"));
console.log("markdown source written:", out.length, "lines");