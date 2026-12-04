import { defineConfig } from 'vite';

// The site is one document with five routes: /, /product, /company, /investors, /privacy.
// SINGLE=1 makes one classic script, which tools/single.mjs folds into one self-contained HTML file
// that routes on the hash instead, for previews in places that only accept a single page.
// VITE_HASH=1 keeps the normal build but uses relative paths and hash routes, for hosts that serve
// the site from a sub-path (GitHub Pages).
const single = process.env.SINGLE === '1';
const hash = process.env.VITE_HASH === '1';

export default defineConfig({
  base: single || hash ? './' : '/',
  build: {
    outDir: single ? 'dist-single' : 'dist',
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2500,
    rollupOptions: single ? { output: { format: 'iife', inlineDynamicImports: true } } : {},
  },
});
