import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";

const read = readSource;
const file = (path) => readFile(resolve(process.cwd(), path));

test("crawlers and no-JS visitors get a real page, share cards and an icon", async () => {
  const html = await read("index.html");
  assert.match(html, /<div id="app">\s*<main>\s*<h1>Diego Cano<\/h1>/);
  for (const tag of [
    /<link rel="canonical" href="https:\/\/[^"]+"/,
    /<link rel="icon" href="\/favicon\.svg"/,
    /property="og:title"/,
    /property="og:description"/,
    /property="og:image" content="https:\/\/[^"]+\/og\.png"/,
    /name="twitter:card" content="summary_large_image"/,
    /application\/ld\+json/,
  ]) assert.match(html, tag);
  const og = await file("public/og.png");
  assert.ok(og.length > 10_000 && og.length < 400_000, "OG image exists and stays light");
  assert.match(await read("public/robots.txt"), /Sitemap: https:\/\//);
  assert.match(await read("public/sitemap.xml"), /<loc>https:\/\//);
});

test("only one h1 is exposed at a time", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  assert.match(portfolio, /<component :is="textMode \? 'h1' : 'p'" class="ref-fallback__title">/);
});

test("the heavy WebGL atmosphere loads after first paint, and gallery images fall back to the original", async () => {
  const main = await read("src/main.ts");
  assert.doesNotMatch(main, /^import .*stageGraphics/m);
  assert.match(main, /import\("\.\/graphics\/stageGraphics"\)/);
  const gallery = await read("src/experiences/gallery.ts");
  assert.match(gallery, /export const showOriginalOnError/);
  const portfolio = await read("src/components/PortfolioExperience.vue");
  assert.equal((portfolio.match(/@error="showOriginalOnError\(/g) ?? []).length, 3);
});

test("only the system in front can take focus, and it marks itself for the signal", async () => {
  const systems = await read("src/experiences/systems.ts");
  assert.match(systems, /element\.inert = !isActive/);
  assert.match(systems, /element\.dataset\.active = isActive \? "1" : "0"/);
  const iso = await read("src/components/narrative/IsoDiagram.vue");
  assert.match(iso, /v-if="active && !reduced" class="iso-pulses"/);
  assert.match(iso, /class="iso-ping"/);
});

test("diagram blocks answer the pointer; links draw an underline and send the arrow", async () => {
  const iso = await read("src/components/narrative/IsoDiagram.vue");
  assert.match(iso, /@pointerenter="hovered = node\.id"/);
  const css = await read("src/components/narrative/iso-diagram.css");
  assert.match(css, /\.iso-node\.is-hover \.iso-node__rise \{ translate: 0 -7px; \}/);
  assert.match(css, /\.iso-edge\.is-lit \.iso-edge__line/);
  const contact = await read("src/components/narrative/contact-scene.css");
  assert.match(contact, /\.contact-scene__list a:hover i \{[^}]*translate\(5px, -5px\)/);
  const systems = await read("src/experiences/systems.css");
  assert.match(systems, /\.systems-project__repo:hover i \{[^}]*translate\(4px, -4px\)/);
});

test("fine grain is the page's idle motion: stepped transform, still under reduced motion", async () => {
  const grain = await read("src/styles/grain.css");
  assert.match(grain, /\.ref-portfolio::after/);
  assert.match(grain, /pointer-events: none/);
  assert.match(grain, /animation: grain-shift 1\.1s steps\(1, end\) infinite/);
  assert.match(grain, /prefers-reduced-motion: reduce\) \{\s*\.ref-portfolio::after \{\s*animation: none;/);
  assert.match(await read("src/main.ts"), /import "\.\/styles\/grain\.css"/);
  assert.ok((await file("public/grain.png")).length < 60_000);
});

test("support text drifts only a few pixels, so the fixed labels above it are never crossed", async () => {
  const motion = await read("src/experiences/systems-motion-contract.ts");
  const drifts = [...motion.matchAll(/supportY: -?([\d.]+) \*/g)].map((match) => Number(match[1]));
  assert.equal(drifts.length, 4);
  for (const drift of drifts) assert.ok(drift <= 2.4, `supportY drift ${drift}vh`);
});
