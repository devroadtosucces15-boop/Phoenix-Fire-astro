// Bridge to the original generator's code under public/next/.
//
// Astro pages call the same data loader, helpers and widgets the generator uses, so a ported page shows
// the same numbers and cards. The modules are loaded with a native Node import (not through Vite) because
// they live under public/ and read data/ and config.json relative to their own location.
//
// The generator themes a shared NOREX source into PHOENIX at build time (phoenix/recolor.sh plus a list of
// name replacements in phoenix/build.mjs). `brand()` applies the same replacements to the HTML strings the
// helpers return. Markup written directly in .astro files should use the Phoenix names and colours already.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.NEXT_PREVIEW = '1'; // same flavour phoenix/build.mjs builds (next/build.mjs --preview)

const root = path.join(process.cwd(), 'public', 'next');
const load = (file) => import(/* @vite-ignore */ pathToFileURL(path.join(root, file)).href);

export const data = await load('lib/data.mjs');
export const ui = await load('lib/ui.mjs');
export const W = await load('lib/widgets.mjs');

// phoenix/recolor.sh: brand red -> ember orange, cool blue-blacks -> warm blacks, cool greys -> warm greys
const HEX = {
  c8352c: 'e8741a', e0493f: 'ff9a2e', f08f87: 'ffbf80', d23a2f: 'e8741a', '7a2a24': '7a3a12', '3a1613': '3a1c0a',
  '080b11': '0a0705', '0b0f16': '0c0805', '0d1119': '110c08', 111722: '17110b', '171f2d': '1f1710', '1f2a3c': '2a1f14',
  '0a0e15': '0d0906', '06080c': '060403', '12161f': '1a130c', '0f1522': '140e09',
  eef2f9: 'f7f1e6', '9ba7bd': 'bcae9a', '8591a8': '988a78', '8e9ab2': 'a09280', aab4c9: 'c4b7a4', c5cdde: 'd6cab7',
  cfd8e8: 'e0d5c3', cfd6e2: 'ddd2c0', dbe3f2: 'e8dfcf', '7f8ba3': '8f8170', '9aa6b8': 'b0a290', '8d98aa': 'a09280',
};
const RGBA = [['rgba(200,53,44', 'rgba(232,116,26'], ['rgba(8,11,17', 'rgba(10,7,5'], ['rgba(13,17,25', 'rgba(17,12,8'], ['rgba(17,23,34', 'rgba(23,17,11']];
const HEX_RE = new RegExp('#(' + Object.keys(HEX).join('|') + ')', 'gi');

// phoenix/build.mjs, step 3 (names)
const NAMES = [
  [/<b>NOREX<\/b> UNITED/g, '<b>PHOENIX</b> FIRE'], [/NOREX <b>UNITED<\/b>/g, 'PHOENIX <b>FIRE</b>'], [/NOREX UNITED FC/g, 'PHOENIX FIRE'],
  [/NOREX UNITED/g, 'PHOENIX FIRE'], [/Norex United FC/g, 'Phoenix Fire'], [/Norex United/g, 'Phoenix Fire'],
  [/\bNorex DJ\b/g, 'Phoenix DJ'], [/\bNOREX\b/g, 'PHOENIX'], [/\bNorex\b(?![-\w])/g, 'Phoenix'],
  [/https:\/\/discord\.(?:gg|com\/invite)\/[A-Za-z0-9_-]+/g, '#join-discord'], [/https:\/\/discord\.com\/channels\/\d+(?:\/\d+)*/g, '#join-discord'],
];

/** Theme a helper's HTML string the way the generator themes its source. */
export function brand(html) {
  let s = String(html ?? '').replace(HEX_RE, (m, h) => '#' + HEX[h.toLowerCase()]);
  for (const [from, to] of RGBA) s = s.split(from).join(to);
  for (const [re, to] of NAMES) s = s.replace(re, to);
  return s;
}

// next/build.mjs, finalize(): three crest sizes. Logo-sized spots (width <= 48 or unsized) take the small
// crest, anything wider than 118 px takes the large one, the rest keep the regular file.
export function crests(html) {
  return String(html ?? '').replace(/<img([^>]*?) src="crest\.png"([^>]*?)>/g, (m, a, b) => {
    const t = a + b, w = +((/\bwidth="(\d+)"/.exec(t) || /\bwidth:\s*(\d+)px/.exec(t) || [])[1] || 0);
    return w > 48 ? (w > 118 ? m.replace('crest.png', 'crest-lg.png') : m) : `<img${a} src="crest-sm.png"${b}>`;
  });
}

/** What a helper's HTML needs before it goes on a page: theme, then crest sizes. */
export const themed = (html) => crests(brand(html));

// next/lib/ui.mjs, dress(): the build-time pass that adds ribbon icons and emoji labels. It is not exported,
// so it is reached through shell(), which runs it over the body it is given.
const MAIN = '<main id="main">';
export function dress(inner) {
  const page = ui.shell({ title: '', body: inner });
  return page.slice(page.indexOf(MAIN) + MAIN.length, page.lastIndexOf('</main>'));
}

// next/build.mjs, finalize(), the parts that act on <main>: no heading skips a level (aria-level only),
// and scrolling boxes can take keyboard focus. `html` is the whole page.
export function finalizeMain(html) {
  const i = html.search(/<main id="main"[^>]*>/); // dev adds source-tracking attributes to the tag
  if (i < 0) return html;
  if (!/<h1[ >]|aria-level="1"/.test(html)) html = html.replace(/(<main id="main"[^>]*>[\s\S]*?)<(h[23])(?![^>]*aria-level)/, '$1<$2 aria-level="1"');
  const j = html.indexOf('</main>', i), m = html.slice(i, j < 0 ? undefined : j);
  let prev = 0;
  const fixed = m.replace(/<(h[1-6])((?:\s[^>]*)?)>|<b((?:\s[^>]*)?role="heading"[^>]*)>/g, (all, tag, attrs, battrs) => {
    const at = attrs ?? battrs ?? '', lv = /aria-level="(\d)"/.exec(at), cur = lv ? +lv[1] : +tag[1];
    if (cur > prev + 1 && !lv) { prev += 1; return tag ? `<${tag}${at} aria-level="${prev}">` : all; }
    prev = cur; return all;
  });
  html = html.slice(0, i) + fixed + (j < 0 ? '' : html.slice(j));
  return html.replace(/<div class="tscroll"(?![^>]*tabindex)>/g, '<div class="tscroll" tabindex="0">')
    .replace(/<div class="panel flat([^"]*)"(?![^>]*tabindex)([^>]*overflow-x:auto[^>]*)>/g, '<div class="panel flat$1" tabindex="0"$2>');
}
