// Builds Project_Report.pdf — A4, Times New Roman 12 pt, 1.5 spacing,
// justified, headers/footers, exactly 40 pages (one PDF page per content
// page object; overflow is detected and reported).
import { createWriteStream } from "node:fs";
import PDFDocument from "pdfkit";
import { frontMatter, chapter1, chapter2 } from "./content-front.mjs";
import { chapter3, chapter4, chapter5 } from "./content-mid.mjs";
import { chapter6, chapter7, chapter8, references, appendices } from "./content-back.mjs";
import { TOC, FIGURES, TABLES, ABBR, REFS } from "./report-data.mjs";

const PAGES = [...frontMatter, ...chapter1, ...chapter2, ...chapter3, ...chapter4, ...chapter5, ...chapter6, ...chapter7, ...chapter8, ...references, ...appendices];
const ASSETS = "project_report/Project_Report_Assets";
const OUT = "project_report/Project_Report.pdf";

const W = 595.28, H = 841.89;         // A4
const M = 72;                          // 1 inch margins
const BODY_W = W - 2 * M;
const BOTTOM = H - M - 28;              // leave room for footer
const LINE = 18;                        // 1.5 spacing at 12 pt

const TITLE = "AI-Powered Resume Ranking and Career Guidance System (HireRank)";

const doc = new PDFDocument({
  size: [W, H],
  margins: { top: M, bottom: M, left: M, right: M },
  bufferPages: true,
});

doc.pipe(createWriteStream(OUT));
doc.font("Times-Roman");

const overflow = [];

function headerFooter(pageNo) {
  if (pageNo === 1) return; // cover has none
  doc.save();
  doc.font("Times-Italic").fontSize(9).fillColor("#444444");
  doc.text(TITLE, M, 40, { width: BODY_W, align: "center", lineBreak: false });
  doc.moveTo(M, 54, W - M, 54).lineWidth(0.5).strokeColor("#999999").stroke();
  doc.font("Times-Roman").fontSize(10).fillColor("#333333");
  doc.text(`Page ${pageNo}`, M, FOOTER_Y, { width: BODY_W, align: "center", lineBreak: false });
  doc.restore();
}

// pdfkit 0.21: the 3-arg text(text, x, options) form throws NaN — always use
// the 4-arg form with an explicit y, and advance doc.y ourselves.
// FLOW_LIMIT is pdfkit's real bottom (page height - bottom margin); text that
// would cross it is silently split onto a new page, so we check BEFORE drawing.
// Content must stay above BOTTOM; the footer is drawn inside the flow band.
const FLOW_LIMIT = BOTTOM; // 741.89
const FOOTER_Y = 752; // inside pdfkit's maxY (769.89) so it never auto-pages
function guard(y, h, what) {
  if (y + h > FLOW_LIMIT) {
    overflow.push(`${what}: starts at y=${Math.round(y)} needs ${Math.round(h)}pt (limit ${FLOW_LIMIT})`);
  }
}

function flowText(text, x, opts = {}) {
  const y = doc.y;
  const h = doc.heightOfString(text, { width: opts.width ?? BODY_W, ellipsis: opts.ellipsis });
  guard(y, h, `text "${String(text).slice(0, 40)}…"`);
  doc.text(text, x, y, opts);
  doc.y = y + h + (opts.lineGap ? h : 0);
  return h;
}

function para(text, { size = 12, font = "Times-Roman", align = "justify", indent = 0, gap = 8, color = "#111111", width = BODY_W } = {}) {
  doc.font(font).fontSize(size).fillColor(color);
  flowText(text, M + indent, { width: width - indent, align });
  doc.y += gap;
}

function heading(text, level) {
  const size = level === 1 ? 16 : level === 2 ? 13.5 : 12;
  doc.font("Times-Bold").fontSize(size).fillColor("#111111");
  flowText(text, M, { width: BODY_W, align: level === 1 ? "center" : "left" });
  doc.y += level === 1 ? 14 : 10;
}

function list(items, ordered) {
  items.forEach((item, i) => {
    const marker = ordered ? `${i + 1}.` : "•";
    const startY = doc.y;
    doc.font("Times-Roman").fontSize(12).fillColor("#111111");
    doc.text(marker, M + 18, startY, { width: 22, lineBreak: false });
    const h = flowText(item, M + 44, { width: BODY_W - 44, align: "justify" });
    doc.y = Math.max(doc.y, startY + h + 4);
    doc.y += 4;
  });
  doc.y += 6;
}

