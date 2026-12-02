import {
  damp,
  frameDeltaSeconds,
  springStep,
  type SpringConfig,
  type SpringState,
} from "../motion/inertia";
import { narrativeModel } from "./narrative-model";
import { syncRailState } from "./rail-state";
import {
  handoffGlide,
  handoffOffset,
  lockRailInput,
  registerRailHandoff,
  unlockRailInput,
  type RailHandoff,
} from "./rail-handoff";
import { narrativeRuntime, type NarrativeState } from "./narrative-runtime";
import { experiences } from "./trajectory-data";

// Each role rests for the first/last slice of its scroll span and travels in between.
// Short rests and a cubic ease keep the peak speed of the handoff near 1.8x the scroll speed
// (it was 2.5x), so the move reads as a glide instead of a snap.
const COLLECTION_HOLD_END = 0.10;
const COLLECTION_TRAVEL_END = 0.92;
const PARALLAX_SETTLE_EPSILON = 0.0004;
const VELOCITY_SETTLE_EPSILON = 0.0015;
const MOBILE_BREAKPOINT = "(max-width: 680px)";

const PARALLAX_LAYERS = [
  "years",
  "eyebrow",
  "role",
  "context",
  "summary",
  "tags",
  "counter",
] as const;

type ParallaxLayer = (typeof PARALLAX_LAYERS)[number];

type LayerConfig = SpringConfig & {
  lead: number;
};

