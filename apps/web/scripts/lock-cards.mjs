// Locate every card step verbatim in the indexed WHO text and record its PDF page.
// Fails if a step is not found, so no citation is ever typed by hand.  node scripts/lock-cards.mjs <draft.json>
import fs from "node:fs";
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const idx = JSON.parse(fs.readFileSync("data/index.json", "utf8"));
const cards = JSON.parse(fs.readFileSync(process.argv[2] ?? "data/cards.json", "utf8"));
let bad = 0;
for (const c of cards) {
  c.steps = c.steps.map((s) => {
    const text = typeof s === "string" ? s : s.text;
    const pages = [...new Set(idx.chunks.filter((ch) => norm(ch.text).includes(norm(text))).map((ch) => ch.page))];
    if (!pages.length) { console.log(`NOT FOUND [${c.id}] ${text}`); bad++; return { text, page: null }; }
    return { text: text.replace(/- (?=[a-z])/g, "-"), page: pages[0] };
  });
}
fs.writeFileSync("data/cards.json", JSON.stringify(cards, null, 2));
console.log(bad ? `${bad} step(s) not found` : `All ${cards.reduce((a, c) => a + c.steps.length, 0)} steps found verbatim; pages locked in data/cards.json`);
process.exit(bad ? 1 : 0);
