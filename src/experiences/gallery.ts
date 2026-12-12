import { watch } from "vue";
import { animate } from "motion";
import { quartOut, sineInOut } from "../motion/easing";
import { lang } from "../i18n/lang";
import { ui } from "../i18n/ui";

export type GalleryItem = {
  src: string;
  title: string;
  type: string;
  description: string;
  alt: string;
};

const DEFAULT_IMAGE_WIDTHS = [320, 480, 640, 800, 960] as const;

export const galleryImageUrl = (src: string, width: number, quality = 80) => {
  if (import.meta.env.DEV) return src;

  const params = new URLSearchParams({
    url: src,
    w: String(width),
    q: String(quality),
  });

  return `/.netlify/images?${params.toString()}`;
};

// If the image CDN does not answer (or does not exist, as in a local preview), show the original file.
export const showOriginalOnError = (event: Event, src: string) => {
  const image = event.target as HTMLImageElement;
  if (image.dataset.original === "1") return;
  image.dataset.original = "1";
  image.removeAttribute("srcset");
  image.src = src;
};

export const galleryImageSrcSet = (
  src: string,
  widths: readonly number[] = DEFAULT_IMAGE_WIDTHS,
  quality = 80,
) => widths.map((width) => `${galleryImageUrl(src, width, quality)} ${width}w`).join(", ");