function table({ headers, rows, caption, fontSize = 9.5, pad = 6, colWidths }) {
  if (caption) {
    doc.font("Times-Bold").fontSize(10.5).fillColor("#333333");
    flowText(caption, M, { width: BODY_W, align: "center" });
    doc.y += 6;
  }
  const widths = colWidths ?? headers.map(() => 1 / headers.length);
  const colX = [M];
  for (let i = 0; i < widths.length; i++) colX.push(colX[i] + widths[i] * BODY_W);
  const colW = (i) => widths[i] * BODY_W;
  const rowH = fontSize + 7;
  doc.font("Times-Bold").fontSize(fontSize).fillColor("#111111");
  let y = doc.y;
  doc.rect(M, y, BODY_W, rowH).fillAndStroke("#e8e4dc", "#888888");
  headers.forEach((h, i) => {
    doc.fillColor("#111111").text(h, colX[i] + 4, y + 3.5, { width: colW(i) - 8, ellipsis: true });
  });
  y += rowH;
  doc.font("Times-Roman").fontSize(fontSize);
  rows.forEach((row, ri) => {
    const needed = Math.max(
      rowH,
      ...row.map((c, i) => doc.heightOfString(String(c), { width: colW(i) - 8 }) + pad),
    );
    if (ri % 2 === 1) doc.rect(M, y, BODY_W, needed).fillAndStroke("#f6f3ee", "#bbbbbb");
    else doc.rect(M, y, BODY_W, needed).fillAndStroke("#ffffff", "#bbbbbb");
    row.forEach((c, i) => {
      doc.fillColor("#111111").text(String(c), colX[i] + 4, y + pad / 2, { width: colW(i) - 8 });
    });
    y += needed;
  });
  doc.y = y;
  doc.y += 10;
}

function figure({ file, caption, width = 480 }) {
  const imgW = Math.min(width, BODY_W);
  doc.image(`${ASSETS}/${file}`, M + (BODY_W - imgW) / 2, doc.y, { width: imgW });
  doc.y += imgW * 0.62 + 4;
  doc.font("Times-Italic").fontSize(10).fillColor("#333333");
  flowText(caption, M, { width: BODY_W, align: "center" });
  doc.y += 12;
}

function coverPage() {
  doc.y = 130;
  doc.font("Times-Bold").fontSize(13).fillColor("#333333");
  doc.text("[INSTITUTION NAME]", M, doc.y, { width: BODY_W, align: "center" });
  doc.text("[DEPARTMENT]", M, doc.y + 18, { width: BODY_W, align: "center" });
  doc.moveDown(3);
  doc.font("Times-Bold").fontSize(26).fillColor("#111111");
  doc.text("AI-Powered Resume Ranking and Career Guidance System", M, doc.y + 20, { width: BODY_W, align: "center" });
  doc.moveDown(1.2);
  doc.font("Times-Italic").fontSize(16).fillColor("#b77b54");
  doc.text("(HireRank)", M, doc.y, { width: BODY_W, align: "center" });
  doc.moveDown(1.4);
  doc.font("Times-Roman").fontSize(12).fillColor("#333333");
  doc.text("A project report submitted in partial fulfilment of the requirements for the degree of", M, doc.y + 10, { width: BODY_W, align: "center" });
  doc.text("[DEGREE NAME]", M, doc.y + 16, { width: BODY_W, align: "center" });
  doc.moveDown(2.2);
  const fields = [
    ["Submitted by:", "[STUDENT NAME]"],
    ["Roll Number:", "[ROLL NUMBER]"],
    ["Registration Number:", "[REGISTRATION NUMBER]"],
    ["Project Supervisor:", "[SUPERVISOR NAME]"],
    ["Academic Session:", "[SESSION, e.g. 2025–2026]"],
    ["University:", "[UNIVERSITY NAME]"],
  ];
  const startY = doc.y;
  fields.forEach(([k, v], i) => {
    doc.font("Times-Bold").fontSize(12).fillColor("#111111").text(k, M + 90, startY + i * 22, { width: 170, lineBreak: false });
    doc.font("Times-Roman").fontSize(12).fillColor("#111111").text(v, M + 265, startY + i * 22, { width: 220, lineBreak: false });
  });
  doc.y = startY + fields.length * 22 + 40;
  doc.font("Times-Roman").fontSize(12).fillColor("#333333");
  doc.text("Submission Date: [DD/MM/YYYY]", M, doc.y, { width: BODY_W, align: "center" });
  doc.moveDown(6);
  doc.font("Times-Italic").fontSize(9).fillColor("#666666");
  doc.text("Note: bracketed items are placeholders. No institution, student, or supervisor identity has been invented.", M, doc.y, { width: BODY_W, align: "center" });
}

