import { createServer } from "vite";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import React from "react";
import fs from "node:fs/promises";

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { default: App } = await server.ssrLoadModule("/src/App.jsx");
  const { SitePrivacyContent } = await server.ssrLoadModule(
    "/src/components/SitePrivacy.jsx",
  );
  const pages = [
    {
      file: "index.html",
      id: "root",
      body: renderToString(React.createElement(App)),
    },
    {
      file: "website-privacy.html",
      id: "website-privacy",
      body: renderToStaticMarkup(
        React.createElement(SitePrivacyContent, { headingAs: "h2" }),
      ),
    },
  ];
  for (const { file, id, body } of pages) {
    const filename = `dist/${file}`;
    let html = await fs.readFile(filename, "utf8");
    const placeholder = `<div id="${id}"></div>`;
    if (!html.includes(placeholder))
      throw new Error(`Missing prerender target in ${file}`);
    // Use a replacement function so authored strings containing $ survive HTML injection.
    // React emits the responsive hero preload alongside the markup. Start it
    // before module preloads while retaining the same srcset and sizes.
    const heroPreload = body.match(
      /<link\b[^>]*rel="preload"[^>]*fetchPriority="high"[^>]*\/>/i,
    )?.[0];
    if (heroPreload)
      html = html.replace(
        '<meta name="theme-color"',
        () => heroPreload + '\n    <meta name="theme-color"',
      );
    const markup = heroPreload ? body.replace(heroPreload, "") : body;
    html = html.replace(placeholder, () => `<div id="${id}">${markup}</div>`);
    html = html.replace(
      /(src|href)="\/(brand|images|field-tour|field-hardware)\//g,
      '$1="./$2/',
    );
    if (process.env.SETQ_PUBLIC_URL) {
      const url = new URL(process.env.SETQ_PUBLIC_URL);
      html = html.replaceAll(
        "https://setq.com.au/",
        url.href.replace(/\/?$/, "/"),
      );
    }
    // A branch review must share the image from the revision the visitor opened.
    const { CF_PAGES_BRANCH, CF_PAGES_URL } = process.env;
    if (
      file === "index.html" &&
      CF_PAGES_URL &&
      CF_PAGES_BRANCH &&
      CF_PAGES_BRANCH !== "main"
    ) {
      const preview = new URL(CF_PAGES_URL);
      for (const [property, path] of [
        ["url", "./"],
        ["image", "./social-preview.png"],
      ]) {
        const tag = new RegExp(`(property="og:${property}"\\s+content=")[^"]*`);
        html = html.replace(
          tag,
          (_, prefix) => prefix + new URL(path, preview).href,
        );
      }
    }
    await fs.writeFile(filename, html);
    console.log(`Prerendered ${file}`);
  }
} finally {
  await server.close();
}
