// Optimises gallery images with ImageMagick: max 2048 px on the long side (never upscaled), WebP q82,
// metadata stripped (EXIF/GPS), alpha kept.
//   pnpm optimize:images             design/inbox/*  ->  public/studio/*.webp   (inbox is never modified)
//   pnpm optimize:images --migrate   public/studio/* -> .webp in place, rewrites src/experiences/gallery.ts
//   --in <dir> --out <dir>           override the folders (used by the tests)
// Needs `magick` on PATH. It is run without a shell, so file names cannot inject commands.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const MAX_SIDE = 2048;
export const QUALITY = 82;
const INPUT_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export const slugify = (name) =>
  basename(name, extname(name))
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "image";

export const isImage = (file) => INPUT_EXTENSIONS.has(extname(file).toLowerCase());

export function optimize(source, target) {
  const tmp = `${target}.tmp.webp`;
  execFileSync("magick", [
    source,
    "-auto-orient",
    "-resize", `${MAX_SIDE}x${MAX_SIDE}>`,
    "-strip",
    "-define", "webp:method=6",
    "-quality", String(QUALITY),
    tmp,
  ]);
  renameSync(tmp, target);
  return statSync(target).size;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

function run({ inDir, outDir, migrate, galleryFile }) {
  mkdirSync(inDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  const files = readdirSync(inDir).filter((file) => isImage(file) && statSync(join(inDir, file)).isFile());
  if (!files.length) return console.log(`No images in ${inDir}`);

  let gallery = migrate ? readFileSync(galleryFile, "utf8") : "";
  const done = [];
  const failed = [];
  let before = 0;
  let after = 0;

  for (const file of files) {
    const source = join(inDir, file);
    const isWebp = extname(file).toLowerCase() === ".webp";
    // Migration leaves existing WebP files alone: re-encoding a lossy file only degrades it.
    if (migrate && isWebp) continue;

    const name = `${migrate ? basename(file, extname(file)) : slugify(file)}.webp`;
    const target = join(outDir, name);
    if (!migrate && existsSync(target)) {
      console.log(`skip   ${file} -> ${name} already exists (delete it to redo)`);
      continue;
    }

    const original = statSync(source).size;
    let optimized;
    try {
      optimized = optimize(source, target);
    } catch (error) {
      // A corrupt file must not stop the rest, and its original is never touched.
      if (error.code === "ENOENT") throw error;
      if (existsSync(`${target}.tmp.webp`)) unlinkSync(`${target}.tmp.webp`);
      failed.push(file);
      console.log(`FAIL   ${file} (unreadable or corrupt, left as is)`);
      continue;
    }
    if (migrate && optimized >= original) {
      unlinkSync(target);
      console.log(`keep   ${file} (WebP is not smaller)`);
      continue;
    }

    before += original;
    after += optimized;
    done.push(name);
    console.log(`ok     ${file}  ${kb(original)} -> ${name}  ${kb(optimized)}`);

    if (migrate) {
      gallery = gallery.replaceAll(`"/studio/${file}"`, `"/studio/${name}"`);
      unlinkSync(source);
    }
  }

  if (migrate) writeFileSync(galleryFile, gallery);
  if (failed.length) process.exitCode = 1;
  if (!done.length) return;
  console.log(`\n${done.length} image(s): ${kb(before)} -> ${kb(after)} (-${Math.round((1 - after / before) * 100)}%)`);

  if (!migrate) {
    console.log("\nPaste into galleryItems (src/experiences/gallery.ts) and fill in the text:\n");
    for (const name of done) {
      console.log(`  {\n    src: "/studio/${name}",\n    title: "TODO",\n    type: "TODO",\n    description: "TODO",\n    alt: "TODO",\n  },`);
    }
    console.log("\nAdd the Spanish copy in src/i18n/gallery-es.ts too.");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const option = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const root = resolve(fileURLToPath(import.meta.url), "../..");
  const migrate = args.includes("--migrate");
  const studio = join(root, "public/studio");
  try {
    run({
      inDir: resolve(option("--in") ?? (migrate ? studio : join(root, "design/inbox"))),
      outDir: resolve(option("--out") ?? studio),
      migrate,
      galleryFile: join(root, "src/experiences/gallery.ts"),
    });
  } catch (error) {
    console.error(error.code === "ENOENT" ? "ImageMagick (`magick`) is not installed or not on PATH." : error.message);
    process.exit(1);
  }
}
