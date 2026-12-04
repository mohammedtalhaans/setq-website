// Captures stills of the built site at chosen places, in headless Chrome, with no server.
// Usage: node tools/reel.mjs <prefix> <width> <height> <pixel-ratio> "<route>:<pos>,..."
//   route: home, product, company or investors.
//   pos: tN is a film time in screens (home only), a number is a scroll position in px, pN is a fraction of the page.
//   Example: node tools/reel.mjs check 1600 900 1 "home:t0.05,home:t5.36,product:0,company:p0.5"
//   Needs Playwright: set PLAYWRIGHT to its index.mjs if it is not installed here. Writes to film/shots/.
import fs from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const DIST = path.resolve(import.meta.dirname, '../dist');
const OUT = path.resolve(import.meta.dirname, '../shots');
await fs.mkdir(OUT, { recursive: true });
const [prefix, w = '1600', h = '900', dpr = '1', shots = 'home:t0'] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, isMobile: +w < 600, hasTouch: +w < 600 });
await ctx.route('http://film.test/**', async (route) => {
  const u = new URL(route.request().url());
  let p = decodeURIComponent(u.pathname);
  if (!path.extname(p)) p = '/index.html';
  try { const body = await fs.readFile(path.join(DIST, p)); await route.fulfill({ body, contentType: types[path.extname(p)] || 'application/octet-stream' }); }
  catch { await route.fulfill({ status: 404, body: 'nf' }); }
});
const page = await ctx.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message.slice(0, 400)));
await page.goto('http://film.test/?t=0', { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', null, { timeout: 40000 });
let cur = 'home';
for (const s of shots.split(',')) {
  const [route, pos] = s.split(':');
  if (route !== cur) { await page.evaluate((r) => window.__film.go(r === 'home' ? '/' : '/' + r), route); cur = route; await page.waitForTimeout(700); }
  if (pos.startsWith('t')) await page.evaluate((v) => window.__film.seek(v), +pos.slice(1));
  else if (pos.startsWith('p')) await page.evaluate((v) => window.__film.seekPx((document.documentElement.scrollHeight - innerHeight) * v), +pos.slice(1));
  else await page.evaluate((v) => window.__film.seekPx(v), +pos);
  await page.waitForTimeout(pos.startsWith('t') ? 900 : 2300);
  await page.screenshot({ path: `${OUT}/${prefix}-${route}-${pos}.jpg`, type: 'jpeg', quality: 86 });
}
const hgt = await page.evaluate(() => document.documentElement.scrollHeight);
console.log(prefix, 'done; last page height', hgt, errs.length ? '\n' + [...new Set(errs)].slice(0, 10).join('\n') : 'no errors');
await b.close();
