// Compares pages built by Astro (dist/) with the generator's reference build (site/).
// usage: node tools/parity.mjs index.html [more.html ...]
// Ignored: whitespace between tags and around text, the doctype's letter case, and how empty SVG shapes
// are closed. Everything else must match.
import fs from 'node:fs';

const norm = (h) => h.replace(/\r/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').replace(/^<!doctype html>/i, '<!doctype html>')
  // Astro writes <path .../> as <path ...></path>; the two mean the same in SVG
  .replace(/<(circle|path|rect|line|polyline|polygon|ellipse|use|stop)\b([^>]*?)\s*\/>/g, '<$1$2></$1>').trim();
const pages = process.argv.slice(2);
if (!pages.length) { console.error('usage: node tools/parity.mjs <page.html> ...'); process.exit(2); }
let bad = 0;
for (const page of pages) {
  const want = norm(fs.readFileSync('site/' + page, 'utf8')), got = norm(fs.readFileSync('dist/' + page, 'utf8'));
  if (want === got) { console.log(`same      ${page}  (${want.length} chars)`); continue; }
  bad++;
  let i = 0; while (i < want.length && want[i] === got[i]) i++;
  console.log(`DIFFERENT ${page}  site ${want.length} chars, dist ${got.length} chars, first difference at ${i}`);
  console.log('  site: …' + want.slice(Math.max(0, i - 80), i + 160));
  console.log('  dist: …' + got.slice(Math.max(0, i - 80), i + 160));
}
process.exit(bad ? 1 : 0);
