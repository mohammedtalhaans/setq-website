# Third-party notices

Everything on the site that SetQ did not make. All drawings, models, materials and copy are original.

## Software

| Package | Version | Licence | Source | Used for |
|---|---|---|---|---|
| three | 0.186.1 | MIT | https://github.com/mrdoob/three.js | The 3D scene |
| gsap | 3.15.0 | GSAP standard no-charge licence (https://gsap.com/standard-license) | https://github.com/greensock/GSAP | The scroll timeline and page changes |
| lenis | 1.3.30 | MIT | https://github.com/darkroomengineering/lenis | Smooth scrolling |
| postprocessing | 6.39.6 | Zlib | https://github.com/pmndrs/postprocessing | Depth of field, bloom, tone mapping, grain |
| n8ao | 1.10.3 | ISC | https://github.com/N8python/n8ao | Ambient occlusion |
| vite | 8.3.3 | MIT | https://github.com/vitejs/vite | Build only; not shipped |

Versions are the ones pinned in `package-lock.json`.

## Typefaces

Served from this site. The files in `src/fonts/` are made by `tools/fonts.py` from the Fontsource packages below: each family is cut into a core set, the rest of Latin and extended Latin, and the variable fonts keep only the weight range the site uses. All are licensed under the SIL Open Font License 1.1; the licence texts are in `public/licenses/` and are published with the site.

| Typeface | Package and version | Used for |
|---|---|---|
| Hanken Grotesk | @fontsource-variable/hanken-grotesk 5.3.0 | Headlines and text |
| Newsreader | @fontsource-variable/newsreader 5.3.0 | The emphasised word in a headline, product names, long reading |
| Geist Mono | @fontsource-variable/geist-mono 5.3.0 | Labels and data |
| Barlow Condensed | @fontsource/barlow-condensed 5.3.0 | The app screen drawn on the phone |
| Space Mono | @fontsource/space-mono 5.3.0 | The receipt and the app screen |

`tools/fonts.py` uses fontTools (MIT) and brotli (MIT) when the fonts are rebuilt. Neither is shipped.

## Names and marks

Apple, Sign in with Apple, Apple Health, Google, Health Connect, Cloudflare, Supabase, Resend, Expo, OpenRouter, Inceptron, Near AI and Z.ai are named on the privacy page only to say which services receive information. Naming them does not imply partnership or endorsement.
