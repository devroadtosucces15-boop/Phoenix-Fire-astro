// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

// This site was copied from a plain HTML folder by Stacki.
// - build.format 'preserve' builds every page to the file name it had, so about.html stays
//   /about.html and blog/index.html stays /blog/index.html: old links and relative URLs keep working.
// - build.inlineStylesheets 'always' keeps each page's <style> inside the page, so its relative
//   url()s resolve against the page as they did.
//
// GitHub Pages serves a project site from https://<owner>.github.io/<repo>/, so the built pages
// need that origin and sub-path. The deploy workflow sets SITE and BASE from the repository;
// locally both are unset and the site is served from "/" as before.
const site = process.env.SITE || undefined;
const base = process.env.BASE || undefined;

const root = path.dirname(fileURLToPath(import.meta.url));
const generated = path.join(root, 'site'); // output of: cd public && node phoenix/build.mjs --live --out ../site

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

/** True when an .astro page exists for this address, so Astro should answer it. */
function hasAstroPage(rel) {
  const noExt = rel.replace(/\.html$/, '');
  return [noExt + '.astro', path.join(noExt, 'index.astro')].some((p) => fs.existsSync(path.join(root, 'src/pages', p)));
}

/**
 * The pages still depend on files the original generator writes next to them: stylesheets, scripts, images,
 * api/*.json, and every page that has not been ported to Astro yet. This fills those in from site/.
 * - dev: a request that no .astro page answers is served from site/ when the file exists there
 * - build: files from site/ are copied into the output unless Astro already wrote that file
 */
function generatorFiles() {
  return {
    name: 'phoenix-generator-files',
    hooks: {
      'astro:server:setup': ({ server, logger }) => {
        if (!fs.existsSync(generated)) logger.warn('site/ is missing: run the generator first (see DEPLOY.md), or pages will have no styles');
        server.middlewares.use((req, res, next) => {
          let rel;
          try { rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, ''); } catch { return next(); }
          if (!rel || rel.endsWith('/')) rel += 'index.html';
          const file = path.join(generated, rel);
          if (!file.startsWith(generated + path.sep) || hasAstroPage(rel)) return next();
          fs.stat(file, (err, st) => {
            if (err || !st.isFile()) return next();
            res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
            res.setHeader('Cache-Control', 'no-cache');
            fs.createReadStream(file).pipe(res);
          });
        });
      },
      'astro:build:done': ({ dir, logger }) => {
        if (!fs.existsSync(generated)) { logger.warn('site/ is missing: nothing copied from the generator'); return; }
        const out = fileURLToPath(dir);
        let copied = 0;
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const from = path.join(d, e.name), to = path.join(out, path.relative(generated, from));
            if (e.isDirectory()) walk(from);
            else if (!fs.existsSync(to)) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); copied++; }
          }
        };
        walk(generated);
        logger.info(`${copied} files copied from site/ (Astro's own pages were kept)`);
      },
    },
  };
}

export default defineConfig({
  site,
  base,
  // Keep the HTML as written: the ported pages are compared with the generator's output.
  compressHTML: false,
  build: { format: 'preserve', inlineStylesheets: 'always' },
  trailingSlash: 'ignore',
  integrations: [generatorFiles()],
});
