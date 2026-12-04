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
    html = html.replace(placeholder, () => `<div id="${id}">${body}</div>`);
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
    await fs.writeFile(filename, html);
    console.log(`Prerendered ${file}`);
  }
} finally {
  await server.close();
}
