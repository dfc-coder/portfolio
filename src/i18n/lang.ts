export type Lang = "en" | "es";

const STORAGE_KEY = "portfolio-lang";

// A saved choice wins; otherwise follow the browser. Anything that is not Spanish reads English.
const detect = (): Lang => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "es") return saved;
  } catch {
    // Storage can be blocked; fall through to the browser language.
  }
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("es")
    ? "es"
    : "en";
};

export const lang: Lang = detect();

// The page is built once from `lang` (GSAP splits and measures the text), so switching reloads it.
export const switchLang = (next: Lang) => {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Without storage the choice only lasts for this load; the reload below still applies it.
  }
  location.reload();
};
