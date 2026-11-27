// Quick check: does pdfjs extract text from the seed's generated PDF?
import "../scripts/load-env";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { extractText } from "../src/services/resume/extraction/extract";
import { parseResumeText } from "../src/services/resume/parsing/parse";

async function main() {
  const dir = path.resolve(process.cwd(), "storage/resumes");
  const files = readdirSync(dir).filter((f) => f.endsWith(".pdf"));
  console.log("PDF files in storage:", files);
  for (const f of files) {
    const buf = readFileSync(path.join(dir, f));
    const text = await extractText("pdf", buf);
    console.log(`--- ${f} (${buf.length} bytes) extracted ${text.length} chars ---`);
    console.log(text.slice(0, 300).replace(/\n/g, " | "));
    const parsed = parseResumeText(text);
    console.log(`parsed: name=${parsed.name} email=${parsed.email} yoe=${parsed.yearsOfExperience} skills=${parsed.skills.length} exp=${parsed.experience.length}`);
  }
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
