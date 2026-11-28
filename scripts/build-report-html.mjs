// Convert a Markdown report -> print-ready HTML (A4 print CSS; Ctrl+P or headless Chrome -> PDF)
// Usage: node scripts/build-report-html.mjs [input.md] [output.html] [title]
import { readFileSync, writeFileSync } from "node:fs";
import { marked } from "marked";

const input = process.argv[2] ?? "docs/PROJECT-REPORT.md";
const output = process.argv[3] ?? input.replace(/\.md$/, ".html");
const title = process.argv[4] ?? "HireRank — Project Report v1.0";

const md = readFileSync(input, "utf8");
const body = marked.parse(md, { gfm: true, breaks: false });

const css = `
:root { --ink:#1a2233; --muted:#5b6478; --accent:#2f5fe0; --line:#e3e7ef; --bg:#ffffff; }
* { box-sizing: border-box; }
body { font-family: "Segoe UI", Inter, system-ui, -apple-system, sans-serif; color: var(--ink);
       background: var(--bg); max-width: 820px; margin: 0 auto; padding: 48px 56px; line-height: 1.65; font-size: 15px; }
h1 { font-size: 30px; border-bottom: 3px solid var(--accent); padding-bottom: 8px; margin-top: 40px; page-break-after: avoid; }
h2 { font-size: 22px; color: var(--accent); margin-top: 32px; page-break-after: avoid; }
h3 { font-size: 17px; margin-top: 24px; page-break-after: avoid; }
p, li { margin: 8px 0; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 13.5px; page-break-inside: auto; }
th, td { border: 1px solid var(--line); padding: 7px 10px; text-align: left; vertical-align: top; }
th { background: #f2f5fb; }
tr { page-break-inside: avoid; }
code { background: #f4f6fa; border: 1px solid var(--line); border-radius: 4px; padding: 1px 5px; font-size: 12.5px;
       font-family: "Cascadia Code", Consolas, monospace; }
pre { background: #10182b; color: #dbe6ff; padding: 14px 16px; border-radius: 8px; overflow-x: auto;
      font-size: 12.5px; line-height: 1.5; page-break-inside: avoid; }
pre code { background: none; border: none; color: inherit; padding: 0; }
blockquote { border-left: 4px solid var(--accent); margin: 14px 0; padding: 6px 14px; color: var(--muted); background:#f7f9fd; }
.cover-page { text-align: center; padding-top: 120px; }
.cover-page h1 { border: none; font-size: 44px; margin-bottom: 6px; }
.cover-page h2 { color: var(--ink); font-size: 22px; margin-top: 0; }
.cover-page h3 { font-size: 18px; color: var(--muted); font-weight: 500; }
.cover-page table { width: 70%; margin: 48px auto 0; }
.page-break { page-break-before: always; }
a { color: var(--accent); }
hr { border: none; border-top: 1px solid var(--line); margin: 32px 0; }
@media print {
  body { max-width: none; padding: 0; font-size: 12.5px; }
  @page { size: A4; margin: 18mm 16mm; }
  h1 { page-break-before: always; } h1:first-of-type { page-break-before: avoid; }
  .cover-page { padding-top: 60mm; }
  a { color: var(--ink); text-decoration: none; }
}
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>`;

writeFileSync(output, html);
console.log("Wrote", output, ",", html.length, "bytes");
