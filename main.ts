// Writes the judged entry: one short Node program, main.mjs, that
// deduplicates CSV rows. The program text is data here so its length
// can be checked against the 1000-character gate before writing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const program = [
  "import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';",
  "import { join } from 'node:path';",
  '',
  '// One pass over whole lines: a Set remembers each data row already',
  '// kept, so the first occurrence wins and original order is preserved.',
  "const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';",
  "const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';",
  "const name = readdirSync(inputDir).find((f) => f.endsWith('.in'));",
  "const lines = readFileSync(join(inputDir, name), 'utf8').split('\\n');",
  "if (lines.at(-1) === '') lines.pop(); // ignore one trailing empty line",
  'const [header, ...rows] = lines;',
  'const seen = new Set();',
  'const out = header === undefined ? [] : [header]; // header once, unchanged',
  'for (const row of rows) {',
  '  if (!seen.has(row)) { seen.add(row); out.push(row); }',
  '}',
  'mkdirSync(outputDir, { recursive: true });',
  "writeFileSync(join(outputDir, name.slice(0, -3) + '.out'),",
  "  out.length ? out.join('\\n') + '\\n' : '');",
].join('\n');

if (program.length > 1000) {
  throw new Error(`Entry is ${program.length} characters, over the 1000 cap.`);
}
// The gate is on the entry text alone, so the checks that matter are
// its length and that the dedupe core survived assembling the lines.
for (const cue of ['new Set()', 'header', 'seen.has(row)', "'.out'"]) {
  if (!program.includes(cue)) throw new Error(`Missing ${cue}`);
}
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'entry.txt'), `${program}\n`);
console.log(program);
