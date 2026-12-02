import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

const root = process.cwd();
const read = (path) => readFile(resolve(root, path), "utf8");

test("Cyd-inspired home uses the real portfolio content and accessible section navigation", async () => {
  const app = await read("src/App.vue");
  const page = await read("src/components/CydInspiredPortfolio.vue");
  const document = await read("index.html");

  assert.match(app, /CydInspiredPortfolio/);
  assert.match(document, /<html lang="en">/);
  assert.match(document, /name="theme-color" content="#FFF5F0"/);
  assert.equal((page.match(/<h1\b/g) ?? []).length, 1);
  for (const id of ["intro", "work", "trajectory", "systems", "agent"]) {
    assert.match(page, new RegExp(`id="${id}"`));
    assert.match(page, new RegExp(`href="#${id}"`));
  }
  assert.match(page, /galleryItems/);
  assert.match(page, /experiences/);
  assert.match(page, /systemsProjects/);
  assert.match(page, /<AgentOS\s*\/>/);
  assert.doesNotMatch(page, /mailto:|href="https?:\/\//);
});

test("new home keeps the three-color direction and has a reduced-motion path", async () => {
  const styles = await read("src/styles/cyd-inspired-home.css");
  const main = await read("src/main.ts");

  assert.match(styles, /--cyd-paper:\s*#fff5f0/i);
  assert.match(styles, /--cyd-ink:\s*#111111/i);
  assert.match(styles, /--cyd-coral:\s*#d9533f/i);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
  assert.match(main, /cyd-inspired-home\.css/);
});

test("agent is a chat surface, not a decorative orb", async () => {
  const agent = await read("src/components/agent/AgentOS.vue");

  assert.match(agent, /useAgentRuntime/);
  assert.match(agent, /agent-lane/);
  assert.match(agent, /agent-ask/);
  assert.doesNotMatch(agent, /agent-presence|agent-core|pulseAgentVisual|setAgentVisualPhase/);
});