export const galleryItems: GalleryItem[] = [
  {
    src: "/studio/bench-detail.webp",
    title: "Bench Detail",
    type: "Furniture / Detail Study",
    description:
      "Close study of the bench construction, focusing on joinery, material transitions and the relationship between the timber frame and leather surface.",
    alt: "Close-up of a timber bench showing joinery and leather seating detail.",
  },
  {
    src: "/studio/mortar.webp",
    title: "Mortar & Pestle",
    type: "Object / Material Study",
    description:
      "Material study pairing stone and timber in a compact domestic object, with emphasis on weight, grip and tactile contrast.",
    alt: "Stone mortar and timber pestle presented as a material study.",
  },
  {
    src: "/studio/radios.webp",
    title: "Portable Radio Series",
    type: "Product / CMF Study",
    description:
      "A portable radio family exploring repeated product geometry, physical controls and variations in colour, material and finish.",
    alt: "Series of portable radios with varied colours, materials and physical controls.",
  },
  {
    src: "/studio/bench.webp",
    title: "Timber Bench",
    type: "Furniture / Seating Study",
    description:
      "Minimal bench study built around a clear structural frame, restrained proportions and a continuous upholstered seat.",
    alt: "Minimal timber bench with a continuous upholstered seat.",
  },
  {
    src: "/studio/lounge-mint.webp",
    title: "Mint Lounge Chair",
    type: "Furniture / Seating Study",
    description:
      "Lounge seating concept combining soft upholstery with a visible tubular frame and an intentionally light visual profile.",
    alt: "Mint upholstered lounge chair with a visible tubular frame.",
  },
  {
    src: "/studio/interior-shadow-v3.webp",
    title: "Shadow Interior",
    type: "Interior / Spatial Study",
    description:
      "Interior composition centred on contrast, shadow and surface texture to create depth with a restrained material palette.",
    alt: "Interior scene with two lounge chairs under a dark arch, warm framed artwork and strong leaf shadows across textured green walls.",
  },
  {
    src: "/studio/interior-blue.webp",
    title: "Blue Interior",
    type: "Interior / Spatial Study",
    description:
      "Interior study using saturated blue surfaces, furniture placement and controlled lighting to shape a compact spatial composition.",
    alt: "Blue interior study with furniture and controlled architectural lighting.",
  },
  {
    src: "/studio/chairs.webp",
    title: "Chair Series",
    type: "Furniture / Product Family",
    description:
      "A family of chairs developed around repeatable structural logic, colour variation and a consistent approach to assembly.",
    alt: "Series of chairs sharing a common structural language with colour variations.",
  },
  {
    src: "/studio/kempo.webp",
    title: "Kempo",
    type: "Brand / Art Direction",
    description:
      "Brand direction study combining campaign imagery, typography and a controlled graphic system into a single visual language.",
    alt: "Kempo brand composition combining campaign imagery and typography.",
  },
  {
    src: "/studio/magnolias.webp",
    title: "Magnolias",
    type: "Brand / Editorial Identity",
    description:
      "Identity and editorial composition combining typography with botanical artwork to create a flexible visual system.",
    alt: "Magnolias identity composition combining typography and botanical artwork.",
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

type CardMetric = {
  centerX: number;
  centerY: number;
  depth: number;
};

/** `items` is the localized list: it changes in place when the language does. */
export const mountGalleryGel = (items: readonly GalleryItem[] = galleryItems) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => undefined;

  const stage = document.querySelector<HTMLElement>(".ref-stage");
  const gallery = document.querySelector<HTMLElement>(".ref-scene--gallery");
  const galleryStage = gallery?.querySelector<HTMLElement>(".ref-gallery-stage");
  const cards = galleryStage
    ? Array.from(galleryStage.querySelectorAll<HTMLElement>(".ref-art-card"))
    : [];

  if (!stage || !gallery || !galleryStage || cards.length === 0) {
    return () => undefined;
  }

  gallery.classList.add("ref-gallery-gel-ready");

  const svgNs = "http://www.w3.org/2000/svg";
  const inkSvg = document.createElementNS(svgNs, "svg");
  inkSvg.setAttribute("aria-hidden", "true");
  inkSvg.setAttribute("width", "0");
  inkSvg.setAttribute("height", "0");
  inkSvg.style.position = "absolute";
  inkSvg.style.pointerEvents = "none";
  inkSvg.innerHTML = `<defs>
    <filter id="ref-gallery-ink" x="-18%" y="-18%" width="136%" height="136%">
      <feTurbulence id="ref-gallery-ink-noise" type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="8" result="ink-noise" />
      <feDisplacementMap id="ref-gallery-ink-displacement" in="SourceGraphic" in2="ink-noise" scale="0" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>`;
  gallery.append(inkSvg);

  const inkNoise = inkSvg.querySelector<SVGElement>("#ref-gallery-ink-noise");
  const inkDisplacement = inkSvg.querySelector<SVGElement>("#ref-gallery-ink-displacement");
  const inkState = { scale: 0, frequency: 0.012 };
  let inkTween: ReturnType<typeof animate> | null = null;
  const updateInkFilter = () => {
    inkNoise?.setAttribute(
      "baseFrequency",
      `${inkState.frequency.toFixed(3)} ${(inkState.frequency * 2.5).toFixed(3)}`,
    );
    inkDisplacement?.setAttribute("scale", inkState.scale.toFixed(2));
  };
  const pulseInk = (strength: number) => {
    if (!inkNoise || !inkDisplacement) return;
    inkTween?.stop();
    inkState.scale = 0;
    inkState.frequency = 0.012;
    updateInkFilter();
    const rise = 0.22;
    const fall = 0.72;
    const tween = animate(0, rise + fall, {
      duration: rise + fall,
      ease: "linear",
      onUpdate: (elapsed) => {
        const amount = elapsed <= rise
          ? quartOut(clamp(elapsed / rise, 0, 1))
          : 1 - sineInOut(clamp((elapsed - rise) / fall, 0, 1));
        inkState.scale = strength * amount;
        inkState.frequency = 0.012 + (0.042 - 0.012) * amount;
        updateInkFilter();
      },
    });
    inkTween = tween;
    void tween.then(() => {
      if (inkTween !== tween) return;
      inkState.scale = 0;
      inkState.frequency = 0.012;
      updateInkFilter();
      inkTween = null;
    });
  };
  const onCardPointerEnter = () => pulseInk(24);
  const onCardPointerLeave = () => pulseInk(12);
  const onCardFocus = (event: FocusEvent) => {
    if ((event.target as HTMLElement).matches(":focus-visible")) pulseInk(18);
  };

  cards.forEach((card, index) => {
    card.dataset.gelIndex = String(index);
    const label = document.createElement("span");
    label.className = "ref-art-card__label";
    card.append(label);
    card.addEventListener("pointerenter", onCardPointerEnter);
    card.addEventListener("pointerleave", onCardPointerLeave);
    card.addEventListener("focus", onCardFocus);
  });

  const focus = document.createElement("div");
  focus.className = "ref-gallery-focus";
  focus.setAttribute("role", "dialog");
  focus.setAttribute("aria-modal", "true");
  focus.setAttribute("aria-hidden", "true");
  focus.innerHTML = `
    <button class="ref-gallery-focus__close" type="button"></button>
    <figure class="ref-gallery-focus__figure">
      <div class="ref-gallery-focus__image-wrap"><img class="ref-gallery-focus__image" alt="" decoding="async" /></div>
      <figcaption class="ref-gallery-focus__caption">
        <div class="ref-gallery-focus__signal"><span></span><i></i><span class="ref-gallery-focus__signal-label"></span></div>
        <h3></h3>
        <p class="ref-gallery-focus__type"></p>
        <p class="ref-gallery-focus__meta"></p>
      </figcaption>
    </figure>
  `;
  gallery.append(focus);

  const focusImage = focus.querySelector<HTMLImageElement>(".ref-gallery-focus__image");
  const focusTitle = focus.querySelector<HTMLElement>(".ref-gallery-focus__caption h3");
  const focusType = focus.querySelector<HTMLElement>(".ref-gallery-focus__type");
  const focusDescription = focus.querySelector<HTMLElement>(".ref-gallery-focus__meta");
  const focusIndex = focus.querySelector<HTMLElement>(".ref-gallery-focus__signal span");
  const closeButton = focus.querySelector<HTMLButtonElement>(".ref-gallery-focus__close");
  const signalLabel = focus.querySelector<HTMLElement>(".ref-gallery-focus__signal-label");
  const cardLabels = cards.map((card) => card.querySelector<HTMLElement>(".ref-art-card__label"));

  // Everything this module writes by hand that depends on the language lives here, so the switch can
  // repeat it without rebuilding anything.
  const syncCopy = () => {
    cardLabels.forEach((label, index) => {
      if (label) label.textContent = items[index]?.title ?? "";
    });
    if (closeButton) {
      closeButton.textContent = ui.gallery.close;
      closeButton.setAttribute("aria-label", ui.gallery.closeLabel);
      closeButton.dataset.cursor = ui.gallery.closeCue;
    }
    if (signalLabel) signalLabel.textContent = ui.gallery.marker;
  };
  syncCopy();
  const stopCopySync = watch(
    lang,
    () => {
      syncCopy();
      if (isOpen) renderFocus();
    },
    { flush: "post" },
  );

  let selectedIndex = 0;
  let isOpen = false;
  let pointerFrame = 0;
  let pointerX = innerWidth * 0.5;
  let pointerY = innerHeight * 0.5;
  let lastPointerTime = 0;
  let lastRippleTime = 0;
  let pointerRippleTimeline: ReturnType<typeof animate> | null = null;
  let cardMetrics: CardMetric[] = [];

  const galleryIsVisible = () => stage.dataset.scene === "gallery";

  const setSelected = (index: number) => {
    selectedIndex = (index + cards.length) % cards.length;
    cards.forEach((card, cardIndex) => {
      card.classList.toggle("is-key-active", cardIndex === selectedIndex);
    });
  };

  const renderFocus = () => {
    const item = items[selectedIndex];
    if (
      !item ||
      !focusImage ||
      !focusTitle ||
      !focusType ||
      !focusDescription ||
      !focusIndex
    ) return;

    focusImage.dataset.original = "";
    focusImage.onerror = (event) => showOriginalOnError(event as Event, item.src);
    focusImage.src = galleryImageUrl(item.src, 1600, 82);
    focusImage.srcset = galleryImageSrcSet(item.src, [960, 1280, 1600, 2048], 82);
    focusImage.sizes = "(max-width: 980px) 90vw, 72vw";
    focusImage.alt = item.alt;
    focusTitle.textContent = item.title;
    focusType.textContent = item.type;
    focusDescription.textContent = item.description;
    focusIndex.textContent = String(selectedIndex + 1).padStart(2, "0");
  };

  const openFocus = (index: number) => {
    if (!galleryIsVisible()) return;

    pointerRippleTimeline?.stop();
    pointerRippleTimeline = null;
    cards.forEach((card) => card.style.setProperty("--gel-wave", "0"));
    setSelected(index);
    renderFocus();
    isOpen = true;
    gallery.classList.add("is-gallery-focus-open");
    focus.classList.add("is-open");
    focus.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => closeButton?.focus({ preventScroll: true }));
  };

  const closeFocus = () => {
    if (!isOpen) return;
    isOpen = false;
    gallery.classList.remove("is-gallery-focus-open");
    focus.classList.remove("is-open");
    focus.setAttribute("aria-hidden", "true");
    cards.forEach((card) => card.classList.remove("is-key-active"));
    if (galleryIsVisible()) cards[selectedIndex]?.focus({ preventScroll: true });
  };

  const onGalleryClick = (event: MouseEvent) => {
    if (!galleryIsVisible() && !isOpen) return;

    const target = event.target as Element | null;
    const card = target?.closest<HTMLElement>(".ref-art-card");
    if (card) {
      event.preventDefault();
      openFocus(Number(card.dataset.gelIndex ?? 0));
      return;
    }

    if (target === focus || target?.closest(".ref-gallery-focus__close")) {
      event.preventDefault();
      closeFocus();
    }
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (!galleryIsVisible() && !isOpen) return;

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeFocus();
      return;
    }

    if (!["ArrowRight", "ArrowLeft", "Home", "End", "Enter", " "].includes(event.key)) return;

    event.preventDefault();
    if (event.key === "ArrowRight") setSelected(selectedIndex + 1);
    if (event.key === "ArrowLeft") setSelected(selectedIndex - 1);
    if (event.key === "Home") setSelected(0);
    if (event.key === "End") setSelected(cards.length - 1);
    if (event.key === "Enter" || event.key === " ") openFocus(selectedIndex);
    if (isOpen) renderFocus();
  };

  const measureCards = () => {
    const stageRect = galleryStage.getBoundingClientRect();
    cardMetrics = cards.map((card, index) => ({
      centerX: stageRect.left + card.offsetLeft + card.offsetWidth * 0.5,
      centerY: stageRect.top + card.offsetTop + card.offsetHeight * 0.5,
      depth: 0.72 + (index % 5) * 0.11,
    }));
  };

  const triggerPointerRipple = (x: number, y: number, speed: number) => {
    if (cardMetrics.length !== cards.length) measureCards();

    pointerRippleTimeline?.stop();
    cards.forEach((card) => card.style.setProperty("--gel-wave", "0"));
    const peak = clamp((speed - 0.9) * 0.016, 0.018, 0.05);
    const rise = 0.18;
    const fall = 0.55;
    const waves = cards.flatMap((card, index) => {
      const metric = cardMetrics[index];
      if (!metric) return [];
      return [{
        card,
        delay: clamp(Math.hypot(x - metric.centerX, y - metric.centerY) / 1900, 0, 0.42),
        amplitude: peak * metric.depth,
      }];
    });
    const duration = Math.max(0, ...waves.map(({ delay }) => delay)) + rise + fall;
    const tween = animate(0, duration, {
      duration,
      ease: "linear",
      onUpdate: (elapsed) => {
        for (const { card, delay, amplitude } of waves) {
          const local = elapsed - delay;
          const amount = local <= rise
            ? quartOut(clamp(local / rise, 0, 1))
            : 1 - sineInOut(clamp((local - rise) / fall, 0, 1));
          card.style.setProperty("--gel-wave", (amplitude * amount).toFixed(4));
        }
      },
    });
    pointerRippleTimeline = tween;
    void tween.then(() => {
      if (pointerRippleTimeline !== tween) return;
      cards.forEach((card) => card.style.setProperty("--gel-wave", "0"));
      pointerRippleTimeline = null;
    });
  };

  const renderPointerField = () => {
    pointerFrame = 0;
    if (!galleryIsVisible() || isOpen) return;
    if (cardMetrics.length !== cards.length) measureCards();

    cards.forEach((card, index) => {
      const metric = cardMetrics[index];
      if (!metric) return;

      const dx = pointerX - metric.centerX;
      const dy = pointerY - metric.centerY;
      const influence = clamp(1 - Math.hypot(dx, dy) / 620, 0, 1);
      card.style.setProperty("--gel-x", `${(dx * 0.018 * metric.depth * influence).toFixed(2)}px`);
      card.style.setProperty("--gel-y", `${(dy * 0.014 * metric.depth * influence).toFixed(2)}px`);
      card.style.setProperty("--gel-rx", `${(-dy * 0.006 * influence).toFixed(2)}deg`);
      card.style.setProperty("--gel-ry", `${(dx * 0.006 * influence).toFixed(2)}deg`);
    });
  };

  const schedulePointerField = () => {
    if (pointerFrame !== 0) return;
    pointerFrame = requestAnimationFrame(renderPointerField);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!galleryIsVisible() || isOpen) return;

    const dx = event.clientX - pointerX;
    const dy = event.clientY - pointerY;
    const elapsed = lastPointerTime === 0 ? 0 : Math.max(1, event.timeStamp - lastPointerTime);
    const speed = elapsed === 0 ? 0 : Math.hypot(dx, dy) / elapsed;
    pointerX = event.clientX;
    pointerY = event.clientY;

    if (lastPointerTime > 0 && speed > 1.35 && event.timeStamp - lastRippleTime > 280) {
      lastRippleTime = event.timeStamp;
      triggerPointerRipple(pointerX, pointerY, speed);
    }
    lastPointerTime = event.timeStamp;
    schedulePointerField();
  };

  const onResize = () => {
    cardMetrics = [];
    if (galleryIsVisible() && !isOpen) schedulePointerField();
  };

  const onFocusPointerDown = (event: PointerEvent) => {
    if (event.target === focus) closeFocus();
  };

  gallery.addEventListener("click", onGalleryClick, true);
  focus.addEventListener("pointerdown", onFocusPointerDown);
  addEventListener("keydown", onKeydown, true);
  addEventListener("pointermove", onPointerMove, { passive: true });
  addEventListener("resize", onResize, { passive: true });

  return () => {
    if (pointerFrame !== 0) cancelAnimationFrame(pointerFrame);
    stopCopySync();
    inkTween?.stop();
    pointerRippleTimeline?.stop();
    inkTween = null;
    pointerRippleTimeline = null;
    inkSvg.remove();
    gallery.removeEventListener("click", onGalleryClick, true);
    focus.removeEventListener("pointerdown", onFocusPointerDown);
    removeEventListener("keydown", onKeydown, true);
    removeEventListener("pointermove", onPointerMove);
    removeEventListener("resize", onResize);
    focus.remove();
    gallery.classList.remove("ref-gallery-gel-ready", "is-gallery-focus-open");
    cards.forEach((card) => {
      card.removeEventListener("pointerenter", onCardPointerEnter);
      card.removeEventListener("pointerleave", onCardPointerLeave);
      card.removeEventListener("focus", onCardFocus);
      card.classList.remove("is-key-active");
      card.querySelector(".ref-art-card__label")?.remove();
      ["--gel-x", "--gel-y", "--gel-rx", "--gel-ry", "--gel-wave"].forEach((name) =>
        card.style.removeProperty(name),
      );
    });
  };
};
