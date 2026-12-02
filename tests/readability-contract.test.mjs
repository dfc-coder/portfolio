import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";
import ts from "typescript";

const read = readSource;

// Relative imports cannot resolve from a data: URL, so the model's data sources are stubbed by length.
const loadNarrativeModel = async () => {
  const source = (await read("src/experiences/narrative-model.ts")).replace(
    /^import .*$/gm,
    "",
  );
  const stubs = "const galleryItems = Array(10), systemsProjects = Array(7), experiences = Array(3);\n";
  const { outputText } = ts.transpileModule(stubs + source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
    fileName: "narrative-model.ts",
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
};

const px = (css, token) => Number(css.match(new RegExp(`--${token}:\\s*([\\d.]+)px`))?.[1]);

test("information text tokens stay readable; only ornament may be small", async () => {
  const theme = await read("src/styles/theme.css");

  assert.ok(px(theme, "t-telemetry") >= 10, "telemetry >= 10px");
  assert.ok(px(theme, "t-meta") >= 12, "meta >= 12px");
  assert.ok(px(theme, "t-label") >= 12, "label >= 12px");
});

test("mobile layouts use no sub-11px text and keep the whole stack list", async () => {
  const files = [
    "src/styles/mobile-experience.css",
    "src/styles/mobile-systems-layout.css",
    "src/styles/mobile-trajectory-layout.css",
    "src/components/narrative/narrative-progress-rail.css",
  ];
  for (const file of files) {
    const css = await read(file);
    for (const [, size] of css.matchAll(/font-size:\s*([\d.]+)px/g)) {
      if (Number(size) < 6) continue; // SVG user units, not CSS pixels
      assert.ok(Number(size) >= 11, `${file} has ${size}px text`);
    }
  }
  assert.doesNotMatch(await read("src/styles/mobile-experience.css"), /nth-child\(n \+ 6\)/);
});

test("hero states the offer concretely and keeps the principle", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  const thesis = portfolio.match(/<p class="ref-hero__thesis">([\s\S]*?)<\/p>/)?.[1] ?? "";

  assert.match(thesis, /RAG/);
  assert.match(thesis, /agents/i);
  assert.match(thesis, /complexity must become legible/);
  assert.doesNotMatch(thesis, /physical ideas/);
});

test("section index follows the narrative node", async () => {
  const model = await loadNarrativeModel();
  assert.ok(model?.sectionIndexForNode, "sectionIndexForNode is exported");
  const m = model.buildNarrativeModel(3, 7, 10);
  const at = (node) => model.sectionIndexForNode(node, m);

  assert.equal(at(0), 0);
  assert.equal(at(m.careerStartNode - 0.6), 0);
  assert.equal(at(m.careerStartNode), 1);
  assert.equal(at(m.chapterSystemsNode), 1);
  assert.equal(at(m.systemsStartNode), 2);
  assert.equal(at(m.galleryStartNode), 3);
  assert.equal(at(m.virtualChapterContactNode - 0.6), 3);
  assert.equal(at(m.virtualLastNode), 4);
});

test("dock marks the current section and offers the text version on touch devices", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  const shell = await read("src/styles/shell.css");

  assert.match(portfolio, /:aria-current="currentSection === \d \? 'location' : undefined"/);
  assert.match(portfolio, /narrativeRuntime\.subscribe/);
  assert.match(portfolio, /<button[^>]*@click="enterTextMode"[^>]*>[\s\S]*Text version/);
  assert.match(shell, /\.ref-index button\[aria-current="location"\]/);
  assert.match(shell, /repeat\(5, var\(--dock-w\)\) auto auto/);
  assert.match(portfolio, /:style="\{ '--dock-i': currentSection \}"/);
});

test("text version carries the full system, role and stack content", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  const fallback = portfolio.slice(portfolio.indexOf('<section id="ref-fallback"'));

  assert.match(fallback, /item\.detail/);
  assert.match(fallback, /item\.outcome/);
  assert.match(fallback, /item\.stack/);
  assert.match(fallback, /item\.focus/);
});

test("WebGL stage stops rendering while its scene is not displayed", async () => {
  const graphics = await read("src/graphics/stageGraphics.ts");

  assert.match(graphics, /getClientRects\(\)\.length === 0/);
});
