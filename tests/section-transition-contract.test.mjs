import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

const read = (path) => readFile(resolve(process.cwd(), path), "utf8");

test("the transition carries the destination label and moves with the direction", async () => {
  const transition = await read("src/experiences/section-transition.ts");
  const scroll = await read("src/experiences/scroll.ts");

  assert.match(transition, /translateY\(\$\{100 \* dir\}%\)/);
  assert.match(transition, /\$\{-100 \* dir\}%/);
  assert.match(transition, /title\.textContent = label\?\.title/);
  assert.match(scroll, /sectionLabel\(button\)/);
  assert.match(scroll, /querySelector\("strong"\)/);
});

test("input is blocked only while the old section is covered", async () => {
  const transition = await read("src/experiences/section-transition.ts");
  const scroll = await read("src/experiences/scroll.ts");
  const css = await read("src/experiences/continuity.css");

  assert.match(transition, /"is-section-transitioning", "is-section-covering"/);
  // Released after the commit, before the plate uncovers the new section.
  assert.match(transition, /commitOnce\(\)[\s\S]*?COMMIT_HOLD_SECONDS[\s\S]*?remove\("is-section-covering"\)[\s\S]*?\$\{-100 \* dir\}%/);
  assert.match(scroll, /classList\.contains\("is-section-covering"\)/);
  assert.doesNotMatch(scroll, /classList\.contains\("is-section-transitioning"\)/);
  assert.match(css, /html\.is-section-covering \.ref-navigation-transition\s*\{[^}]*pointer-events:\s*auto/);
  assert.doesNotMatch(css, /\.ref-navigation-transition\.is-active\s*\{[^}]*pointer-events/);
});

test("a second request during a transition still navigates", async () => {
  const transition = await read("src/experiences/section-transition.ts");
  assert.match(transition, /if \(pendingCommit\) pendingCommit = commit;\s*else commit\(\);/);
});

test("the plate uses the site's tokens, not new colours or fonts", async () => {
  const css = await read("src/experiences/continuity.css");
  const plate = css.slice(css.indexOf(".ref-nav-plate {"), css.indexOf("html.is-section-transitioning {"));

  assert.match(plate, /var\(--color-paper\)/);
  assert.match(plate, /var\(--color-accent\)/);
  assert.match(plate, /var\(--font-title\)/);
  assert.doesNotMatch(plate, /#[0-9a-f]{3,6}\b/i);
});

test("a menu jump teleports the springs of Trajectory and Systems instead of sweeping every entry", async () => {
  for (const file of ["src/experiences/systems.ts", "src/experiences/trajectory.ts"]) {
    const source = await read(file);
    assert.match(
      source,
      /classList\.contains\("is-section-covering"\)[\s\S]{0,200}driveVelocity = 0[\s\S]{0,200}velocity: 0/,
      file,
    );
  }
});

test("trajectory parallax: one in-phase, no-bounce motion language", async () => {
  const source = await readFile(resolve(process.cwd(), "src/experiences/trajectory.ts"), "utf8");
  const config = source.match(/const PARALLAX_CONFIG[\s\S]*?\n\};/)?.[0] ?? "";
  const layers = [...config.matchAll(/(\w+): \{ frequency: ([\d.]+), damping: ([\d.]+), lead: (-?[\d.]+)/g)];

  assert.equal(layers.length, 7);
  for (const [, name, frequency, damping, lead] of layers) {
    assert.equal(Number(damping), 1, `${name} is critically damped: no overshoot`);
    assert.ok(Math.abs(Number(lead)) <= 0.012, `${name} lead stays small so layers stay in phase`);
    assert.ok(Number(frequency) >= 1.5 && Number(frequency) <= 3.2, `${name} frequency stays in the shared band`);
  }
  // Outgoing role fades before the incoming one rises.
  assert.match(source, /smoother\(clamp01\(\(0\.66 - distance\) \/ 0\.42\)\)/);
});

test("trajectory frames are compositor-only: inline translate/opacity, no repaint or layout inputs", async () => {
  const ts = await readFile(resolve(process.cwd(), "src/experiences/trajectory.ts"), "utf8");
  const css = await readFile(resolve(process.cwd(), "src/experiences/trajectory.css"), "utf8");
  const rail = await readFile(resolve(process.cwd(), "src/components/narrative/narrative-progress-rail.css"), "utf8");
  const scroll = await readFile(resolve(process.cwd(), "src/experiences/scroll.ts"), "utf8");

  // Layers are animated through their own translate/opacity, not through custom properties that feed calc().
  assert.match(ts, /layer\.role\.style\.translate = /);
  assert.match(ts, /layer\.tags\.style\.opacity = /);
  assert.doesNotMatch(css, /--entry-focus|--role-y|--summary-y|--tags-y|--context-y|--eyebrow-y/);
  assert.doesNotMatch(ts, /--entry-focus|--role-y|--entry-offset/);
  // The only per-entry custom property does not inherit, so it restyles one element.
  assert.match(css, /@property --entry-x\s*\{[^}]*inherits:\s*false/);
  // Fully faded entries are skipped and the timeline progress lives on the rail, not on the stage.
  assert.match(ts, /if \(presence <= 0\.001\)/);
  assert.match(ts, /axis\.style\.setProperty\("--trajectory-timeline-progress"/);
  assert.doesNotMatch(ts, /stage\.style\.setProperty\("--trajectory-timeline-progress"/);
  // Progress bars scale instead of resizing (no layout per frame).
  assert.match(rail, /\.narrative-progress-rail__progress\s*\{[^}]*transform:\s*scaleY\(var\(--rail-progress\)\)/);
  assert.doesNotMatch(rail, /height:\s*calc\(var\(--rail-progress\)/);
  // Stage crossfade values are written only when they change; the dead progress variables are gone.
  assert.match(scroll, /const setStageVar = /);
  assert.doesNotMatch(scroll, /scroll-director-progress/);
});