function signature({ left, right }) {
  const y = doc.y + 10;
  doc.font("Times-Roman").fontSize(12).fillColor("#111111");
  left.split("\n").forEach((l, i) => doc.text(l, M, y + i * 16, { width: BODY_W / 2 - 10 }));
  right.split("\n").forEach((l, i) => doc.text(l, M + BODY_W / 2 + 10, y + i * 16, { width: BODY_W / 2 - 10 }));
  doc.y = y + Math.max(left.split("\n").length, right.split("\n").length) * 16 + 18;
}

function renderBlock(b) {
  switch (b.type) {
    case "cover": coverPage(); break;
    case "h1": heading(b.text, 1); break;
    case "chapter": heading(b.text, 1); break;
    case "h2": heading(b.text, 2); break;
    case "p": para(b.text); break;
    case "p-bold": para(b.text, { font: "Times-Bold" }); break;
    case "p-center": para(b.text, { align: "center" }); break;
    case "p-right": para(b.text, { align: "right" }); break;
    case "p-small": para(b.text, { size: 10, font: "Times-Italic", color: "#555555" }); break;
    case "spacer": doc.moveDown(1); break;
    case "ul": list(b.items, false); break;
    case "ol": list(b.items, true); break;
    case "table": table(b); break;
    case "figure": figure(b); break;
    case "code":
      doc.font("Courier").fontSize(10).fillColor("#111111");
      flowText(b.text, M + 10, { width: BODY_W - 20 });
      doc.y += 8;
      break;
    case "note": para(b.text, { size: 10.5, font: "Times-Italic", color: "#444444" }); break;
    case "signature": signature(b); break;
    case "toc":
      TOC.forEach(([label, page, sub]) => {
        const y = doc.y;
        if (sub) {
          // compact: chapter line bold, its sections on one wrapped line
          doc.font("Times-Bold").fontSize(10).fillColor("#111111");
          doc.text(label, M, y, { width: BODY_W - 46, lineBreak: false });
          doc.text(page, W - M - 40, y, { width: 40, align: "right", lineBreak: false });
          doc.y = y + 13;
          doc.font("Times-Roman").fontSize(8.5).fillColor("#333333");
          const h = flowText(sub, M + 14, { width: BODY_W - 14, align: "left" });
          doc.y += 4;
          void h;
        } else {
          doc.font("Times-Roman").fontSize(9.5).fillColor("#111111");
          doc.text(label, M + 14, y, { width: BODY_W - 60, lineBreak: false });
          doc.text(page, W - M - 40, y, { width: 40, align: "right", lineBreak: false });
          doc.y = y + 11.5;
        }
      });
      break;
    case "figure-list":
      FIGURES.forEach((f) => {
        const y = doc.y;
        doc.font("Times-Roman").fontSize(10.5).fillColor("#111111").text(f, M + 10, y, { width: BODY_W - 10, lineBreak: false });
        doc.y = y + 14;
      });
      break;
    case "table-list":
      TABLES.forEach((t) => {
        const y = doc.y;
        doc.font("Times-Roman").fontSize(10.5).fillColor("#111111").text(t, M + 10, y, { width: BODY_W - 10, lineBreak: false });
        doc.y = y + 14;
      });
      break;
    case "abbr-list":
      ABBR.forEach((a) => {
        const y = doc.y;
        const text = typeof a === "string" ? a : `${a[0]} — ${a[1]}`;
        doc.font("Times-Roman").fontSize(10.5).fillColor("#111111").text(text, M + 10, y, { width: BODY_W - 10, lineBreak: false });
        doc.y = y + 14;
      });
      break;
    case "refs":
      REFS.forEach((r) => {
        doc.font("Times-Roman").fontSize(10).fillColor("#111111");
        flowText(r, M, { width: BODY_W, align: "left" });
        doc.y += 3;
      });
      break;
    default: break;
  }
}

PAGES.forEach((page, idx) => {
  if (idx > 0) doc.addPage();
  headerFooter(page.page);
  doc.y = M + 10;
  const pageStart = overflow.length;
  page.blocks.forEach(renderBlock);
  if (overflow.length > pageStart) {
    // annotate which page the overflow came from
    for (let i = pageStart; i < overflow.length; i++) overflow[i] = `page ${page.page}: ${overflow[i]}`;
  }
  if (doc.y > FLOW_LIMIT) overflow.push(`page ${page.page}: content reached y=${Math.round(doc.y)} (limit ${FLOW_LIMIT})`);
});

doc.end();

doc.on("end", () => {
  console.log(overflow.length ? "OVERFLOW:\n" + overflow.join("\n") : "no overflow detected");
});

// Count pages in the produced PDF by counting /Type /Page objects.
import { readFileSync } from "node:fs";
setTimeout(() => {
  try {
    const buf = readFileSync(OUT);
    const matches = buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    console.log("PDF page count:", matches.length);
  } catch (e) {
    console.log("page count check failed:", e.message);
  }
}, 3000);