/**
 * Build the guideline search index from every PDF in data/guidelines.
 *   npm run ingest
 * Titles come from data/guidelines/sources.json so citations read well.
 */
import fs from "node:fs";
import path from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { embed } from "../src/lib/embed";

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "data", "guidelines");
const OUT = path.join(ROOT, "data", "index.json");
const CHUNK_WORDS = 140;
const OVERLAP = 40;

type Chunk = { id: number; doc: string; file: string; page: number; section: string; text: string };

/** Remove the workbook's running header and the tripled page numbers ("108108108"). */
function clean(t: string): string {
  const TAB = "(?:INTRO|ABCDE|TRAUMA|BREATHING|SHOCK|AMS|SKILLS|GLOSSARY|REFS & QUICK CARDS)";
  return t
    .replace(new RegExp(`(?:${TAB}\\s*)+PARTICIPANT WORKBOOK\\s*(?:(\\d{1,3})\\1{1,2})?`, "g"), " ")
    .replace(/\b(\d{1,3})\1\1\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pages that would pollute answers: quizzes, answer keys, tables of contents, fill-in worksheets. */
function isNoise(t: string): boolean {
  const quiz = (t.match(/\b[A-D]\.\s/g) ?? []).length >= 8;
  const blanks = (t.match(/_{6,}/g) ?? []).length >= 3;
  const toc = (t.match(/\.{5,}/g) ?? []).length >= 4;
  const front = /ISBN|Errors and omissions excepted|All rights reserved|Suggested citation/i.test(t);
  return quiz || blanks || toc || front || t.split(" ").length < 40;
}

async function main() {
  const sources: Record<string, { title: string; url: string }> = JSON.parse(
    fs.readFileSync(path.join(DIR, "sources.json"), "utf8"),
  );
  const files = fs.readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".pdf"));
  const chunks: Chunk[] = [];
  for (const file of files) {
    const pdf = await getDocumentProxy(new Uint8Array(fs.readFileSync(path.join(DIR, file))));
    const { text } = await extractText(pdf, { mergePages: false });
    const doc = sources[file]?.title ?? file.replace(/\.pdf$/i, "");
    let section = "";
    let skipped = 0;
    (text as string[]).forEach((raw, i) => {
      const pageText = clean(raw);
      const mod = pageText.match(/Module \d+: (Approach to [a-z ]+|The ABCDE[a-z ]*|[A-Z][a-z]+ [a-z ]+?)(?=\s[A-Z•])/);
      if (mod) section = mod[0].replace(/\s+/g, " ").trim();
      if (/\bSKILLS?\s+STATION|Skill \d+:/i.test(pageText)) section = "Skills";
      if (isNoise(pageText)) { skipped++; return; }
      const words = pageText.split(" ");
      for (let start = 0; start < words.length; start += CHUNK_WORDS - OVERLAP) {
        const piece = words.slice(start, start + CHUNK_WORDS).join(" ");
        if (piece.split(" ").length >= 25) chunks.push({ id: chunks.length, doc, file, page: i + 1, section, text: piece });
        if (start + CHUNK_WORDS >= words.length) break;
      }
    });
    console.log(`  skipped ${skipped} quiz / contents / blank pages`);
    console.log(`${file}: ${(text as string[]).length} pages`);
  }
  // Embed every passage on-device (all-MiniLM-L6-v2) for semantic search. 4 decimals keeps the file small.
  const withVec: (Chunk & { vec: number[] })[] = [];
  for (let i = 0; i < chunks.length; i += 32) {
    const batch = chunks.slice(i, i + 32);
    const vecs = await embed(batch.map((c) => c.text));
    batch.forEach((c, j) => withVec.push({ ...c, vec: Array.from(vecs[j], (x) => +x.toFixed(4)) }));
    process.stdout.write(`\r  embedded ${Math.min(i + 32, chunks.length)}/${chunks.length}`);
  }
  console.log();
  fs.writeFileSync(OUT, JSON.stringify({ built: new Date().toISOString(), embedding: "Xenova/all-MiniLM-L6-v2", files, chunks: withVec }));
  console.log(`Indexed ${chunks.length} passages from ${files.length} file(s) -> data/index.json`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
