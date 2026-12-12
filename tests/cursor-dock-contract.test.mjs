import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { readSource } from "./helpers/read-source.mjs";

const read = readSource;

test("the cursor is a few elements animated with Motion springs", async () => {
  const cursor = await read("src/experiences/cursor.ts");
  const pkg = JSON.parse(await read("package.json"));

  assert.ok(pkg.dependencies.motion, "motion is a dependency");
  assert.match(cursor, /from "motion"/);
  assert.match(cursor, /type: "spring"/);
  assert.match(cursor, /styleEffect\(arrow,/);
  assert.match(cursor, /styleEffect\(pill,/);
  assert.doesNotMatch(cursor, /gsap/);
  // An arrow, a dock highlight pill and a text chip; nothing else follows the pointer.
  assert.equal((cursor.match(/createElement\("div"\)/g) ?? []).length, 3);
  assert.match(cursor, /ARROW_PATH/);
});

test("accessibility: the OS pointer stays for everyone who needs it", async () => {
  const cursor = await read("src/experiences/cursor.ts");
  const css = await read("src/experiences/continuity.css");

  // Reduced motion, more contrast and forced colours never get the custom cursor.
  assert.match(cursor, /prefers-reduced-motion: reduce\), \(prefers-contrast: more\), \(forced-colors: active\)/);
  assert.match(cursor, /fine\.addEventListener\("change"/);
  // The native pointer is hidden by a class that only exists while the custom one is on screen.
  assert.match(cursor, /const show = [\s\S]*?setNativePointerHidden\(on\)/);
  assert.match(css, /html\.has-custom-cursor :not\(\.is-text-mode, \.is-text-mode \*\)\s*\{\s*cursor:\s*none !important/);
  assert.doesNotMatch(css, /\.ref-portfolio\.has-cursor/);
  // Only a mouse drives it; touch and pen keep their own affordances.
  assert.match(cursor, /pointerType !== "mouse"/);
  // Cleanup restores the pointer.
  assert.match(cursor, /detachChip\(\);\s*setNativePointerHidden\(false\)/);
});

test("accessibility: visible on any backdrop, hotspot never delayed, never blended", async () => {
  const cursor = await read("src/experiences/cursor.ts");
  const css = await read("src/experiences/continuity.css");
  const rule = css.match(/\.ref-cursor\s*\{[^}]*\}/)?.[0] ?? "";
  const path = css.match(/\.ref-cursor__arrow path\s*\{[^}]*\}/)?.[0] ?? "";

  // Paper fill with an ink outline separates from dark and light backdrops alike.
  assert.match(path, /stroke:\s*var\(--color-ink\)/);
  assert.doesNotMatch(css, /mix-blend-mode/);
  // Above the section-transition plate, so the pointer never disappears while it covers the screen.
  const z = Number(rule.match(/z-index:\s*(\d+)/)?.[1]);
  const plateZ = Number(css.match(/\.ref-navigation-transition\s*\{[^}]*z-index:\s*(\d+)/)?.[1]);
  assert.ok(z > plateZ, `cursor z-index ${z} must exceed plate ${plateZ}`);
  assert.doesNotMatch(css, /is-section-covering \.ref-cursor/);
  // The arrow tip is set on the pointer, not eased.
  assert.match(cursor, /x\.jump\(px\);\s*y\.jump\(py\);/);
  assert.match(css, /\.ref-cursor\s*\{[^}]*transform-origin:\s*1\.25px 1\.25px/);
  // The text version keeps the OS pointer.
  assert.match(cursor, /NATIVE_ZONE = "\.is-text-mode"/);
});

test("over a dock bubble the cursor morphs into a pill sized to that bubble", async () => {
  const cursor = await read("src/experiences/cursor.ts");

  assert.match(cursor, /DOCK = "\.ref-index"/);
  assert.match(cursor, /DOCK_BUBBLE = `\$\{DOCK\} button`/);
  assert.match(cursor, /rect\.width \+ DOCK_INSET \* 2/);
  assert.match(cursor, /animate\(pillR, h \/ 2/);
  // Dead zones in the dock resolve to the nearest bubble instead of dropping the pill.
  assert.match(cursor, /const bubbleAt = /);
  assert.match(cursor, /closest<HTMLElement>\(DOCK\)/);
  // Scrolling under a resting pointer re-resolves what is under it.
  assert.match(cursor, /document\.elementFromPoint\(px, py\)/);
});

test("over anything clickable the arrow becomes a Mickey-style glove with the same hotspot", async () => {
  const cursor = await read("src/experiences/cursor.ts");
  const css = await read("src/experiences/continuity.css");

  assert.match(cursor, /GLOVE_PATH/);
  assert.match(cursor, /const INTERACTIVE = [^;]*a, button/);
  // Dock bubbles are buttons, so the glove shows there too.
  assert.match(cursor, /const pointing = interactive \|\| bubble !== null/);
  assert.match(cursor, /animate\(gloveGlyph, \{ opacity: pointing \? 1 : 0/);
  assert.match(cursor, /animate\(arrowGlyph, \{ opacity: pointing \? 0 : 1/);
  // Fingertip (11, 1.5) is moved onto the arrow's tip (1.25, 1.25).
  assert.match(css, /\.ref-cursor__glove\s*\{[^}]*left:\s*-14\.15px;[^}]*top:\s*-\.85px/);
  // White glove, ink outline, accent cuff.
  assert.match(css, /\.ref-cursor__glove \.body\s*\{[^}]*fill:\s*var\(--color-paper\)/);
  assert.match(css, /\.ref-cursor__glove \.cuff\s*\{[^}]*fill:\s*var\(--color-accent\)/);
});

test("a text chip next to the glove names the action or the artwork, from data-cursor", async () => {
  const cursor = await read("src/experiences/cursor.ts");
  const css = await read("src/experiences/continuity.css");
  const gallery = await read("src/experiences/gallery.ts");
  const portfolio = await read("src/components/narrative/GalleryScene.vue");
  const contact = await read("src/components/narrative/ContactScene.vue");
  const systems = await read("src/components/narrative/SystemsScene.vue");

  assert.match(cursor, /closest<HTMLElement>\("\[data-cursor\]"\)\?\.dataset\.cursor/);
  assert.match(cursor, /styleEffect\(chip,/);
  // Sits under the glove; goes above the fingertip instead of leaving the viewport.
  assert.match(cursor, /const ty = flip \? py - h - 14 : py \+ CHIP\.dy/);
  assert.match(cursor, /innerHeight - CHIP\.edge/);
  // Decorative like the rest of the cursor, and gone for the same visitors.
  assert.match(cursor, /chip\.setAttribute\("aria-hidden", "true"\)/);
  assert.match(css, /\.ref-cursor-chip\s*\{[^}]*text-transform:\s*uppercase/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.ref-cursor-chip/s);

  assert.match(portfolio, /:data-cursor="artwork\.title"/);
  assert.match(contact, /data-cursor="Email me"/);
  assert.match(contact, /data-cursor="View GitHub"/);
  assert.match(systems, /data-cursor="View code"/);
  assert.match(gallery, /closeButton\.dataset\.cursor = ui\.gallery\.closeCue/);
  assert.match(await readSource("src/i18n/ui.ts"), /closeCue: "Close"/);
});

test("the Kempo artwork is spelled with an O everywhere", async () => {
  const gallery = await read("src/experiences/gallery.ts");

  assert.match(gallery, /src: "\/studio\/kempo\.webp"[\s\S]*?title: "Kempo"/);
  assert.doesNotMatch(gallery, /kempu/i);
});

test("gallery names show in the cursor chip on hover; the on-image label is keyboard-only", async () => {
  const css = await read("src/experiences/gallery.css");

  assert.doesNotMatch(css, /\.ref-art-card:hover \.ref-art-card__label/);
  assert.match(css, /\.ref-art-card:focus-visible \.ref-art-card__label/);
  assert.match(css, /\.ref-art-card\.is-key-active \.ref-art-card__label/);
});
