import { animate, motionValue, stagger } from "motion";
import { quartInOut, quartOut } from "../motion/easing";
import { ui } from "../i18n/ui";

const HERO_SELECTOR = ".ref-scene--hero";
const STRUCTURAL_EASE = quartInOut;
const SETTLE_EASE = quartOut;

const createOpening = () => {
  const opening = document.createElement("div");
  opening.className = "creative-opening";
  opening.setAttribute("aria-hidden", "true");
  opening.innerHTML = `
    <div class="creative-opening__meta">
      <span>${ui.opening.credit}</span>
      <span>${ui.opening.place}</span>
    </div>
    <div class="creative-opening__center">
      <span class="creative-opening__mark">DC</span>
      <i class="creative-opening__rule"></i>
      <span class="creative-opening__label">${ui.opening.label.join("<br>")}</span>
    </div>
    <div class="creative-opening__progress"><i></i></div>
  `;
  document.body.append(opening);
  return opening;
};

const ensureThesisParts = (thesis: HTMLElement) => {
  let copy = thesis.querySelector<HTMLElement>(".ref-hero__thesis-copy");
  let accent = thesis.querySelector<HTMLElement>(".ref-hero__thesis-accent");

  if (!copy) {
    copy = document.createElement("span");
    copy.className = "ref-hero__thesis-copy";
    while (thesis.firstChild) copy.append(thesis.firstChild);
    thesis.append(copy);
  }

  if (!accent) {
    accent = document.createElement("i");
    accent.className = "ref-hero__thesis-accent";
    accent.setAttribute("aria-hidden", "true");
    thesis.prepend(accent);
  }

  return { copy, accent };
};

const lockInput = () => {
  const prevent = (event: Event) => event.preventDefault();
  const preventKeys = (event: KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
      event.preventDefault();
    }
  };

  window.addEventListener("wheel", prevent, { passive: false });
  window.addEventListener("touchmove", prevent, { passive: false });
  window.addEventListener("keydown", preventKeys);

  return () => {
    window.removeEventListener("wheel", prevent);
    window.removeEventListener("touchmove", prevent);
    window.removeEventListener("keydown", preventKeys);
  };
};

