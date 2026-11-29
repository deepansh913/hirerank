// Builds Project_Report.docx — editable Word document, A4, Times New Roman
// 12 pt, 1.5 spacing, justified, header/footer with page numbers, one section
// per report page (explicit page breaks mirror the PDF's 40-page structure).
import { writeFileSync } from "node:fs";
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, PageBreak,
  Table, TableRow, TableCell, WidthType, ImageRun, Header, Footer, PageNumber,
  BorderStyle, ShadingType,
} from "docx";
import { frontMatter, chapter1, chapter2 } from "./content-front.mjs";
import { chapter3, chapter4, chapter5 } from "./content-mid.mjs";
import { chapter6, chapter7, chapter8, references, appendices } from "./content-back.mjs";
import { TOC, FIGURES, TABLES, ABBR, REFS } from "./report-data.mjs";

const PAGES = [...frontMatter, ...chapter1, ...chapter2, ...chapter3, ...chapter4, ...chapter5, ...chapter6, ...chapter7, ...chapter8, ...references, ...appendices];
const ASSETS = "project_report/Project_Report_Assets";
const OUT = "project_report/Project_Report.docx";
const TITLE = "AI-Powered Resume Ranking and Career Guidance System (HireRank)";

const FONT = "Times New Roman";
const children = [];

function p(text, opts = {}) {
  const { bold = false, italic = false, size = 24, align = "both", color, indent } = opts; // size in half-points
  children.push(new Paragraph({
    alignment: align === "center" ? AlignmentType.CENTER : align === "right" ? AlignmentType.RIGHT : align === "left" ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
    spacing: { line: 360 }, // 1.5
    indent: indent ? { left: indent } : undefined,
    children: [new TextRun({ text, bold, italics: italic, font: FONT, size, color })],
  }));
}

function heading(text, level) {
  children.push(new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
    alignment: level === 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
    spacing: { before: level === 1 ? 240 : 200, after: level === 1 ? 200 : 120, line: 360 },
    children: [new TextRun({ text, bold: true, font: FONT, size: level === 1 ? 32 : 28 })],
  }));
}

function listItems(items, ordered) {
  items.forEach((item, i) => {
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { line: 360 },
      indent: { left: 720, hanging: 360 },
      children: [
        new TextRun({ text: ordered ? `${i + 1}.` : "•", font: FONT, size: 24 }),
        new TextRun({ text: `\t${item}`, font: FONT, size: 24 }),
      ],
    }));
  });
}

function tableBlock({ headers, rows, caption, fontSize = 19 }) {
  if (caption) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { line: 300, after: 80 },
      children: [new TextRun({ text: caption, bold: true, font: FONT, size: 21 })],
    }));
  }
  const border = { style: BorderStyle.SINGLE, size: 4, color: "999999" };
  const mkRow = (cells, isHeader) =>
    new TableRow({
      children: cells.map(
        (c) =>
          new TableCell({
            width: { size: 100 / cells.length, type: WidthType.PERCENTAGE },
            shading: isHeader ? { type: ShadingType.CLEAR, fill: "E8E4DC" } : undefined,
            margins: { top: 40, bottom: 40, left: 80, right: 80 },
            children: [new Paragraph({
              spacing: { line: 240 },
              children: [new TextRun({ text: String(c), bold: isHeader, font: FONT, size: fontSize })],
            })],
          }),
      ),
    });
  children.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
    rows: [mkRow(headers, true), ...rows.map((r) => mkRow(r, false))],
  }));
  children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
}

function figureBlock({ file, caption, width = 480 }) {
  const imgW = Math.min(width, 451);
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 },
    children: [new ImageRun({ data: readFileSyncSafe(`${ASSETS}/${file}`), transformation: { width: imgW, height: imgW * 0.62 } })],
  }));
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 200 },
    children: [new TextRun({ text: caption, italics: true, font: FONT, size: 20 })],
  }));
}

import { readFileSync as readFileSyncSafe } from "node:fs";

