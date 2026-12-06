// @ts-check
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

export default defineConfig({
  site,
  base,
  build: { format: 'preserve', inlineStylesheets: 'always' },
  trailingSlash: 'ignore',
});
