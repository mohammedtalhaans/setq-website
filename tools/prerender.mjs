// Runs after `vite build`. The site is one document, so on its own every address would open on the
// home page until the script ran. This writes one HTML file per page with the right page already
// showing, the right title and description, and styles for browsers with scripts switched off.
// It also writes sitemap.xml and robots.txt.
//
//   node tools/prerender.mjs [outDir]
//
// SETQ_PUBLIC_URL replaces https://setq.com.au/ in canonical and sharing tags (previews).
// VITE_HASH=1 (sub-path hosts) keeps the single index.html: those hosts route on the hash.
import fs from 'node:fs/promises';
import path from 'node:path';

const out = process.argv[2] || 'dist';
const hash = process.env.VITE_HASH === '1';
const ORIGIN = 'https://setq.com.au/';
const base = process.env.SETQ_PUBLIC_URL ? new URL(process.env.SETQ_PUBLIC_URL).href.replace(/\/?$/, '/') : ORIGIN;

const PAGES = [
  { file: 'product', view: 'product', title: 'SetQ. Product.', desc: 'Heron, Meridian and Pharos: the sensor, the sensing and the gateway that make every pin-loaded machine measurable, with the member app and Control.' },
  { file: 'company', view: 'company', paper: true, title: 'SetQ. Company.', desc: 'SetQ is giving every gym a sense it has never had. A letter from the founders, how we build, and where this goes.' },
  { file: 'investors', view: 'investors', title: 'SetQ. Investors.', desc: 'The strength floor is the most valuable room in fitness and the only one nobody can measure. The room, the model and the brief.' },
  { file: 'privacy', view: 'legal', paper: true, title: 'SetQ. Privacy and terms.', desc: 'How SetQ handles information, and the terms of use, for the product in the gym, the app and this website. In plain words.' },
  { file: 'terms', view: 'legal', paper: true, canonical: 'terms', title: 'SetQ. Terms of use.', desc: 'The terms of use for the SetQ app, this website and the product in a gym.' },
  { file: 'legal', view: 'legal', paper: true, canonical: 'privacy', title: 'SetQ. Privacy and terms.', desc: 'How SetQ handles information, and the terms of use, for the product in the gym, the app and this website. In plain words.' },
  { file: 'account-deletion', view: 'legal', paper: true, title: 'SetQ. Delete your account.', desc: 'How to delete your SetQ account and what is removed when you do.' },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function must(html, find, label) {
  if (!(find instanceof RegExp ? find.test(html) : html.includes(find))) throw new Error(`prerender: could not find ${label}`);
}

let home = await fs.readFile(path.join(out, 'index.html'), 'utf8');

// Styles for no scripts: the plain document rules, without their ".static " prefix, placed last in
// the head so they win over the film's own rules.
const plain = (await fs.readFile('src/styles/static.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\.static /g, '').replace(/\s+/g, ' ').trim();
must(home, '</head>', 'the end of the head');
home = home.replace('<!--noscript-->', '').replace('</head>', `<noscript><style>${plain}</style></noscript>\n  </head>`);

function page(p) {
  let h = home;
  const url = `${ORIGIN}${p.canonical || p.file}`;
  must(h, /<title>[^<]*<\/title>/, 'the title');
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${p.title}</title>`);
  h = h.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(p.desc)}$2`);
  h = h.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  h = h.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(p.title)}$2`);
  h = h.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(p.desc)}$2`);
  h = h.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`);
  must(h, '<body class="loading" data-route="home">', 'the body tag');
  h = h.replace('<body class="loading" data-route="home">', `<body class="loading${p.paper ? ' ink onpaper' : ''}" data-route="${p.view}">`);
  must(h, '<div class="view" id="view-home">', 'the home view');
  must(h, `<div class="view" id="view-${p.view}" hidden>`, `the ${p.view} view`);
  h = h.replace('<div class="view" id="view-home">', '<div class="view" id="view-home" hidden>');
  h = h.replace(`<div class="view" id="view-${p.view}" hidden>`, `<div class="view" id="view-${p.view}">`);
  return h;
}

const finish = (h) => (base === ORIGIN ? h : h.replaceAll(ORIGIN, base));

await fs.writeFile(path.join(out, 'index.html'), finish(home));
if (hash) {
  console.log(`prerender: ${out}/index.html (hash routes, one file)`);
} else {
  for (const p of PAGES) await fs.writeFile(path.join(out, `${p.file}.html`), finish(page(p)));
  const listed = ['', 'product', 'company', 'investors', 'privacy'];
  await fs.writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((l) => `  <url><loc>${base}${l}</loc></url>`).join('\n')}\n</urlset>\n`);
  await fs.writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`);
  console.log(`prerender: ${out}/index.html and ${PAGES.length} pages (${PAGES.map((p) => p.file).join(', ')}), sitemap.xml, robots.txt`);
}
