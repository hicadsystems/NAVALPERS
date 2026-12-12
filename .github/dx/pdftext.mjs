// Run on GitHub only: node .github/dx/pdftext.mjs docs/design/printouts/pdf
// Reads every rendered printout's text: NAVPERS must be in its header and its footer, NAVALPERS nowhere.
import fs from 'node:fs';
import path from 'node:path';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
const dir = process.argv[2];
const problems = [];
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.pdf')).sort();
for (const f of files) {
  const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(path.join(dir, f))), useSystemFonts: true }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i += 1) pages.push((await (await doc.getPage(i)).getTextContent()).items.map((t) => t.str).join(' '));
  const all = pages.join('\n');
  const head = (all.match(/NIGERIAN NAVY\s*—\s*NAVPERS/) || [''])[0];
  const foot = (all.match(/RESTRICTED\s*—\s*Nigerian Navy NAVPERS/) || [''])[0];
  console.log(`${f}: ${doc.numPages} page(s); header "${head}"; footer "${foot}"`);
  if (!head) problems.push(`${f}: no "NIGERIAN NAVY — NAVPERS" header`);
  if (!foot) problems.push(`${f}: no "RESTRICTED — Nigerian Navy NAVPERS" footer`);
  if (/navalpers/i.test(all)) problems.push(`${f}: NAVALPERS in the text`);
}
console.log(`${files.length} printouts, problems ${problems.length}`);
problems.forEach((p) => console.log(' - ' + p));
process.exit(problems.length ? 1 : 0);
