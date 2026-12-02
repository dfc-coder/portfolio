import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import ts from "typescript";

// Templates take their words from src/i18n/ui.ts. Contract tests assert on the English wording, so
// `{{ ui.a.b }}` and `:attr="ui.a.b"` are replaced with the English copy before matching.
const loadEnglishUi = async () => {
  const source = (await readFile(resolve(process.cwd(), "src/i18n/ui.ts"), "utf8"))
    .replace(/import \{ shallowReactive, watch \} from "vue";/, "const shallowReactive = (value) => value; const watch = () => {};")
    .replace(
      /import \{ lang, type Lang \} from "\.\/lang";/,
      'const lang = { value: "en" }; type Lang = "en" | "es";',
    );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  });
  return (await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`)).ui;
};

export const ui = await loadEnglishUi();

const lookup = (path) => path.split(".").reduce((value, key) => value?.[key], ui);

export const withEnglishCopy = (source) =>
  source
    .replace(/:([\w-]+)="ui\.([\w.]+)"/g, (whole, attr, path) =>
      typeof lookup(path) === "string" ? `${attr}="${lookup(path)}"` : whole,
    )
    .replace(/\{\{\s*ui\.([\w.]+)\s*\}\}/g, (whole, path) =>
      typeof lookup(path) === "string" ? lookup(path) : whole,
    );

export const readSource = async (path) => {
  const source = await readFile(resolve(process.cwd(), path), "utf8");
  return path.endsWith(".vue") ? withEnglishCopy(source) : source;
};
