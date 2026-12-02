import { animate, motionValue, styleEffect } from "motion";

/**
 * Custom cursor: an arrow pointer that becomes a cartoon pointing glove over anything clickable,
 * plus a highlight pill for the dock and a text chip (`data-cursor="…"`) under the glove that says what a click does.
 * Springs from Motion.
 *
 * Accessibility rules this file exists to keep:
 * - It only replaces the native pointer for a fine, non-reduced-motion, non-forced-colours,
 *   normal-contrast visitor. Everyone else keeps the OS pointer and their own size/colour settings.
 * - The native pointer is hidden only after this cursor is on screen at the pointer position,
 *   and is restored the moment it leaves the window, a native zone (text version) or this module unmounts.
 * - The arrow is never eased: its tip is exactly the hotspot. Only decoration (scale, tilt, pill) is sprung.
 * - Contrast does not depend on the background: paper fill with an ink outline on both glyphs, so the
 *   silhouette separates from dark and light backdrops alike. No blend modes.
 */

const DISABLED = "(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)";
const ACTIVE_CLASS = "has-custom-cursor";
// The text version is the accessible fallback: it keeps the OS pointer.
const NATIVE_ZONE = ".is-text-mode";
const INTERACTIVE = 'a, button, summary, label, select, [role="button"], [data-cursor]';
const DOCK = ".ref-index";
const DOCK_BUBBLE = `${DOCK} button`;

const ARROW_PATH = "M1 1 L1 22.2 L6.4 17.3 L10.2 26.4 L13.9 24.8 L10.2 16 L17.6 16 Z";
// Cartoon pointing glove (the Mickey kind): fat index finger, three curled fingers, thumb, cuff.
// The index fingertip at (11, 1.5) is its hotspot.
const GLOVE_PATH =
  "M8 15 V4.5 A3 3 0 0 1 14 4.5 V12.2 A2.6 2.6 0 0 1 19.2 12.2 V13.4 A2.5 2.5 0 0 1 24.2 13.4 V15 A2.2 2.2 0 0 1 28.6 15 V19.5 C28.6 24 26.5 27 24 28.6 H8.8 C6.5 26 4.2 23 3.2 21 C2 18.8 3.4 16.6 5.4 17 C6.8 17.3 7.6 18.6 8 19.6 Z";
const GLOVE_GROOVES = "M14 12.8 V18.2 M19.2 13.8 V18.2 M24.2 15.2 V18.2";
const GLOVE_CUFF = { x: 7.4, y: 27.4, width: 18.2, height: 6.4, rx: 3 };

// Text chip below the glove: centred on it, this far under the fingertip (the glove is ~50px tall),
// and the margin kept to the viewport edge.
const CHIP = { cx: 7, dy: 58, edge: 10 };
const PRESS_SCALE = 0.88;
const DOCK_INSET = 5;
// The arrow tilts with horizontal speed, up to this many degrees, and settles when the pointer rests.
const TILT = { perPx: 0.7, max: 10, settleMs: 90 };

// How far the pill and the label lean towards the pointer inside a bubble.
const PILL_LEAN = { x: 0.18, y: 0.25, maxX: 5, maxY: 3 };
const LABEL_LEAN = { x: 0.12, y: 0.18, maxX: 3, maxY: 2 };

const SPRING = {
  shape: { type: "spring", stiffness: 420, damping: 34 },
  glide: { type: "spring", stiffness: 520, damping: 42 },
  press: { type: "spring", stiffness: 640, damping: 26 },
  tilt: { type: "spring", stiffness: 260, damping: 18 },
  label: { type: "spring", stiffness: 300, damping: 30 },
  fade: { type: "spring", stiffness: 380, damping: 36 },
} as const;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

