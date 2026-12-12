import { nextTick, ref } from "vue";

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

export const lang = ref<Lang>(detect());

/**
 * Switches the language in place: no reload, no remount. `ui` and the localized content follow `lang`
 * synchronously (see ui.ts / content.ts), Vue then rewrites only the text nodes that changed, and the
 * Motion layers, the WebGL stage and the scroll position are never touched.
 *
 * The swap runs inside a View Transition when the browser has one, so the old and the new text
 * cross-fade instead of cutting. Without it, or with reduced motion, it is an instant swap.
 */
export const switchLang = (next: Lang) => {
  if (next === lang.value) return;

  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Without storage the choice only lasts for this visit.
  }

  const apply = async () => {
    lang.value = next;
    await nextTick();
  };

  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    void apply();
    return;
  }

  document.startViewTransition(apply);
};
