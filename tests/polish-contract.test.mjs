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
  const portfolio = await read("src/components/TextPortfolio.vue");
  assert.match(portfolio, /<component :is="textMode \? 'h1' : 'p'" class="ref-fallback__title">/);
});

test("the heavy WebGL atmosphere loads after first paint, and gallery images fall back to the original", async () => {
  const main = await read("src/main.ts");
  assert.doesNotMatch(main, /^import .*stageGraphics/m);
  assert.match(main, /import\("\.\/graphics\/stageGraphics"\)/);
  const gallery = await read("src/experiences/gallery.ts");
  assert.match(gallery, /export const showOriginalOnError/);
  const galleryScene = await read("src/components/narrative/GalleryScene.vue");
  const textPortfolio = await read("src/components/TextPortfolio.vue");
  assert.equal((galleryScene.match(/@error="showOriginalOnError\(/g) ?? []).length, 2);
  assert.equal((textPortfolio.match(/@error="showOriginalOnError\(/g) ?? []).length, 1);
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

test("Trajectory and Systems share one rail: buttons that hand off to their entry, inert while hidden", async () => {
  const rail = await read("src/components/narrative/NarrativeProgressRail.vue");
  assert.match(rail, /interactive \? 'button' : 'div'/);
  assert.match(rail, /:aria-hidden="interactive \? undefined : 'true'"/);
  for (const scene of ["SystemsScene", "TrajectoryScene"]) {
    const source = await read(`src/components/narrative/${scene}.vue`);
    assert.match(source, /:?nav-label="/, `${scene} makes its rail interactive`);
  }

  // One click handler for both rails. It arms the runtime's handoff, then jumps: no veil, no sweep.
  const scroll = await read("src/experiences/scroll.ts");
  assert.match(scroll, /trajectory: model\.careerStartNode/);
  assert.match(scroll, /systems: model\.systemsStartNode/);
  assert.match(scroll, /startRailHandoff\([\s\S]*\);\s*jumpToPhysicalNode\(node\)/);
  assert.doesNotMatch(scroll, /dissolve/i);

  // Both runtimes draw the handoff with the same helpers: only the leaving and arriving entries show.
  const { handoffOffset, handoffGlide } = await import("../src/experiences/rail-handoff.ts");
  const forward = { from: 1, to: 6 };
  assert.deepEqual([1, 6].map((i) => handoffOffset(forward, i, 0)), [0, 1]);
  assert.deepEqual([1, 6].map((i) => handoffOffset(forward, i, 1)), [-1, 0]);
  assert.ok(Math.abs(handoffOffset(forward, 3, 0.5)) >= 3, "intermediate entries stay out of sight");
  assert.deepEqual([6, 1].map((i) => handoffOffset({ from: 6, to: 1 }, i, 0.5)), [0.5, -0.5]);
  assert.equal(handoffGlide(forward, 0.5), 3.5);
  for (const runtime of ["systems", "trajectory"]) {
    const source = await read(`src/experiences/${runtime}.ts`);
    assert.match(source, /syncRailState\(/);
    if (runtime === "systems") {
      // The reveal stays at 1 after Systems fades out, so it can't gate input by itself.
      assert.match(source, /syncRailState\([^;]*\.scene === "systems" &&/);
    }
    assert.match(source, /registerRailHandoff\("/);
    assert.match(source, /offsetOf\(index, /);
  }
  const transition = await read("src/experiences/section-transition.ts");
  assert.doesNotMatch(transition, /dissolve|veil/i);

  const state = await read("src/experiences/rail-state.ts");
  assert.match(state, /rail\.inert = !visible/);
  assert.match(state, /setAttribute\("aria-current", "true"\)/);

  const css = await read("src/components/narrative/narrative-progress-rail.css");
  assert.match(css, /button\.narrative-progress-rail__item\.is-interactive:focus-visible/);
  const mobile = css.slice(css.indexOf("@media (max-width: 680px) {\n  button.narrative-progress-rail__item.is-interactive"));
  assert.match(mobile, /width: calc\(\(100vw - 14vw\) \/ \(var\(--rail-count\) - 1\)\) !important/);
  assert.match(mobile, /height: 1px !important/);
  assert.match(mobile, /button\.narrative-progress-rail__item\.is-interactive::after/);
  assert.match(mobile, /height: 32px/);
});
