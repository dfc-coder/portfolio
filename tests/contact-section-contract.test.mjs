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
  const fallback = await read("src/components/TextPortfolio.vue");
  const navigation = await read("src/components/PortfolioNavigation.vue");

  assert.match(data, /email: "diegocanomera@gmail\.com"/);
  assert.match(data, /github: "https:\/\/github\.com\/dfc-coder"/);
  assert.match(data, /linkedin: "https:\/\/www\.linkedin\.com\/in\/software-engineer-diegocano\//);
  assert.doesNotMatch(`${data}${contact}`, /repos|CODE/, "repositories live in Systems, not Contact");
  assert.doesNotMatch(`${data}${contact}`, /tel:|\+54/i, "phone stays out of the page");

  assert.match(portfolio, /<ContactScene\s*\/>/);
  assert.match(contact, /<h2 class="ref-marker">[\s\S]*05[\s\S]*CONTACT/);
  assert.match(contact, /mailto:\$\{contact\.email\}/);
  assert.equal((contact.match(/target="_blank"/g) ?? []).length, (contact.match(/rel="noopener noreferrer"/g) ?? []).length);
  assert.match(contact, /:href="contact\.linkedin"/);
  assert.match(contact, /<span>LINKEDIN<\/span>/);
  assert.match(fallback, /:href="contact\.linkedin"/);
  assert.match(contact, /href="\/downloads\/diego-cano-cv\.pdf"/);
  assert.match(contact, /download="Diego-Fernando-Cano-CV\.pdf"/);
  assert.match(contact, /Download CV \(PDF\)/);
  const copy = await read("src/i18n/ui.ts");
  assert.match(copy, /downloadCv: "Download CV \(PDF\)"/);
  assert.match(copy, /downloadCv: "Descargar CV \(PDF\)"/);
  assert.match(await read("netlify.toml"), /Content-Disposition\s*=\s*'attachment; filename="Diego-Fernando-Cano-CV\.pdf"'/);
  const styles = await read("src/components/narrative/contact-scene.css");
  assert.match(styles, /\.contact-scene__list a\.contact-scene__download\s*\{[^}]*border-radius:\s*999px/s);
  assert.match(styles, /\.contact-scene__list a\.contact-scene__download:hover\s*\{[^}]*border-color:\s*var\(--color-accent\)/s);
  assert.match(styles, /\.contact-scene__list a\.contact-scene__download:hover\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--color-accent\) 18%, transparent\)/s);
  assert.match(styles, /\.contact-scene__list a\.contact-scene__download:hover\s*\{[^}]*box-shadow:[\s\S]*var\(--color-accent\) 28%, transparent/s);
  await access(resolve(root, "public/downloads/diego-cano-cv.pdf"));
  assert.match(navigation, /<strong>Contact<\/strong>/);
  assert.doesNotMatch(navigation, /<strong>Agent<\/strong>/);
});

test("contact links are reachable by keyboard only while their scene is active", async () => {
  const scroll = await read("src/experiences/scroll.css");
  const runtime = await read("src/experiences/narrative-runtime.ts");

  assert.match(runtime, /"contact"/);
  assert.doesNotMatch(runtime, /"agent"/);
  assert.match(scroll, /\.ref-stage:not\(\[data-scene="contact"\]\) \.ref-scene--contact\s*\{[^}]*visibility:\s*hidden/s);
});

test("accessible fallback index also offers the contact destinations", async () => {
  const fallback = await read("src/components/TextPortfolio.vue");

  assert.match(fallback, /<h2>Contact<\/h2>/);
  assert.match(fallback, /mailto:\$\{contact\.email\}/);
  assert.match(fallback, /:href="contact\.linkedin"/);
  assert.match(fallback, /href="\/downloads\/diego-cano-cv\.pdf"/);
  assert.match(fallback, /download="Diego-Fernando-Cano-CV\.pdf"/);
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
