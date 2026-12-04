import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const destination = new URL("public/social-preview.png", root);
async function asset(path, mime) {
  const contents = await readFile(new URL(path, root));
  return `data:${mime};base64,${contents.toString("base64")}`;
}

const [photo, symbol, sans, serif] = await Promise.all([
  asset("public/field/weight-stack-1000.webp", "image/webp"),
  asset("public/brand/setq-symbol.svg", "image/svg+xml"),
  asset(
    "node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
    "font/woff2",
  ),
  asset(
    "node_modules/@fontsource/newsreader/files/newsreader-latin-400-italic.woff2",
    "font/woff2",
  ),
]);

const browser = await chromium.launch({
  headless: true,
  ...(process.env.SETQ_QA_CHROME
    ? { executablePath: process.env.SETQ_QA_CHROME }
    : {}),
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8">
    <style>
      @font-face { font-family: Instrument; font-weight: 400 700; src: url("${sans}") format("woff2"); }
      @font-face { font-family: Newsreader; font-style: italic; font-weight: 400; src: url("${serif}") format("woff2"); }
      * { box-sizing: border-box; }
      html, body { width: 1200px; height: 630px; margin: 0; }
      body { display: grid; grid-template-columns: 566px 634px; background: #173d30; color: #f5f3e9; font-family: Instrument, sans-serif; }
      .copy { display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; padding: 50px 46px 52px 54px; }
      .brand { display: flex; align-items: center; gap: 12px; font-weight: 650; font-size: 46px; letter-spacing: -.075em; line-height: 1; }
      .brand img { width: 62px; height: 62px; }
      h1 { margin: 0; font-size: 106px; line-height: .94; font-weight: 550; letter-spacing: -.082em; }
      h1 em { display: block; margin-left: -3px; margin-top: 6px; color: #d6fc62; font: italic 400 119px/.9 Newsreader, serif; letter-spacing: -.065em; }
      .category { display: flex; gap: 14px; align-items: center; margin: 0; font-size: 24px; font-weight: 500; letter-spacing: -.02em; }
      .signal { display: flex; align-items: flex-end; gap: 3px; height: 21px; }
      .signal i { display: block; width: 4px; background: #d6fc62; }
      .signal i:nth-child(1) { height: 7px; } .signal i:nth-child(2) { height: 14px; }
      .signal i:nth-child(3) { height: 21px; } .signal i:nth-child(4) { height: 11px; }
      .photo { display: block; width: 634px; height: 630px; object-fit: cover; object-position: 68% center; }
    </style>
    <div class="copy">
      <div class="brand"><img src="${symbol}" alt="">SetQ</div>
      <h1>Your floor,<em>in focus.</em></h1>
      <p class="category"><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Gym floor intelligence</p>
    </div>
    <img class="photo" src="${photo}" alt="A hand adjusting the selector pin on a weight stack.">
  </html>`);
  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.ready,
      ...Array.from(document.images, (image) => image.decode()),
    ]);
    if ([...document.fonts].some((font) => font.status !== "loaded")) {
      throw new Error("A social card font failed to load.");
    }
  });
  const original = await page.screenshot({ type: "png" });
  // The photo is mostly monochrome. An indexed PNG keeps the stack texture and small acid accents.
  const indexed = spawnSync(
    "magick",
    [
      "png:-",
      "-strip",
      "-dither",
      "None",
      "-colors",
      "256",
      "-depth",
      "8",
      "-define",
      "png:exclude-chunks=date,time",
      "-define",
      "png:compression-level=9",
      "PNG8:-",
    ],
    { input: original, maxBuffer: 4 * 1024 * 1024 },
  );
  if (indexed.error && indexed.error.code !== "ENOENT") throw indexed.error;
  if (!indexed.error && indexed.status !== 0)
    throw new Error(indexed.stderr.toString());
  const png = indexed.error ? original : indexed.stdout;
  if (indexed.error)
    console.info("ImageMagick unavailable; using the full-colour PNG.");
  await writeFile(destination, png);
  console.log(
    `Created 1200 × 630 public/social-preview.png (${Math.round(png.length / 1024)} KiB)`,
  );
} finally {
  await browser.close();
}
