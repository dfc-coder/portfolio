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

test("the site reads the saved or browser language once, and switching reloads the page", () => {
  assert.match(lang, /localStorage\.getItem\(STORAGE_KEY\)/);
  assert.match(lang, /navigator\.language\?\.toLowerCase\(\)\.startsWith\("es"\)/);
  assert.match(lang, /location\.reload\(\)/);
  assert.match(ui, /export const ui = copy\[lang\]/);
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