export const mountHeroExperience = () => {
  const hero = document.querySelector<HTMLElement>(HERO_SELECTOR);
  if (!hero) return () => undefined;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    document.documentElement.classList.remove("is-refined-intro");
    return () => undefined;
  }

  const heroWords = Array.from(
    hero.querySelectorAll<HTMLElement>(".ref-hero__title > span > i"),
  );
  const heroInitials = Array.from(hero.querySelectorAll<HTMLElement>(".ref-hero__initial"));
  const heroTails = Array.from(hero.querySelectorAll<HTMLElement>(".ref-hero__tail"));
  const meta = hero.querySelector<HTMLElement>(".ref-hero__meta");
  const thesis = hero.querySelector<HTMLElement>(".ref-hero__thesis");
  const scrollCue = hero.querySelector<HTMLElement>(".ref-scroll-cue");
  const header = document.querySelector<HTMLElement>(".ref-header");

  if (heroWords.length !== 2 || !meta || !thesis || !scrollCue || !header) {
    return () => undefined;
  }

  const { copy: thesisCopy, accent: thesisAccent } = ensureThesisParts(thesis);

  document.documentElement.classList.remove("is-refined-intro");
  window.scrollTo({ top: 0, behavior: "auto" });

  for (const element of [...heroInitials, ...heroTails]) {
    element.style.opacity = "1";
    element.style.removeProperty("clip-path");
  }
  for (const word of heroWords) Object.assign(word.style, { transform: "translateY(26px)", opacity: "0", willChange: "transform, opacity" });
  Object.assign(meta.style, { opacity: "0", transform: "translateY(6px)" });
  Object.assign(thesis.style, { opacity: "1", transform: "none" });
  Object.assign(thesisAccent.style, { transform: "scaleY(0)", transformOrigin: "top center", willChange: "transform" });
  // Keep the largest text visible for LCP, underneath the curtain.
  Object.assign(thesisCopy.style, { opacity: "1", transform: "translateX(-12px)", willChange: "transform, opacity" });
  Object.assign(scrollCue.style, { opacity: "0", transform: "translateY(8px)" });
  Object.assign(header.style, { opacity: "0", transform: "translateY(-6px)" });

  const opening = createOpening();
  const unlockInput = lockInput();

  const openingMark = opening.querySelector<HTMLElement>(".creative-opening__mark");
  const openingRule = opening.querySelector<HTMLElement>(".creative-opening__rule");
  const openingLabel = opening.querySelector<HTMLElement>(".creative-opening__label");
  const openingMeta = opening.querySelector<HTMLElement>(".creative-opening__meta");
  const openingProgress = opening.querySelector<HTMLElement>(".creative-opening__progress > i");

  if (!openingMark || !openingRule || !openingLabel || !openingMeta || !openingProgress) {
    opening.remove();
    unlockInput();
    for (const element of [...heroWords, meta, thesisAccent, thesisCopy, scrollCue, header]) {
      element.style.removeProperty("opacity");
      element.style.removeProperty("transform");
      element.style.removeProperty("will-change");
    }
    document.documentElement.classList.add("creative-hero-complete");
    return () => undefined;
  }
  let disposed = false;
  const timeline = animate([
    [openingMark, { opacity: [0, 1], y: [10, 0] }, { at: 0, duration: 0.32, ease: SETTLE_EASE }],
    [openingRule, { scaleX: [0, 1] }, { at: 0.10, duration: 0.34, ease: STRUCTURAL_EASE }],
    [openingLabel, { opacity: [0, 1], x: [-6, 0] }, { at: 0.20, duration: 0.28, ease: SETTLE_EASE }],
    [openingMeta, { opacity: [0, 1], y: [4, 0] }, { at: 0.24, duration: 0.24, ease: SETTLE_EASE }],
    [openingProgress, { scaleX: [0, 1] }, { at: 0.04, duration: 0.42, ease: STRUCTURAL_EASE }],
    [opening, { clipPath: ["inset(0% 0% 0% 0%)", "inset(0% 0% 100% 0%)"] }, { at: 0.46, duration: 0.62, ease: STRUCTURAL_EASE }],
    [heroWords, { y: [26, 0], opacity: [0, 1] }, { at: 0.74, duration: 0.48, delay: stagger(0.07), ease: SETTLE_EASE }],
    [thesisAccent, { scaleY: [0, 1] }, { at: 1.08, duration: 0.16, ease: STRUCTURAL_EASE }],
    [thesisCopy, { x: [-12, 0] }, { at: 1.12, duration: 0.24, ease: SETTLE_EASE }],
    [meta, { opacity: [0, 1], y: [6, 0] }, { at: 1.40, duration: 0.18, ease: SETTLE_EASE }],
    [header, { opacity: [0, 1], y: [-6, 0] }, { at: 1.46, duration: 0.18, ease: SETTLE_EASE }],
    [scrollCue, { opacity: [0, 1], y: [8, 0] }, { at: 1.52, duration: 0.18, ease: SETTLE_EASE }],
  ]);
  void timeline.then(() => {
    if (disposed) return;
    opening.remove();
    unlockInput();
    for (const element of [...heroWords, thesisCopy, thesisAccent]) element.style.removeProperty("will-change");
    document.documentElement.classList.add("creative-hero-complete");
  });

  const title = hero.querySelector<HTMLElement>(".ref-hero__title");
  const parallax = (element: HTMLElement, duration: number) => {
    const x = motionValue(0);
    const y = motionValue(0);
    // Keep the stylesheet's transform (notably translateY(-50%) on the title).
    const sync = () => { element.style.translate = `${x.get()}px ${y.get()}px`; };
    const detachX = x.on("change", sync);
    const detachY = y.on("change", sync);
    return {
      move: (nextX: number, nextY: number) => {
        animate(x, nextX, { duration, ease: SETTLE_EASE });
        animate(y, nextY, { duration, ease: SETTLE_EASE });
      },
      stop: () => { x.stop(); y.stop(); detachX(); detachY(); element.style.removeProperty("translate"); },
    };
  };
  const titleMotion = title ? parallax(title, 1.25) : null;
  const thesisMotion = parallax(thesis, 1.4);

  const onHeroPointerMove = (event: PointerEvent) => {
    const rect = hero.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    titleMotion?.move(nx * 9, ny * 5);
    thesisMotion.move(nx * -4, ny * -3);
    hero.dataset.heroHover = "true";
  };

  const onHeroPointerLeave = () => {
    titleMotion?.move(0, 0);
    thesisMotion.move(0, 0);
    hero.dataset.heroHover = "false";
  };

  hero.addEventListener("pointermove", onHeroPointerMove, { passive: true });
  hero.addEventListener("pointerleave", onHeroPointerLeave, { passive: true });

  return () => {
    disposed = true;
    timeline.stop();
    titleMotion?.stop();
    thesisMotion.stop();
    unlockInput();
    opening.remove();
    hero.removeEventListener("pointermove", onHeroPointerMove);
    hero.removeEventListener("pointerleave", onHeroPointerLeave);
  };
};
