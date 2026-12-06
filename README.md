# SetQ

The public website for SetQ: every rep on a pin-loaded gym machine, measured with one line of infrared light.

[setq.com.au](https://setq.com.au/)

**Enquiries:** founder@setq.com.au · **Support and privacy:** support@setq.com.au

## What it is

One document with five pages that share one 3D scene:

| Address | Page |
|---|---|
| `/` | The film: nine scenes, driven by scroll, from one rep in the dark to the visitor's own gym |
| `/product` | Heron (the sensor), Meridian (the sensing), Pharos (the gateway), the app and Control |
| `/company` | A letter from the founders, how we build, where this goes |
| `/investors` | The room, the model and the brief |
| `/privacy` | Privacy policy and terms of use. `/terms`, `/legal` and `/account-deletion` open the same page at the right place |

`/founding-gyms` opens the application form at the end of the film.

The scene is real time (three.js) with procedural models and materials: no model files, photographs or video. A line of light wipes between pages.

## Run

Node 24 or newer.

```bash
npm ci
npm run dev
```

Local site: http://127.0.0.1:13090/.

```bash
npm run build
npm run preview
```

`npm run build` writes `dist/`: the bundle, then `tools/prerender.mjs` writes one HTML file per page (so each address opens on its own page before any script runs), font preloads, styles for browsers with scripts off, `sitemap.xml` and `robots.txt`.

Two other builds:

- `VITE_HASH=1 npm run build` uses relative paths and hash routes, for hosts that serve from a sub-path (GitHub Pages).
- `npm run build:single` folds everything into one self-contained file, `dist-single/single.html`, for previews that accept a single page.

## How it behaves

- **Loading.** The film waits behind a thin red line until the scene's first frame. Every other page shows its words at once and the scene fades in behind them when it is ready; a small inline script in `index.html` handles that first moment and hands over to `src/main.js`.
- **Three layouts.** Wide; portrait (phones and tablets held upright); and short (a phone on its side). `isPortrait()` and `isShort()` in `src/story/film.js` and the media queries in `src/styles/main.css` make the same decision and must be kept in step.
- **Slow devices.** If frames stay slow the site gives up resolution first, then finer effects, and keeps the motion smooth.
- **Forms.** There is no server. The forms prepare an email to founder@setq.com.au in the visitor's own mail app and say so. They never claim a message was received.
- **Without 3D.** A browser with no WebGL 2, a scene that fails to start, or `?static` on any address shows the plain document: every page readable, links and menu working, no film. With scripts off the same styles apply.
- **Reduced motion** is respected.
- **Checks.** `?t=<seconds>` opens the film at a moment; `?q=low|high` and `?dpr=` set quality; `?tm=agx|aces` compares tone mapping.

## What the site claims

The site presents a product that is not yet on sale. Founding gyms are by application.

- Dimensions, mass, sampling rate and battery life shown on the Product page are design targets, not validated sensor performance.
- The gym floor, the Control screen and the app screen are drawn demonstration content. There is no live gym behind them.
- There are no customer names, testimonials or measured returns.
- Industry figures on the Investors page are for 2019, from the 2020 IHRSA Global Report.
- The privacy policy and terms describe how the system is built to handle information. They have not been reviewed by a lawyer.

## Hosting

Production is hosted on Cloudflare Pages at **https://setq.com.au/**. The `setq-website` project builds this repository's `main` branch automatically with `npm run build`, output directory `dist`, `NODE_VERSION=24` and `SETQ_PUBLIC_URL=https://setq.com.au/`. Its provider preview is https://setq-website.pages.dev/. Every other branch gets its own public preview.

Cloudflare serves `privacy.html` at `/privacy`, and serves `index.html` for any address without a file of its own, which is how `/founding-gyms` works.

The domain is registered at Namecheap; Cloudflare manages DNS. Apex and `www` point to the Pages project with HTTPS; a 301 rule redirects `www` to the apex.

GitHub Pages is a separate preview, published by `.github/workflows/pages.yml` with hash routes.

## Layout

```text
index.html            every page's markup
src/main.js           boot, routing, the frame loop, the plain fallback
src/story/            the film's timeline, the world, the router, drawn screens
src/models/           stack, sensor, beam, machines, devices
src/gfx/              renderer, studio lighting, procedural surfaces
src/styles/           main.css, fonts.css (generated), static.css (the plain document)
src/fonts/            the typefaces, cut down by tools/fonts.py (committed)
public/_headers       long-lived caching for hashed files (Cloudflare Pages)
tools/prerender.mjs   per-page files, font preloads, no-script styles, sitemap
tools/fonts.py        rebuilds src/fonts and src/styles/fonts.css
tools/single.mjs      the single-file preview
tools/reel.mjs        stills from headless Chrome, for checking changes
```

Third-party software and typefaces are listed in `THIRD_PARTY_NOTICES.md`.
