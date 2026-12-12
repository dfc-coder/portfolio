import assert from "node:assert/strict";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";

const projects = await readSource("src/experiences/systems-projects.ts");
const trajectory = await readSource("src/experiences/trajectory-data.ts");
const content = await readSource("src/i18n/content.ts");
const ui = await readSource("src/i18n/ui.ts");
const lang = await readSource("src/i18n/lang.ts");

const ids = (source) => [...source.matchAll(/^\s+id: "(\d\d)"/gm)].map((match) => match[1]);

test("every system and every role has Spanish prose, matching the English data", () => {
  assert.deepEqual([...content.matchAll(/^  "(\d\d)": \{/gm)].map((match) => match[1]).sort(), ids(projects).sort());
  const fields = ["code", "field", "title", "premise", "detail", "outcome"];
  for (const field of fields) {
    assert.equal(
      (content.match(new RegExp(`^\\s+${field}:\\s`, "gm")) ?? []).length,
      ids(projects).length,
      `Spanish ${field} for each system`,
    );
  }
  assert.equal((content.match(/^\s+period: "/gm) ?? []).length, (trajectory.match(/^\s+period: "/gm) ?? []).length);
});

test("the language is a ref read from the saved or browser choice, and switching is in place", () => {
  assert.match(lang, /localStorage\.getItem\(STORAGE_KEY\)/);
  assert.match(lang, /navigator\.language\?\.toLowerCase\(\)\.startsWith\("es"\)/);
  assert.match(lang, /export const lang = ref<Lang>\(detect\(\)\)/);
  // No reload and no remount: the swap runs inside a View Transition when there is one.
  assert.doesNotMatch(lang, /location\.reload/);
  assert.match(lang, /document\.startViewTransition\(apply\)/);
  assert.match(lang, /prefers-reduced-motion: reduce/);
  // ui and the localized content follow `lang` synchronously, inside the switch itself.
  assert.match(ui, /export const ui = shallowReactive<UiCopy>\(\{ \.\.\.copy\[lang\.value\] \}\)/);
  assert.match(ui, /watch\(lang, \(next\) => Object\.assign\(ui, copy\[next\]\), \{ flush: "sync" \}\)/);
  assert.match(content, /shallowReactive<SystemProject\[\]>/);
  assert.match(content, /flush: "sync"/);
});

test("copy stays honest to the CV and the READMEs", () => {
  const prose = projects + trajectory + ui;
  // The CV lists no RAG, onboarding or incident figures for FK Tech.
  const fkTech = trajectory.slice(trajectory.indexOf('company: "FK Tech'));
  assert.doesNotMatch(fkTech, /RAG|onboarding|incidents|measurable/i);
  assert.match(fkTech, /Node\.js/);
  assert.match(fkTech, /C services/);
  // "Shipped" promised more than every system can show; the header counts public code instead.
  assert.doesNotMatch(prose, /shipped|SHIPPED/);
  assert.match(ui, /WITH PUBLIC CODE/);
  // The evidence line states facts, not adjectives.
  assert.doesNotMatch(projects, /Private by design|Faster discovery/);
});

test("one spelling (American English) and one name for each thing", () => {
  const prose = projects + trajectory + ui.slice(0, ui.indexOf("const es: UiCopy"));
  assert.doesNotMatch(prose, /specialis|organis|colour|centre|behaviour|modernis/i);
  assert.doesNotMatch(prose, /NL to SQL|Natural Language to SQL.*NL-to-SQL/);
});

test("system codes follow one AREA—STACK pattern", () => {
  const codes = [...projects.matchAll(/^\s+code: "([^"]+)"/gm)].map((match) => match[1]).filter((code) => code !== "string");
  assert.equal(codes.length, 8);
  for (const code of codes) assert.match(code, /^[A-Z]+—[A-Z]+$/, code);
});

test("every diagram label and technology chip is translated or deliberately kept", async () => {
  const termsSource = await readSource("src/i18n/terms.ts");
  const translated = new Set([...termsSource.matchAll(/^\s+(?:"([^"]+)"|([a-z]+)): "/gm)].map((m) => (m[1] ?? m[2]).toLowerCase()));
  const keepBlock = termsSource.slice(termsSource.indexOf("export const KEEP"));
  const kept = new Set([...keepBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase()));

  const labels = [...projects.matchAll(/label:\s*"([^"]+)"/g)].map((m) => m[1]);
  const chips = [...projects.matchAll(/stack:\s*\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
  const missing = [...new Set([...labels, ...chips])].filter((text) => !translated.has(text.toLowerCase()) && !kept.has(text.toLowerCase()));
  assert.deepEqual(missing, [], "add these to TERMS_ES or KEEP in src/i18n/terms.ts");
  // A term is either translated or kept, never both.
  assert.deepEqual([...kept].filter((text) => translated.has(text)), []);
});

test("the gallery has Spanish copy for every artwork, and the card, viewer and text version follow the language", async () => {
  const gallerySource = await readSource("src/experiences/gallery.ts");
  const galleryEs = await readSource("src/i18n/gallery-es.ts");
  const count = (source, field) => (source.match(new RegExp(`^\\s+${field}:`, "gm")) ?? []).length;
  for (const field of ["title", "type", "description", "alt"]) {
    assert.equal(count(galleryEs, field), count(gallerySource.slice(gallerySource.indexOf("export const galleryItems")), field), `Spanish ${field} per artwork`);
  }
  assert.match(content, /export const localizedGallery = shallowReactive/);
  // The viewer and card labels are written by hand, so they re-sync on every switch.
  assert.match(gallerySource, /const syncCopy = \(\) =>/);
  assert.match(gallerySource, /watch\(\s*lang,/);
  const galleryScene = await readSource("src/components/narrative/GalleryScene.vue");
  const textPortfolio = await readSource("src/components/TextPortfolio.vue");
  assert.match(galleryScene, /localizedGallery as artworks/);
  assert.match(textPortfolio, /localizedGallery as artworks/);
});