function coverBlock() {
  p("[INSTITUTION NAME]", { align: "center", bold: true, size: 26 });
  p("[DEPARTMENT]", { align: "center", bold: true, size: 26 });
  children.push(new Paragraph({ spacing: { after: 600 }, children: [] }));
  p("AI-Powered Resume Ranking and Career Guidance System", { align: "center", bold: true, size: 52 });
  p("(HireRank)", { align: "center", italic: true, size: 32, color: "B77B54" });
  children.push(new Paragraph({ spacing: { after: 400 }, children: [] }));
  p("A project report submitted in partial fulfilment of the requirements for the degree of", { align: "center", size: 24 });
  p("[DEGREE NAME]", { align: "center", size: 24 });
  children.push(new Paragraph({ spacing: { after: 400 }, children: [] }));
  const fields = [
    ["Submitted by:", "[STUDENT NAME]"],
    ["Roll Number:", "[ROLL NUMBER]"],
    ["Registration Number:", "[REGISTRATION NUMBER]"],
    ["Project Supervisor:", "[SUPERVISOR NAME]"],
    ["Academic Session:", "[SESSION, e.g. 2025–2026]"],
    ["University:", "[UNIVERSITY NAME]"],
  ];
  fields.forEach(([k, v]) => {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { line: 340 },
      children: [
        new TextRun({ text: `${k} `, bold: true, font: FONT, size: 24 }),
        new TextRun({ text: v, font: FONT, size: 24 }),
      ],
    }));
  });
  children.push(new Paragraph({ spacing: { after: 400 }, children: [] }));
  p("Submission Date: [DD/MM/YYYY]", { align: "center", size: 24 });
  children.push(new Paragraph({ spacing: { after: 300 }, children: [] }));
  p("Note: bracketed items are placeholders. No institution, student, or supervisor identity has been invented.", { align: "center", italic: true, size: 18, color: "666666" });
}

function signatureBlock({ left, right }) {
  const row = (text) => text.split("\n").map((l) => new Paragraph({ spacing: { line: 300 }, children: [new TextRun({ text: l, font: FONT, size: 24 })] }));
  children.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
    rows: [new TableRow({ children: [new TableCell({ children: row(left) }), new TableCell({ children: row(right) })] })],
  }));
}

function renderBlock(b) {
  switch (b.type) {
    case "cover": coverBlock(); break;
    case "h1": case "chapter": heading(b.text, 1); break;
    case "h2": heading(b.text, 2); break;
    case "p": p(b.text); break;
    case "p-bold": p(b.text, { bold: true }); break;
    case "p-center": p(b.text, { align: "center" }); break;
    case "p-right": p(b.text, { align: "right" }); break;
    case "p-small": p(b.text, { italic: true, size: 20, color: "555555" }); break;
    case "spacer": children.push(new Paragraph({ spacing: { after: 240 }, children: [] })); break;
    case "ul": listItems(b.items, false); break;
    case "ol": listItems(b.items, true); break;
    case "table": tableBlock(b); break;
    case "figure": figureBlock(b); break;
    case "code": p(b.text, { size: 20 }); break;
    case "note": p(b.text, { italic: true, size: 21, color: "444444" }); break;
    case "signature": signatureBlock(b); break;
    case "toc":
      TOC.forEach(([label, page, sub]) => {
        if (sub) {
          p(label, { bold: true, size: 21, align: "left" });
          p(sub, { size: 17, color: "333333", align: "left" });
        } else {
          children.push(new Paragraph({
            spacing: { line: 300 },
            tabStops: [{ type: "right", position: 8500 }],
            children: [
              new TextRun({ text: label, font: FONT, size: 20 }),
              new TextRun({ text: `\t${page}`, font: FONT, size: 20 }),
            ],
          }));
        }
      });
      break;
    case "figure-list":
      FIGURES.forEach((f) => p(f, { size: 20, align: "left" }));
      break;
    case "table-list":
      TABLES.forEach((t) => p(t, { size: 20, align: "left" }));
      break;
    case "abbr-list":
      ABBR.forEach(([k, v]) => p(`${k} — ${v}`, { size: 20, align: "left" }));
      break;
    case "refs":
      REFS.forEach((r) => p(r, { size: 19, align: "left" }));
      break;
    default: break;
  }
}

PAGES.forEach((page, idx) => {
  if (idx > 0) children.push(new Paragraph({ children: [new PageBreak()] }));
  page.blocks.forEach(renderBlock);
});

const doc = new Document({
  creator: "HireRank project report",
  title: TITLE,
  styles: { default: { document: { run: { font: FONT, size: 24 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: TITLE, italics: true, font: FONT, size: 18, color: "444444" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", font: FONT, size: 20 }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  writeFileSync(OUT, buf);
  console.log("docx written:", OUT, buf.length, "bytes");
});