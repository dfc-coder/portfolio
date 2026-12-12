import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";

const read = readSource;

test("section dock is always reachable: a labelled nav with no hidden toggle", async () => {
  const portfolio = await read("src/components/PortfolioNavigation.vue");
  const dock = portfolio.match(/<nav class="ref-index"[\s\S]*?<\/nav>/)?.[0] ?? "";

  assert.match(dock, /aria-label="Portfolio sections"/);
  assert.doesNotMatch(portfolio, /ref-index-toggle|menuOpen|:inert=/);
  // Five sections plus the text version, each a real button.
  assert.equal((dock.match(/<button\b/g) ?? []).length, 7); // five sections, text version, language switch
  // Names stay in the DOM when the compact dock hides them visually.
  assert.equal((dock.match(/<strong>/g) ?? []).length, 6); // the language switch has no strong label
});

test("the header carries only the section dock, no brand pill or progress bar", async () => {
  const portfolio = await read("src/components/PortfolioNavigation.vue");
  const header = portfolio.match(/<header class="ref-header">[\s\S]*?<\/header>/)?.[0] ?? "";

  assert.match(header, /<nav class="ref-index"/);
  assert.doesNotMatch(header, /ref-brand|ref-progress/);
});

test("skip link opens a text version that works with and without reduced motion", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  const shell = await read("src/styles/shell.css");
  const scroll = await read("src/experiences/scroll.ts");
  const fallback = await read("src/components/TextPortfolio.vue");

  assert.match(portfolio, /class="ref-skip"[^>]*href="#ref-fallback"[^>]*@click\.prevent="enterTextMode"/);
  assert.match(portfolio, /:class="\{ 'is-text-mode': textMode \}"/);
  assert.match(shell, /\.is-text-mode \.ref-track[\s\S]*display:\s*none/);
  assert.match(shell, /\.is-text-mode \.ref-fallback\s*\{[^}]*display:\s*block/);
  assert.match(shell, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.ref-header[\s\S]*display:\s*none/);
  assert.match(scroll, /is-text-mode/);

  // Visual mode exposes the hero h1 only; text mode swaps the title paragraph for the single h1.
  assert.match(fallback, /<component :is="textMode \? 'h1' : 'p'" class="ref-fallback__title">/);
  assert.equal((fallback.match(/<h1\b/g) ?? []).length, 0);
  assert.match(fallback, /<nav aria-label="Text version sections">/);
  for (const id of ["ref-experience", "ref-systems", "ref-archive", "ref-contact"]) {
    assert.match(fallback, new RegExp(`id="${id}"`));
    assert.match(fallback, new RegExp(`href="#${id}"`));
  }
  assert.match(fallback, /@click="leaveTextMode"/);
});

test("the text version has its own language control with the destination language announced", async () => {
  const fallback = await read("src/components/TextPortfolio.vue");
  const nav = fallback.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
  assert.match(nav, /<button\b[^>]*type="button"[^>]*:lang="otherLang"[^>]*@click="switchLang\(otherLang\)"[^>]*>\s*Español\s*<\/button>/);
});
