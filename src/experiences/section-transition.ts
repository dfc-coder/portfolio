import { gsap } from "../motion/gsap";

const COVER_SECONDS = 0.34;
const TITLE_IN_AT = 0.12;
const TITLE_IN_SECONDS = 0.36;
const COMMIT_HOLD_SECONDS = 0.1; // lets the stage paint the new section under the plate
const REVEAL_SECONDS = 0.5;

export type SectionLabel = { index: string; title: string };
type NavigationCommit = () => void;
type NavigationTransition = (
  commit: NavigationCommit,
  direction: number,
  label?: SectionLabel,
) => void;

let navigationTransition: NavigationTransition | null = null;

/**
 * Paper-plate transition, in the site's own vocabulary (cream paper, Syne
 * title, terracotta rule, isometric grid).
 *
 * A plate slides over the current section carrying the destination's number
 * and name. Navigation commits while it fully covers the screen, then the plate
 * keeps moving in the same direction and uncovers the new section. Forward
 * travels upwards, backward downwards, so the direction is readable.
 *
 * Input is blocked (`is-section-covering`) only until the commit. The reveal
 * lets clicks and the wheel through.
 */
export const mountSectionTransition = (_portfolio: HTMLElement) => {
  document.querySelector(".ref-navigation-transition")?.remove();

  const overlay = document.createElement("div");
  overlay.className = "ref-navigation-transition";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <div class="ref-nav-plate">
      <span class="ref-nav-plate__index"></span>
      <span class="ref-nav-plate__title"><span></span></span>
    </div>`;
  document.body.append(overlay);

  const plate = overlay.querySelector<HTMLElement>(".ref-nav-plate")!;
  const indexEl = overlay.querySelector<HTMLElement>(".ref-nav-plate__index")!;
  const titleWrap = overlay.querySelector<HTMLElement>(".ref-nav-plate__title")!;
  const title = titleWrap.firstElementChild as HTMLElement;

  const root = document.documentElement;
  let timeline: ReturnType<typeof gsap.timeline> | null = null;
  let active = false;
  let pendingCommit: NavigationCommit | null = null;

  const commitOnce = () => {
    const commit = pendingCommit;
    pendingCommit = null;
    commit?.();
  };

  const finish = () => {
    active = false;
    overlay.classList.remove("is-active");
    root.classList.remove("is-section-transitioning", "is-section-covering");
  };

  const run: NavigationTransition = (commit, direction, label) => {
    // A second request while one is running must still navigate. Before the
    // commit the latest target wins; after it, jump there under the plate.
    if (active) {
      if (pendingCommit) pendingCommit = commit;
      else commit();
      return;
    }

    const dir = direction < 0 ? -1 : 1;
    active = true;
    pendingCommit = commit;
    overlay.dataset.direction = String(dir);
    indexEl.textContent = label?.index ?? "";
    title.textContent = label?.title ?? "";
    overlay.classList.add("is-active");
    root.classList.add("is-section-transitioning", "is-section-covering");

    gsap.set(plate, { yPercent: 100 * dir });
    gsap.set(title, { yPercent: 115 });
    gsap.set(indexEl, { autoAlpha: 0 });

    timeline?.kill();
    timeline = gsap
      .timeline({ onComplete: finish })
      .to(plate, { yPercent: 0, duration: COVER_SECONDS, ease: "power3.inOut" })
      .to(indexEl, { autoAlpha: 1, duration: 0.2, ease: "none" }, TITLE_IN_AT)
      .to(
        title,
        { yPercent: 0, duration: TITLE_IN_SECONDS, ease: "power3.out" },
        TITLE_IN_AT,
      )
      .add(commitOnce)
      .to({}, { duration: COMMIT_HOLD_SECONDS })
      .add(() => root.classList.remove("is-section-covering"))
      .to(title, { yPercent: -115, duration: 0.3, ease: "power3.in" })
      .to(indexEl, { autoAlpha: 0, duration: 0.2, ease: "none" }, "<")
      .to(
        plate,
        { yPercent: -100 * dir, duration: REVEAL_SECONDS, ease: "power3.inOut" },
        "<0.08",
      );
  };

  navigationTransition = run;

  return {
    destroy: () => {
      timeline?.kill();
      timeline = null;
      navigationTransition = null;
      pendingCommit = null;
      finish();
      overlay.remove();
    },
  };
};

export const transitionSectionNavigation = (
  commit: NavigationCommit,
  direction = 1,
  label?: SectionLabel,
) => {
  if (
    !navigationTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    commit();
    return;
  }

  navigationTransition(commit, direction, label);
};
