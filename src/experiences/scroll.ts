import { animate, scroll } from "motion";
import { quartOut } from "../motion/easing";
import { transitionSectionNavigation } from "./continuity";
import { narrativeModel, type NarrativeModel } from "./narrative-model";
import { narrativeRuntime, type NarrativeScene } from "./narrative-runtime";
import { HANDOFF_CLASS, startRailHandoff } from "./rail-handoff";

const SCROLL_STEP_VH = 56;
const SCENE_CROSSFADE_WIDTH = 0.34;
const MOBILE_SCENE_CROSSFADE_WIDTH = 0.22;
const MOBILE_BREAKPOINT = "(max-width: 680px)";
const GALLERY_EXIT_START = 0.72;
const GALLERY_EXIT_VIRTUAL_LEAD = 0.8;
const WHEEL_GAIN = 1.08;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smoother = (value: number) => {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const range = (value: number, start: number, end: number) =>
  smoother((value - start) / (end - start));

export const mapPhysicalProgressToVirtualProgress = (
  physicalProgress: number,
  model: NarrativeModel = narrativeModel,
) => {
  const physicalNode = clamp01(physicalProgress) * model.physicalLastNode;

  if (physicalNode <= model.galleryStartNode) {
    return clamp01(physicalNode / model.virtualLastNode);
  }

  if (physicalNode >= model.physicalChapterContactNode) {
    const virtualNode =
      model.virtualChapterContactNode +
      (physicalNode - model.physicalChapterContactNode);
    return clamp01(virtualNode / model.virtualLastNode);
  }

  const galleryLocal =
    (physicalNode - model.galleryStartNode) /
    (model.physicalChapterContactNode - model.galleryStartNode);

  if (galleryLocal <= GALLERY_EXIT_START) {
    return clamp01(model.galleryStartNode / model.virtualLastNode);
  }

  const exitProgress = smoother(
    (galleryLocal - GALLERY_EXIT_START) / (1 - GALLERY_EXIT_START),
  );
  const exitStartNode = model.virtualChapterContactNode - GALLERY_EXIT_VIRTUAL_LEAD;
  const virtualNode =
    exitStartNode +
    (model.virtualChapterContactNode - exitStartNode) * exitProgress;

  return clamp01(virtualNode / model.virtualLastNode);
};

const sceneForNode = (node: number, model: NarrativeModel): NarrativeScene => {
  if (node < 0.5) return "hero";
  if (node < model.careerStartNode - 0.5) return "chapter";
  if (node < model.chapterSystemsNode - 0.5) return "career";
  if (node < model.systemsStartNode - 0.5) return "chapter";
  if (node < model.chapterGalleryNode - 0.5) return "systems";
  if (node < model.galleryStartNode - 0.5) return "chapter";
  if (node < model.virtualChapterContactNode - 0.5) return "gallery";
  if (node < model.virtualLastNode - 0.5) return "chapter";
  return "contact";
};

const crossfadeAt = (node: number, boundary: number, width: number) =>
  range(
    node,
    boundary - width / 2,
    boundary + width / 2,
  );

const sceneOpacities = (
  node: number,
  model: NarrativeModel,
  compact = false,
) => {
  const width = compact
    ? MOBILE_SCENE_CROSSFADE_WIDTH
    : SCENE_CROSSFADE_WIDTH;
  const heroToChapter = crossfadeAt(node, 0.5, width);
  const chapterToCareer = crossfadeAt(node, model.careerStartNode - 0.5, width);
  const careerToChapter = crossfadeAt(node, model.chapterSystemsNode - 0.5, width);
  const chapterToSystems = crossfadeAt(node, model.systemsStartNode - 0.5, width);
  const systemsToChapter = crossfadeAt(node, model.chapterGalleryNode - 0.5, width);
  const chapterToGallery = crossfadeAt(node, model.galleryStartNode - 0.5, width);
  const galleryToChapter = crossfadeAt(node, model.virtualChapterContactNode - 0.5, width);
  const chapterToContact = crossfadeAt(node, model.virtualLastNode - 0.5, width);

  return {
    hero: 1 - heroToChapter,
    chapterCareer: heroToChapter * (1 - chapterToCareer),
    career: chapterToCareer * (1 - careerToChapter),
    chapterSystems: careerToChapter * (1 - chapterToSystems),
    systems: chapterToSystems * (1 - systemsToChapter),
    chapterGallery: systemsToChapter * (1 - chapterToGallery),
    gallery: chapterToGallery * (1 - galleryToChapter),
    chapterContact: galleryToChapter * (1 - chapterToContact),
    contact: chapterToContact,
  };
};

const wheelDeltaPixels = (event: WheelEvent) => {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * 16;
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * innerHeight;
  return event.deltaY;
};

export const mountScrollSyncController = () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => undefined;
  }

  const compactQuery = matchMedia(MOBILE_BREAKPOINT);
  const track = document.querySelector<HTMLElement>(".ref-track");
  const stage = document.querySelector<HTMLElement>(".ref-stage");
  const portfolio = document.querySelector<HTMLElement>(".ref-portfolio");

  if (!track || !stage || !portfolio) return () => undefined;
  if (track.dataset.scrollSyncOwner === "physical") return () => undefined;

  const model = narrativeModel;
  const trackHeightVh = 100 + model.physicalLastNode * SCROLL_STEP_VH;

  track.dataset.scrollSyncOwner = "physical";
  track.style.setProperty("height", `${trackHeightVh}vh`, "important");

  // These crossfade values sit at 0 or 1 for most of the scroll. A custom property on the stage
  // restyles every scene, so an unchanged value is never written again.
  const stageValues = new Map<string, string>();
  const setStageVar = (name: string, value: string) => {
    if (stageValues.get(name) === value) return;
    stageValues.set(name, value);
    stage.style.setProperty(name, value);
  };

  const applyState = (physicalProgress: number) => {
    const physical = clamp01(physicalProgress);
    const progress = mapPhysicalProgressToVirtualProgress(physical, model);
    const node = progress * model.virtualLastNode;
    const scene = sceneForNode(node, model);
    const opacity = sceneOpacities(node, model, compactQuery.matches);

    stage.dataset.scene = scene;
    setStageVar("--hero", opacity.hero.toFixed(4));
    setStageVar("--career", opacity.career.toFixed(4));
    setStageVar("--systems", opacity.systems.toFixed(4));
    setStageVar("--gallery", opacity.gallery.toFixed(4));
    setStageVar("--contact", opacity.contact.toFixed(4));
    setStageVar("--chapter-career", opacity.chapterCareer.toFixed(4));
    setStageVar("--chapter-systems", opacity.chapterSystems.toFixed(4));
    setStageVar("--chapter-gallery", opacity.chapterGallery.toFixed(4));
    setStageVar("--chapter-contact", opacity.chapterContact.toFixed(4));

    narrativeRuntime.publish({
      physicalProgress: physical,
      progress,
      node,
      scene,
    });
  };

  let targetScrollY = scrollY;
  let scrollTween: ReturnType<typeof animate> | null = null;
  const maxScrollY = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const physicalProgress = () => clamp01(-track.getBoundingClientRect().top / Math.max(1, track.offsetHeight - innerHeight));
  const refreshScroll = () => {
    if (!portfolio.classList.contains("is-text-mode")) applyState(physicalProgress());
  };

  const stopSmoothScroll = () => {
    scrollTween?.stop();
    scrollTween = null;
    targetScrollY = scrollY;
  };

  const smoothTo = (top: number) => {
    targetScrollY = clamp(top, 0, maxScrollY());
    scrollTween?.stop();
    const destination = targetScrollY;
    if (Math.abs(destination - scrollY) < 0.5) {
      scrollTween = null;
      return;
    }
    const tween = animate(scrollY, destination, {
      duration: 0.34,
      ease: quartOut,
      onUpdate: (y) => scrollTo(0, y),
    });
    scrollTween = tween;
    void tween.then(() => {
      if (scrollTween !== tween) return;
      scrollTo(0, destination);
      scrollTween = null;
    });
  };

  const physicalNodeTop = (node: number) => {
    const rect = track.getBoundingClientRect();
    const start = scrollY + rect.top;
    const distance = Math.max(1, track.offsetHeight - innerHeight);
    const progress = clamp01(node / model.physicalLastNode);
    return {
      progress,
      top: start + distance * progress,
    };
  };

  const jumpToPhysicalNode = (node: number) => {
    stopSmoothScroll();
    const target = physicalNodeTop(node);
    scrollTo({ top: target.top, behavior: "auto" });
    applyState(target.progress);
    refreshScroll();
  };

  const indexButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(".ref-index > button"),
  );

  const navigationNodes = new Map<HTMLButtonElement, number>();

  const indexNodes = [
    0,
    model.careerStartNode,
    model.systemsStartNode,
    model.galleryStartNode,
    model.physicalLastNode,
  ];

  indexButtons.forEach((button, index) => {
    const node = indexNodes[index];
    if (node !== undefined) navigationNodes.set(button, node);
  });

  // "03 / 05" + "Systems", read from the menu button the visitor pressed.
  const sectionLabel = (button: HTMLButtonElement) => ({
    index: `${button.querySelector("span")?.textContent?.trim() ?? ""} / ${String(indexNodes.length).padStart(2, "0")}`,
    title: button.querySelector("strong")?.textContent?.trim() ?? "",
  });

  const onNavigationClick = (event: MouseEvent) => {
    const button =
      (event.target as Element | null)?.closest<HTMLButtonElement>("button") ?? null;
    if (!button) return;

    const node = navigationNodes.get(button);
    if (node === undefined) return;

    event.preventDefault();
    stopSmoothScroll();
    const currentNode = physicalProgress() * model.physicalLastNode;
    const direction = node >= currentNode ? 1 : -1;

    // Already there: nothing to transition.
    if (Math.abs(node - currentNode) < 0.25) return;

    transitionSectionNavigation(
      () => jumpToPhysicalNode(node),
      direction,
      sectionLabel(button),
    );
  };

  // Progress rails (Trajectory and Systems are the same component): a checkpoint opens its entry.
  // Entry i holds still at node <first node of the chapter> + i, so the rail only needs the index.
  const railFirstNode: Record<string, number> = {
    trajectory: model.careerStartNode,
    systems: model.systemsStartNode,
  };

  const onRailClick = (event: MouseEvent) => {
    const item = (event.target as Element | null)?.closest<HTMLElement>(
      "[data-rail] .narrative-progress-rail__item[data-index]",
    );
    const first = railFirstNode[item?.closest<HTMLElement>("[data-rail]")?.dataset.rail ?? ""];
    const index = Number(item?.dataset.index);
    if (!item || first === undefined || !Number.isInteger(index)) return;

    event.preventDefault();
    const node = first + index;
    if (Math.abs(node - physicalProgress() * model.physicalLastNode) < 0.05) return;
    // One handoff at a time: a second click mid-way would have to snap the first.
    if (document.documentElement.classList.contains(HANDOFF_CLASS)) return;

    stopSmoothScroll();
    // The runtime arms its handoff first, so the jump lands as a crossfade and not as a teleport.
    startRailHandoff(item.closest<HTMLElement>("[data-rail]")!.dataset.rail!, index);
    jumpToPhysicalNode(node);
  };

  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey) return;
    if (portfolio.classList.contains("is-text-mode")) return;

    if (
      document.documentElement.classList.contains("is-section-covering") ||
      document.documentElement.classList.contains(HANDOFF_CLASS)
    ) {
      event.preventDefault();
      return;
    }

    if (
      stage.dataset.scene === "gallery" &&
      document.querySelector(".ref-gallery-focus.is-open")
    ) {
      event.preventDefault();
      return;
    }

    const delta = wheelDeltaPixels(event);
    if (!delta) return;

    event.preventDefault();
    const origin = scrollTween ? targetScrollY : scrollY;
    smoothTo(origin + delta * WHEEL_GAIN);
  };

  const onNativeScroll = () => {
    if (scrollTween) return;
    targetScrollY = scrollY;
  };

  const onNativeNavigation = (event: KeyboardEvent) => {
    if (
      ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(
        event.key,
      )
    ) {
      stopSmoothScroll();
    }
  };

  const stopTracking = scroll((progress) => {
    if (!portfolio.classList.contains("is-text-mode")) applyState(progress);
  }, { target: track, offset: ["start start", "end end"] });
  const onResize = () => {
    stopSmoothScroll();
    refreshScroll();
  };
  const onCompactChange = refreshScroll;
  addEventListener("resize", onResize, { passive: true });

  compactQuery.addEventListener("change", onCompactChange);
  addEventListener("click", onNavigationClick, true);
  addEventListener("click", onRailClick);
  addEventListener("wheel", onWheel, { capture: true, passive: false });
  addEventListener("scroll", onNativeScroll, { passive: true });
  addEventListener("keydown", onNativeNavigation);
  addEventListener("pointerdown", stopSmoothScroll, { passive: true });

  refreshScroll();

  return () => {
    stopTracking();
    removeEventListener("resize", onResize);
    stopSmoothScroll();
    compactQuery.removeEventListener("change", onCompactChange);
    removeEventListener("click", onNavigationClick, true);
    removeEventListener("click", onRailClick);
    removeEventListener("wheel", onWheel, true);
    removeEventListener("scroll", onNativeScroll);
    removeEventListener("keydown", onNativeNavigation);
    removeEventListener("pointerdown", stopSmoothScroll);
    track.style.removeProperty("height");
    delete track.dataset.scrollSyncOwner;
    [
      "--hero",
      "--career",
      "--systems",
      "--gallery",
      "--contact",
      "--chapter-career",
      "--chapter-systems",
      "--chapter-gallery",
      "--chapter-contact",
    ].forEach((property) => stage.style.removeProperty(property));
  };
};