const start = () => {
  const root = document.documentElement;

  const arrow = document.createElement("div");
  arrow.className = "ref-cursor";
  arrow.setAttribute("aria-hidden", "true");
  arrow.innerHTML =
    `<span class="ref-cursor__arrow"><svg viewBox="0 0 20 28" focusable="false"><path d="${ARROW_PATH}"/></svg></span>` +
    `<span class="ref-cursor__glove"><svg viewBox="0 0 30 36" focusable="false">` +
    `<rect class="cuff" x="${GLOVE_CUFF.x}" y="${GLOVE_CUFF.y}" width="${GLOVE_CUFF.width}" height="${GLOVE_CUFF.height}" rx="${GLOVE_CUFF.rx}"/>` +
    `<path class="body" d="${GLOVE_PATH}"/><path class="grooves" d="${GLOVE_GROOVES}"/></svg></span>`;
  const arrowGlyph = arrow.querySelector<HTMLElement>(".ref-cursor__arrow")!;
  const gloveGlyph = arrow.querySelector<HTMLElement>(".ref-cursor__glove")!;
  const pill = document.createElement("div");
  pill.className = "ref-cursor-pill";
  pill.setAttribute("aria-hidden", "true");
  const chip = document.createElement("div");
  chip.className = "ref-cursor-chip";
  chip.setAttribute("aria-hidden", "true");
  document.body.append(pill, chip, arrow);

  // Arrow: x/y are the tip, always exactly the pointer.
  const x = motionValue(0);
  const y = motionValue(0);
  const scale = motionValue(0.6);
  const rotate = motionValue(0);
  const opacity = motionValue(0);
  // Pill: x/y are its centre.
  const pillX = motionValue(0);
  const pillY = motionValue(0);
  const pillW = motionValue(0);
  const pillH = motionValue(0);
  const pillR = motionValue(0);
  const pillOpacity = motionValue(0);
  const pillScale = motionValue(0.92);

  // Chip: x/y are its top-left corner.
  const chipX = motionValue(0);
  const chipY = motionValue(0);
  const chipScale = motionValue(0.8);
  const chipOpacity = motionValue(0);

  const detachChip = styleEffect(chip, { x: chipX, y: chipY, scale: chipScale, opacity: chipOpacity });
  const detachArrow = styleEffect(arrow, { x, y, scale, rotate, opacity });
  const detachPill = styleEffect(pill, {
    x: pillX,
    y: pillY,
    width: pillW,
    height: pillH,
    borderRadius: pillR,
    opacity: pillOpacity,
    scale: pillScale,
  });

  let visible = false;
  let pressed = false;
  let interactive = false;
  let bubble: HTMLElement | null = null;
  let px = 0;
  let py = 0;
  let labels: HTMLElement[] = [];
  let scrollFrame = 0;
  let tiltTimer = 0;
  let label = "";

  const setNativePointerHidden = (hidden: boolean) => root.classList.toggle(ACTIVE_CLASS, hidden);

  const baseScale = () => (pressed ? PRESS_SCALE : 1);

  const show = (on: boolean) => {
    if (visible === on) return;
    visible = on;
    setNativePointerHidden(on);
    animate(opacity, on ? 1 : 0, SPRING.fade);
    animate(scale, on ? baseScale() : 0.6, SPRING.fade);
    if (!on) {
      animate(pillOpacity, 0, SPRING.fade);
      setLabel("");
    }
  };

  // Glyph for the current state: arrow normally, pointing glove over anything clickable
  // (the dock included). Every call retargets the springs and keeps their velocity.
  const restyle = () => {
    const pointing = interactive || bubble !== null;
    animate(scale, baseScale(), pressed ? SPRING.press : SPRING.shape);
    animate(arrowGlyph, { opacity: pointing ? 0 : 1, scale: pointing ? 0.6 : 1 }, SPRING.shape);
    animate(gloveGlyph, { opacity: pointing ? 1 : 0, scale: pointing ? 1 : 0.6 }, SPRING.shape);
  };

  const fitPill = (jump: boolean) => {
    if (!bubble) return;
    const rect = bubble.getBoundingClientRect();
    const h = rect.height + DOCK_INSET * 2;
    const w = rect.width + DOCK_INSET * 2;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (jump) {
      pillX.jump(cx);
      pillY.jump(cy);
      pillW.jump(w);
      pillH.jump(h);
      pillR.jump(h / 2);
    } else {
      animate(pillW, w, SPRING.shape);
      animate(pillH, h, SPRING.shape);
      animate(pillR, h / 2, SPRING.shape);
    }
  };

  const lean = () => {
    if (!bubble) return;
    const rect = bubble.getBoundingClientRect();
    const dx = px - (rect.left + rect.width / 2);
    const dy = py - (rect.top + rect.height / 2);
    animate(pillX, rect.left + rect.width / 2 + clamp(dx * PILL_LEAN.x, PILL_LEAN.maxX), SPRING.glide);
    animate(pillY, rect.top + rect.height / 2 + clamp(dy * PILL_LEAN.y, PILL_LEAN.maxY), SPRING.glide);
    labels.forEach((label) =>
      animate(
        label,
        { x: clamp(dx * LABEL_LEAN.x, LABEL_LEAN.maxX), y: clamp(dy * LABEL_LEAN.y, LABEL_LEAN.maxY) },
        SPRING.label,
      ),
    );
  };

  const releaseLabels = () => {
    labels.forEach((label) => animate(label, { x: 0, y: 0 }, SPRING.label));
    labels = [];
  };

  const dockTo = (next: HTMLElement) => {
    if (bubble === next) return;
    releaseLabels();
    // Entering from outside: the pill appears already fitted, then fades and scales in.
    const fresh = bubble === null;
    bubble = next;
    labels = Array.from(next.children) as HTMLElement[];
    fitPill(fresh);
    if (fresh) {
      animate(pillOpacity, 1, SPRING.fade);
      animate(pillScale, 1, SPRING.shape);
      restyle();
    }
    lean();
  };

  const undock = () => {
    if (!bubble) return;
    bubble = null;
    releaseLabels();
    animate(pillOpacity, 0, SPRING.fade);
    animate(pillScale, 0.92, SPRING.shape);
    restyle();
  };

  // The whole dock is one docking zone: its padding, the gap before "TXT" and the thumb
  // resolve to the nearest bubble, so the pill never drops out between bubbles.
  const bubbleAt = (target: Element | null): HTMLElement | null => {
    const direct = target?.closest<HTMLElement>(DOCK_BUBBLE);
    if (direct) return direct;

    const dock = target?.closest<HTMLElement>(DOCK);
    if (!dock) return null;

    let nearest: HTMLElement | null = null;
    let nearestGap = Infinity;
    dock.querySelectorAll<HTMLElement>("button").forEach((button) => {
      const rect = button.getBoundingClientRect();
      const gap = Math.max(rect.left - px, px - rect.right, 0);
      if (gap < nearestGap) {
        nearest = button;
        nearestGap = gap;
      }
    });
    return nearest;
  };

  // The chip sits under the glove, or above the fingertip when there is no room below.
  const placeChip = (jump: boolean) => {
    if (!label) return;
    const { offsetWidth: w, offsetHeight: h } = chip;
    const flip = py + CHIP.dy + h > innerHeight - CHIP.edge;
    const tx = Math.max(CHIP.edge, Math.min(px + CHIP.cx - w / 2, innerWidth - w - CHIP.edge));
    const ty = flip ? py - h - 14 : py + CHIP.dy;
    chip.style.transformOrigin = flip ? "50% 100%" : "50% 0";
    if (jump) {
      chipX.jump(tx);
      chipY.jump(ty);
      return;
    }
    animate(chipX, tx, SPRING.glide);
    animate(chipY, ty, SPRING.glide);
  };

  const setLabel = (next: string) => {
    if (next === label) return;
    const appearing = label === "";
    label = next;
    if (!next) {
      animate(chipOpacity, 0, SPRING.fade);
      animate(chipScale, 0.8, SPRING.shape);
      return;
    }
    chip.textContent = next;
    placeChip(appearing);
    animate(chipOpacity, 1, SPRING.fade);
    animate(chipScale, 1, SPRING.shape);
  };

  const resolve = (target: Element | null) => {
    if (target?.closest(NATIVE_ZONE)) {
      if (bubble) undock();
      setLabel("");
      show(false);
      return;
    }

    show(true);
    const next = bubbleAt(target);
    if (next) {
      setLabel("");
      dockTo(next);
      return;
    }
    setLabel(target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor?.trim() ?? "");

    const wasInteractive = interactive;
    interactive = Boolean(target?.closest(INTERACTIVE));
    if (bubble) undock();
    else if (wasInteractive !== interactive) restyle();
  };

  // Tilt follows horizontal speed and springs back once the pointer rests.
  const tilt = (dx: number) => {
    animate(rotate, clamp(dx * TILT.perPx, TILT.max), SPRING.tilt);
    window.clearTimeout(tiltTimer);
    tiltTimer = window.setTimeout(() => animate(rotate, 0, SPRING.tilt), TILT.settleMs);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") {
      show(false);
      return;
    }
    const first = !visible;
    const dx = event.clientX - px;
    px = event.clientX;
    py = event.clientY;
    // The tip is exactly under the hotspot, never eased.
    x.jump(px);
    y.jump(py);
    resolve(event.target as Element | null);
    placeChip(false);
    if (!first) tilt(dx);
    if (bubble) {
      lean();
      // A bubble can vanish under a resting pointer (e.g. switching to the text version).
      if (!bubble.isConnected || bubble.getClientRects().length === 0) undock();
    }
  };

  // Scrolling moves content under a resting pointer without any pointer event.
  const onScroll = () => {
    if (scrollFrame || !visible) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      resolve(document.elementFromPoint(px, py));
    });
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pressed = true;
    restyle();
    if (bubble) animate(pillScale, 0.94, SPRING.press);
  };

  const onPointerUp = () => {
    pressed = false;
    restyle();
    if (bubble) animate(pillScale, 1, SPRING.press);
  };

  const onLeave = (event: PointerEvent) => {
    if (event.relatedTarget) return;
    if (bubble) undock();
    show(false);
  };

  const onResize = () => fitPill(false);

  addEventListener("pointermove", onPointerMove, { passive: true });
  addEventListener("pointerdown", onPointerDown, { passive: true });
  addEventListener("pointerup", onPointerUp, { passive: true });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  root.addEventListener("pointerout", onLeave);

  return () => {
    removeEventListener("pointermove", onPointerMove);
    removeEventListener("pointerdown", onPointerDown);
    removeEventListener("pointerup", onPointerUp);
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onResize);
    root.removeEventListener("pointerout", onLeave);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    window.clearTimeout(tiltTimer);
    releaseLabels();
    labels.forEach((label) => label.style.removeProperty("transform"));
    detachArrow();
    detachPill();
    detachChip();
    setNativePointerHidden(false);
    arrow.remove();
    pill.remove();
    chip.remove();
  };
};

/** Mounts the cursor when the visitor's setup allows it and follows changes to that setup. */
export const mountCursor = () => {
  const disabled = matchMedia(DISABLED);
  const fine = matchMedia("(pointer: fine)");
  let stop: (() => void) | null = null;

  const sync = () => {
    const allowed = fine.matches && !disabled.matches;
    if (allowed && !stop) stop = start();
    if (!allowed && stop) {
      stop();
      stop = null;
    }
  };

  disabled.addEventListener("change", sync);
  fine.addEventListener("change", sync);
  sync();

  return () => {
    disabled.removeEventListener("change", sync);
    fine.removeEventListener("change", sync);
    stop?.();
    stop = null;
  };
};
