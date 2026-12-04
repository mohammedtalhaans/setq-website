// Five routes on one document. Real paths on a real host; the hash inside a single-file preview.
export const PAGES = ['product', 'company', 'investors', 'legal'];
// Addresses that open a place inside a page. The app and the machine tags link to /privacy and
// /account-deletion, so both must always resolve.
const ALIAS = {
  'founding-gyms': { route: 'home', target: 'founding-gyms' },
  privacy: { route: 'legal', target: null },
  terms: { route: 'legal', target: 'terms' },
  'account-deletion': { route: 'legal', target: 'delete' },
};
// Hash routes: the single-file preview, and any host that serves the site from a sub-path.
const single = typeof window !== 'undefined' && (!!window.__SINGLE || import.meta.env.VITE_HASH === '1');
export const PAPER = ['company', 'legal'];

export function parse() {
  const seg = single ? location.hash.replace(/^#\/?/, '') : location.pathname.replace(/^\/+|\/+$/g, '').split('/').pop();
  if (ALIAS[seg]) return { ...ALIAS[seg] };
  if (PAGES.includes(seg)) return { route: seg, target: null };
  return { route: 'home', target: null };
}

export function push(path) {
  const clean = path.replace(/^\/+/, '');
  if (single) {
    if (location.hash.replace(/^#\/?/, '') === clean) return false;
    history.pushState(null, '', clean ? `#${clean}` : location.pathname + location.search);
  } else {
    if (location.pathname === `/${clean}`) return false;
    history.pushState(null, '', `/${clean}`);
  }
  return true;
}

export function onChange(fn) {
  window.addEventListener('popstate', fn);
  if (single) window.addEventListener('hashchange', fn);
}

export const TITLES = {
  home: 'SetQ. Every rep, seen.',
  product: 'SetQ. Product.',
  company: 'SetQ. Company.',
  investors: 'SetQ. Investors.',
  legal: 'SetQ. Privacy and terms.',
};
