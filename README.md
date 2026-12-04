# SetQ website

SetQ’s public website for Australian gym owners and operators. The homepage follows a machine from the member’s floor view to the staff desk and the owner’s equipment review.

![SetQ website social card](public/social-preview.png)

## Run locally

Use Node 24 or newer.

```sh
npm ci
npm run dev
```

Open [the local website](http://127.0.0.1:13073/). To test the production build, stop the dev server and run:

```sh
npm run build
npm run preview
```

Build output is `dist/`. The homepage and website privacy notice are prerendered. Font files, imagery and product demos are local. Relative assets work at a domain root or a repository subpath.

## Visitor journeys

- **Homepage** — equipment photograph, playable hand-lift bench recording, member/staff/owner tour, sample equipment review, hardware inspector, pilot fit and enquiry. Anchors `#platform`, `#intelligence`, `#hardware` and `#approach` are supported.
- **Product lab** — `lab.html#floor`, `#workspace` and `#assistant`. The architectural floor has twelve equipment records. The workspace and guided assistant use illustrative data. The 3D scene loads on demand.
- **Demo enquiry** — validates details locally, opens a draft addressed to the founder, and offers copying or manual selection. A draft does not reserve a pilot or submit a lead.
- **Website privacy** — the footer opens a dialog or the standalone `website-privacy.html` document. It covers the public website, enquiry handling and pilot discussions.

## Verification

With the production preview running:

```sh
npx playwright install chromium
npm run test:browser
```

Set `SETQ_QA_URL` to test a deployed build or `SETQ_QA_CHROME` to use a system Chromium executable. The test output defaults to the ignored `output/` directory. Use `node scripts/social.mjs` to regenerate the 1200 × 630 sharing image.

## Design and evidence

The [website design notes](docs/website-design.md) explain the startup references, typography and spacing, interaction choices, hardware evidence and asset provenance. [Third-party notices](THIRD_PARTY_NOTICES.md) credit libraries, fonts and marks. The October design and verification notes describe the previous website.

## Hosting

[The production site](https://setq.com.au/) builds from `main` on Cloudflare Pages. Branch previews depend on the provider’s project settings. The GitHub Pages workflow also deploys from `main` and sets `SETQ_PUBLIC_URL` for canonical and sharing URLs. Demo enquiries are addressed to founder@setq.com.au.
