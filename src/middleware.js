// Build-time pass for pages that use src/layouts/Layout.astro (the layout sets locals.pfShell).
// It repeats what the original generator did to every page after writing it: dress() adds ribbon icons and
// emoji labels, finalizeMain() fixes heading levels and makes scroll boxes focusable. Pages written by
// Stacki's HTML import do not use the layout and are left alone.
import { dress, finalizeMain } from './lib/legacy.mjs';

const MAIN_RE = /<main id="main"[^>]*>/; // dev adds source-tracking attributes to the tag

// dress() only recognises a bare <span class="ribbon">. In dev, Astro adds source-tracking attributes to
// hand-written tags (Stacki uses them), so ribbons carrying extra attributes get their icon here instead.
const ribbons = (html) => html.replace(/<span class="ribbon"(\s[^>]*)>([^<]+)<\/span>/g,
  (m, attrs, text) => dress(`<span class="ribbon">${text}</span>`).replace('<span class="ribbon">', `<span class="ribbon"${attrs}>`));

export const onRequest = async (context, next) => {
  const response = await next();
  if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
  let html = await response.text();
  if (context.locals.pfShell) {
    const open = MAIN_RE.exec(html), j = html.lastIndexOf('</main>');
    if (open && j > open.index) { const start = open.index + open[0].length; html = html.slice(0, start) + dress(ribbons(html.slice(start, j))) + html.slice(j); }
    html = finalizeMain(html);
  }
  return new Response(html, { status: response.status, headers: response.headers });
};