// One shared feel: every layer is critically damped (no overshoot, no bounce) and the layers sit in a
// narrow frequency band. Depth comes from how far each layer travels (see layerTravel), not from layers
// answering at different times, so the stack stays in phase. `lead` only nudges a layer along the scroll
// velocity; it stays small so the layers never drift more than ~0.1 of an entry apart.
const PARALLAX_CONFIG: Record<ParallaxLayer, LayerConfig> = {
  years: { frequency: 1.9, damping: 1, lead: -0.012, maxVelocity: 5.0 },
  eyebrow: { frequency: 2.9, damping: 1, lead: 0.008, maxVelocity: 7.0 },
  role: { frequency: 3.0, damping: 1, lead: 0.012, maxVelocity: 8.0 },
  context: { frequency: 2.6, damping: 1, lead: 0, maxVelocity: 6.0 },
  summary: { frequency: 2.4, damping: 1, lead: -0.004, maxVelocity: 5.5 },
  tags: { frequency: 2.25, damping: 1, lead: -0.008, maxVelocity: 5.0 },
  counter: { frequency: 2.5, damping: 1, lead: 0, maxVelocity: 6.0 },
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const smoother = (value: number) => {
  const x = clamp01(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

const smoothstep = (value: number) => {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};

const range = (value: number, start: number, end: number) =>
  smoother((value - start) / (end - start));

const collectionPosition = (nodePosition: number, startNode: number, count: number) => {
  const lastIndex = count - 1;
  const raw = Math.min(lastIndex, Math.max(0, nodePosition - startNode));
  if (raw >= lastIndex) return lastIndex;

  const index = Math.floor(raw);
  const local = raw - index;
  if (local <= COLLECTION_HOLD_END) return index;
  if (local >= COLLECTION_TRAVEL_END) return index + 1;
  return index + smoothstep(
    (local - COLLECTION_HOLD_END) /
      (COLLECTION_TRAVEL_END - COLLECTION_HOLD_END),
  );
};

// Two role titles never read well on top of each other. The envelope is centred just past the halfway
// point (distance 0.5), so during a handoff the outgoing role fades out first, the stage dips to a
// soft low (~0.3), and the incoming role rises: a breath between roles instead of a 50/50 double exposure.
// On mobile the viewport narrows the envelope further.
const entryPresence = (distance: number, compact: boolean) =>
  compact
    ? smoother(clamp01((0.60 - distance) / 0.30))
    : smoother(clamp01((0.66 - distance) / 0.42));

const layerTravel = (offset: number, distance: number) =>
  offset * distance * (offset < 0 ? 0.82 : 1);

export const mountTrajectoryExperience = () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => undefined;

  const compactQuery = matchMedia(MOBILE_BREAKPOINT);
  const stage = document.querySelector<HTMLElement>(".ref-stage");
  const career = document.querySelector<HTMLElement>(".ref-scene--career");
  if (!stage || !career) return () => undefined;

  const root = career.querySelector<HTMLElement>(".trajectory-experience");
  const intro = career.querySelector<HTMLElement>(".trajectory-intro");
  const header = career.querySelector<HTMLElement>(".trajectory-header");
  const axis = career.querySelector<HTMLElement>(".trajectory-axis");
  const yearNodes = Array.from(career.querySelectorAll<HTMLElement>(".trajectory-year"));
  const entries = Array.from(career.querySelectorAll<HTMLElement>(".trajectory-entry"));
  // Layers are cached once and animated with inline translate/opacity only: both are compositor
  // properties, so a frame costs no layout and no text repaint. (Colour alphas and custom properties
  // that fed `calc()` used to repaint every glyph and restyle the whole subtree on every frame.)
  const layers = entries.map((entry) => ({
    eyebrow: entry.querySelector<HTMLElement>(".trajectory-entry__eyebrow"),
    role: entry.querySelector<HTMLElement>("h3"),
    context: entry.querySelector<HTMLElement>(".trajectory-entry__context"),
    summary: entry.querySelector<HTMLElement>(".trajectory-entry__statement"),
    tags: entry.querySelector<HTMLElement>(".trajectory-entry__focus"),
  }));
  // Fully faded entries are skipped; this remembers which ones were last drawn.
  const drawn = entries.map(() => true);
  const counterTrack = career.querySelector<HTMLElement>(".trajectory-counter__track");

  if (!root || !intro || !header || !axis || !counterTrack) {
    return () => undefined;
  }

  const { careerStartNode, chapterSystemsNode } = narrativeModel;
  const initialPosition = collectionPosition(
    narrativeRuntime.getState().node,
    careerStartNode,
    experiences.length,
  );

  let targetPosition = initialPosition;
  let driveVelocity = 0;

  // A rail click hands off between two roles; while it runs the layer springs travel 0 -> 1.
  let handoff: RailHandoff | null = null;
  const offsetOf = (index: number, value: number) =>
    handoff ? handoffOffset(handoff, index, value) : index - value;
  const positionOf = (value: number) => (handoff ? handoffGlide(handoff, value) : value);
  const endHandoff = () => {
    handoff = null;
    unlockRailInput();
  };
  let inputLastTime = performance.now();
  let latestContentReveal = 0;
  // Before the chapter (-1) and after it (1) every output below is a constant, so once the
  // scroll has settled into one of those zones there is nothing left to write.
  let lastZone: -1 | 0 | 1 | null = null;
  const stageValues = new Map<string, string>();
  const setStageVar = (name: string, value: string) => {
    if (stageValues.get(name) === value) return;
    stageValues.set(name, value);
    stage.style.setProperty(name, value);
  };
  let motionFrame = 0;
  let motionLastTime = performance.now();

  const layerStates = Object.fromEntries(
    PARALLAX_LAYERS.map((layer) => [
      layer,
      { value: initialPosition, velocity: 0 } satisfies SpringState,
    ]),
  ) as Record<ParallaxLayer, SpringState>;

  const renderParallax = (time: number) => {
    motionFrame = 0;
    const dt = frameDeltaSeconds(time, motionLastTime);
    motionLastTime = time;
    driveVelocity = damp(driveVelocity, 0, 5.8, dt);

    const compact = compactQuery.matches;
    const travelScale = compact ? 0.62 : 1;
    const velocityScale = compact ? 0.52 : 1;

    let maxLag = 0;
    let maxVelocity = 0;

    PARALLAX_LAYERS.forEach((layer) => {
      const config = PARALLAX_CONFIG[layer];
      const lead = compact ? config.lead * 0.66 : config.lead;
      const drivenTarget = (handoff ? 1 : targetPosition) + driveVelocity * lead;
      const next = springStep(layerStates[layer], drivenTarget, config, dt);
      layerStates[layer] = next;
      maxLag = Math.max(maxLag, Math.abs(drivenTarget - next.value));
      maxVelocity = Math.max(maxVelocity, Math.abs(next.velocity));
    });

    const settled =
      Math.abs(driveVelocity) < VELOCITY_SETTLE_EPSILON &&
      maxLag < PARALLAX_SETTLE_EPSILON &&
      maxVelocity < VELOCITY_SETTLE_EPSILON;

    if (settled) {
      endHandoff();
      PARALLAX_LAYERS.forEach((layer) => {
        layerStates[layer].value = targetPosition;
        layerStates[layer].velocity = 0;
      });
      driveVelocity = 0;
    }

    const timelineProgress =
      experiences.length > 1
        ? positionOf(layerStates.years.value) / (experiences.length - 1)
        : 0;
    // On the rail itself, not the stage: a custom property on the stage restyles every scene.
    axis.style.setProperty("--trajectory-timeline-progress", timelineProgress.toFixed(4));

    yearNodes.forEach((element, index) => {
      const offset = index - positionOf(layerStates.years.value);
      element.style.setProperty("--year-focus", Math.exp(-(offset * offset) * 3.45).toFixed(4));
    });

    // Opacity floor + focus gain per layer: the old colour alphas, now on the layer as a whole.
    const fade = (focus: number, floor: number) => (floor + (1 - floor) * focus).toFixed(3);
    const drift = (offset: number, travel: number, velocity: number, gain: number) =>
      layerTravel(offset, travel * travelScale) - velocity * gain * velocityScale;

    entries.forEach((element, index) => {
      const roleOffset = offsetOf(index, layerStates.role.value);
      const presence = entryPresence(Math.abs(roleOffset), compact);

      // Out of sight and already cleared: nothing to write.
      if (presence <= 0.001) {
        if (drawn[index]) {
          element.style.visibility = "hidden";
          element.style.opacity = "0";
          drawn[index] = false;
        }
        return;
      }
      drawn[index] = true;

      const layer = layers[index];
      const { role, eyebrow, context, summary, tags } = layerStates;

      element.style.visibility = "visible";
      element.style.opacity = (latestContentReveal * presence).toFixed(3);
      element.style.setProperty(
        "--entry-x",
        `${(
          ((roleOffset < 0 ? roleOffset * 0.22 : roleOffset * -0.28) - role.velocity * 0.018) *
          (compact ? 0.44 : 1)
        ).toFixed(3)}vw`,
      );

      if (layer.role) {
        layer.role.style.translate = `0 ${drift(roleOffset, 6.25, role.velocity, 0.11).toFixed(3)}vh`;
        layer.role.style.opacity = fade(presence, 0.1);
      }
      if (layer.eyebrow) {
        layer.eyebrow.style.translate = `0 ${drift(offsetOf(index, eyebrow.value), 4.45, eyebrow.velocity, 0.07).toFixed(3)}vh`;
        layer.eyebrow.style.opacity = fade(presence, 0.3);
      }
      if (layer.context) {
        layer.context.style.translate = `0 ${drift(offsetOf(index, context.value), 3.0, context.velocity, 0.045).toFixed(3)}vh`;
        layer.context.style.opacity = fade(presence, 0.32);
      }
      if (layer.summary) {
        layer.summary.style.translate = `0 ${drift(offsetOf(index, summary.value), 2.25, summary.velocity, 0.032).toFixed(3)}vh`;
        layer.summary.style.opacity = fade(presence, 0.2);
      }
      if (layer.tags) {
        layer.tags.style.translate = `0 ${drift(offsetOf(index, tags.value), 1.7, tags.velocity, 0.024).toFixed(3)}vh`;
        layer.tags.style.opacity = fade(presence, 0.3);
      }
    });

    counterTrack.style.transform = `translate3d(0, ${(-positionOf(layerStates.counter.value)).toFixed(4)}em, 0)`;

    if (!settled) {
      motionFrame = requestAnimationFrame(renderParallax);
    }
  };

  const requestParallaxRender = () => {
    if (motionFrame) return;
    motionLastTime = performance.now();
    motionFrame = requestAnimationFrame(renderParallax);
  };

  const beginHandoff = (to: number) => {
    const from = Math.round(targetPosition);
    if (handoff || narrativeRuntime.getState().scene !== "career" || from === to) return false;
    handoff = { from, to };
    PARALLAX_LAYERS.forEach((layer) => {
      layerStates[layer] = { value: 0, velocity: 0 };
    });
    driveVelocity = 0;
    lockRailInput();
    requestParallaxRender();
    return true;
  };
  const unregisterHandoff = registerRailHandoff("trajectory", beginHandoff);

  const renderNarrative = (state: NarrativeState) => {
    const node = state.node;

    const heroExit = range(node, 0.10, 0.86);
    const cueExit = range(node, 0.24, 1.06);
    const cueHandoff = range(node, 0.60, 0.78);

    const trajectoryIn = range(node, 0.26, 0.56);
    const trajectoryOut = range(node, chapterSystemsNode - 0.48, chapterSystemsNode + 0.16);
    const trajectoryVisibility = trajectoryIn * (1 - trajectoryOut);

    const introIn = range(node, 0.56, 0.82);
    const introOut = range(node, 1.16, 1.48);
    const introVisibility = introIn * (1 - introOut);

    const axisReveal = range(node, 1.18, 1.52);
    const contentReveal = range(node, 1.34, 1.74);
    const heroShell = 1 - range(node, chapterSystemsNode - 0.62, chapterSystemsNode + 0.12);

    const now = performance.now();
    const inputDt = frameDeltaSeconds(now, inputLastTime);
    const nextPosition = collectionPosition(node, careerStartNode, experiences.length);
    const rawVelocity = clamp((nextPosition - targetPosition) / inputDt, -5, 5);
    // Someone scrolled away mid-handoff: abandon it and follow the scroll.
    if (handoff && Math.abs(nextPosition - handoff.to) > 0.05) {
      endHandoff();
      PARALLAX_LAYERS.forEach((layer) => {
        layerStates[layer] = { value: nextPosition, velocity: 0 };
      });
    }
    driveVelocity = handoff ? 0 : damp(driveVelocity, rawVelocity, 14, inputDt);
    targetPosition = nextPosition;
    inputLastTime = now;

    // A menu jump lands under the covering plate: teleport, don't sweep every entry.
    if (document.documentElement.classList.contains("is-section-covering")) {
      driveVelocity = 0;
      PARALLAX_LAYERS.forEach((layer) => {
        layerStates[layer] = { value: nextPosition, velocity: 0 };
      });
    }
    latestContentReveal = contentReveal;

    const zone = node < 0.08 ? -1 : node > chapterSystemsNode + 0.2 ? 1 : 0;
    const unchanged = zone !== 0 && zone === lastZone;
    lastZone = zone;
    if (unchanged) return;

    stage.dataset.trajectory = node > 0.12 && node < chapterSystemsNode + 0.18 ? "true" : "false";
    setStageVar("--trajectory-hero-exit", heroExit.toFixed(5));
    setStageVar("--trajectory-cue-exit", cueExit.toFixed(5));
    setStageVar("--trajectory-cue-handoff-opacity", ((1 - cueExit) * (1 - cueHandoff)).toFixed(5));
    setStageVar("--trajectory-visibility", trajectoryVisibility.toFixed(5));
    setStageVar("--trajectory-intro", introVisibility.toFixed(5));
    setStageVar("--trajectory-intro-in", introIn.toFixed(5));
    setStageVar("--trajectory-intro-out", introOut.toFixed(5));
    setStageVar("--trajectory-axis-reveal", axisReveal.toFixed(5));
    setStageVar("--trajectory-content", contentReveal.toFixed(5));
    setStageVar("--trajectory-hero-shell", heroShell.toFixed(5));

    root.style.opacity = trajectoryVisibility.toFixed(5);
    intro.style.opacity = introVisibility.toFixed(5);
    intro.style.transform = `translate3d(0, ${((1 - introIn) * 34 - introOut * 42).toFixed(2)}px, 0)`;

    header.style.opacity = (contentReveal * trajectoryVisibility).toFixed(5);
    header.style.transform = `translate3d(0, ${(10 * (1 - contentReveal)).toFixed(2)}px, 0)`;
    axis.style.opacity = (axisReveal * trajectoryVisibility).toFixed(5);
    syncRailState(axis, yearNodes, targetPosition, axisReveal * trajectoryVisibility >= 0.5);

    requestParallaxRender();
  };

  const onCompactChange = () => requestParallaxRender();
  compactQuery.addEventListener("change", onCompactChange);
  const unsubscribe = narrativeRuntime.subscribe(renderNarrative);

  return () => {
    unregisterHandoff();
    endHandoff();
    unsubscribe();
    compactQuery.removeEventListener("change", onCompactChange);
    if (motionFrame) cancelAnimationFrame(motionFrame);
    delete stage.dataset.trajectory;
    [
      "--trajectory-hero-exit",
      "--trajectory-cue-exit",
      "--trajectory-cue-handoff-opacity",
      "--trajectory-visibility",
      "--trajectory-intro",
      "--trajectory-intro-in",
      "--trajectory-intro-out",
      "--trajectory-axis-reveal",
      "--trajectory-content",
      "--trajectory-hero-shell",
    ].forEach((property) => stage.style.removeProperty(property));
    axis.style.removeProperty("--trajectory-timeline-progress");
  };
};