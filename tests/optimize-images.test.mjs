import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { slugify } from "../scripts/optimize-images.mjs";

const size = (file) => execFileSync("magick", ["identify", "-format", "%wx%h %m", file]).toString();

test("file names become safe lowercase slugs", () => {
  assert.equal(slugify("Mi Foto Ñandú (1).PNG"), "mi-foto-nandu-1");
  assert.equal(slugify("../../etc/passwd.png"), "passwd");
  assert.equal(slugify("$$$.png"), "image");
});

test("big images shrink to 2048 px, small ones are not upscaled, originals stay", () => {
  const dir = mkdtempSync(join(tmpdir(), "optimize-"));
  const inDir = join(dir, "in");
  const outDir = join(dir, "out");
  try {
    execFileSync("mkdir", [inDir]);
    execFileSync("magick", ["-size", "3000x1500", "plasma:fractal", join(inDir, "Big Photo.PNG")]);
    execFileSync("magick", ["-size", "400x200", "xc:red", join(inDir, "small.png")]);

    execFileSync("node", ["scripts/optimize-images.mjs", "--in", inDir, "--out", outDir]);

    assert.deepEqual(readdirSync(outDir).sort(), ["big-photo.webp", "small.webp"]);
    assert.equal(size(join(outDir, "big-photo.webp")), "2048x1024 WEBP");
    assert.equal(size(join(outDir, "small.webp")), "400x200 WEBP");
    assert.ok(existsSync(join(inDir, "Big Photo.PNG")) && existsSync(join(inDir, "small.png")));

    writeFileSync(join(inDir, "broken.png"), "not an image");
    const broken = spawnSync("node", ["scripts/optimize-images.mjs", "--in", inDir, "--out", outDir]);
    assert.equal(broken.status, 1, "a corrupt file fails the run");
    assert.match(broken.stdout.toString(), /FAIL\s+broken\.png/);
    assert.ok(existsSync(join(inDir, "broken.png")) && !readdirSync(outDir).some((f) => f.includes("tmp") || f.startsWith("broken")));

    rmSync(join(inDir, "broken.png"));
    const again = execFileSync("node", ["scripts/optimize-images.mjs", "--in", inDir, "--out", outDir]).toString();
    assert.match(again, /skip/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
