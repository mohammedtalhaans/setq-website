// Folds the SINGLE=1 build into one self-contained HTML file: script, styles and images inline.
// Used for previews in places that only accept a single page. Run: SINGLE=1 vite build && node tools/single.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '../dist-single');
let html = await fs.readFile(path.join(dir, 'index.html'), 'utf8');

const js = html.match(/<script[^>]*src="\.\/(assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!js) throw new Error('script tag not found');
// The single script carries its own styles, but they would arrive after first paint.
// The normal build's stylesheet goes in the head so the page is styled from the first frame.
const cssDir = path.resolve(import.meta.dirname, '../dist/assets');
const cssFile = (await fs.readdir(cssDir)).find((f) => f.endsWith('.css'));
if (!cssFile) throw new Error('run the normal build first: its stylesheet is inlined here');

const code = (await fs.readFile(path.join(dir, js[1]), 'utf8')).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const style = await fs.readFile(path.join(cssDir, cssFile), 'utf8');

html = html.replace(js[0], () => `<style>${style}</style>`);
// A single page cannot have real paths, so the preview routes on the hash.
html = html.replace('</body>', () => `<script>window.__SINGLE=true;</script>\n<script>${code}</script>\n</body>`);
await fs.writeFile(path.join(dir, 'single.html'), html);
console.log('single.html', (html.length / 1024).toFixed(0) + ' KB');
