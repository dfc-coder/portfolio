import assert from "node:assert/strict";
import { access, readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";

const root = process.cwd();
const read = readSource;
const absent = (path) => assert.rejects(access(resolve(root, path)));

const sourceFiles = async (dir) => {
  const entries = await readdir(resolve(root, dir), { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory() ? sourceFiles(join(dir, entry.name)) : [join(dir, entry.name)],
    ),
  );
  return nested.flat();
};

test("the portfolio ships no conversational agent", async () => {
  await absent("src/components/agent");
  await absent("tests/agent-session-contract.test.mjs");

  const forbidden = /AgentOS|useAgentRuntime|businessAgentProvider|VITE_AGENT_API_URL|AgentVisual|agentScene|ref-scene--agent|data-chapter="agent"/;
  const files = (await sourceFiles("src")).filter((file) => !/cyd|Cyd/.test(file));
  await absent(".env.example");
  for (const file of files) {
    assert.doesNotMatch(await read(file), forbidden, `${file} still references the agent`);
  }
});

test("final scene is a contact closing built from the CV, with real destinations only", async () => {
  const data = await read("src/experiences/contact-data.ts");
  const contact = await read("src/components/narrative/ContactScene.vue");
  const portfolio = await read("src/components/PortfolioExperience.vue");

  assert.match(data, /email: "diegocanomera@gmail\.com"/);
  assert.match(data, /github: "https:\/\/github\.com\/dfc-coder"/);
  assert.doesNotMatch(`${data}${contact}`, /repos|CODE/, "repositories live in Systems, not Contact");
  assert.doesNotMatch(`${data}${contact}`, /tel:|\+54|linkedin/i, "phone and unverified profiles stay out of the page");

  assert.match(portfolio, /<ContactScene\s*\/>/);
  assert.match(contact, /<h2 class="ref-marker">[\s\S]*05[\s\S]*CONTACT/);
  assert.match(contact, /mailto:\$\{contact\.email\}/);
  assert.equal((contact.match(/target="_blank"/g) ?? []).length, (contact.match(/rel="noopener noreferrer"/g) ?? []).length);
  assert.match(portfolio, /<strong>Contact<\/strong>/);
  assert.doesNotMatch(portfolio, /<strong>Agent<\/strong>/);
});

test("contact links are reachable by keyboard only while their scene is active", async () => {
  const scroll = await read("src/experiences/scroll.css");
  const runtime = await read("src/experiences/narrative-runtime.ts");

  assert.match(runtime, /"contact"/);
  assert.doesNotMatch(runtime, /"agent"/);
  assert.match(scroll, /\.ref-stage:not\(\[data-scene="contact"\]\) \.ref-scene--contact\s*\{[^}]*visibility:\s*hidden/s);
});

test("accessible fallback index also offers the contact destinations", async () => {
  const portfolio = await read("src/components/PortfolioExperience.vue");
  const fallback = portfolio.slice(portfolio.indexOf('<section id="ref-fallback"'));

  assert.match(fallback, /<h2>Contact<\/h2>/);
  assert.match(fallback, /mailto:\$\{contact\.email\}/);
});

test("repositories are linked from the system they belong to", async () => {
  const projects = await read("src/experiences/systems-projects.ts");
  const scene = await read("src/components/narrative/SystemsScene.vue");

  for (const [title, repo] of [["Basset Hunt", "basset-hunt"], ["Dou", "dou"], ["PocketTrace", "pockettrace"], ["Xarlatan", "xarlatan"]]) {
    const block = projects.slice(projects.indexOf(`title: "${title}"`));
    assert.match(block.slice(0, block.indexOf("graph:")), new RegExp(`repo: "https://github\\.com/dfc-coder/${repo}"`));
  }
  assert.equal((projects.match(/^\s+repo: "/gm) ?? []).length, 4, "only systems the CV links to a repository get one");
  assert.match(scene, /v-if="project\.repo"/);
  assert.match(scene, /rel="noopener noreferrer"\s+target="_blank"/);
});
