<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  FOOTPRINT,
  TILE,
  compileIsoScene,
  pillWidth,
  type CompiledIsoNode,
} from "../../graph/iso-scene";
import { ISO_ICONS } from "../../graph/iso-icons";
import type { IsoTone, SystemProject } from "../../experiences/systems-projects";
import { ui } from "../../i18n/ui";
import "./iso-diagram.css";

const props = defineProps<{ project: SystemProject }>();

const scene = computed(() => compileIsoScene(props.project.iso!));
const viewBox = computed(() => {
  const { minX, minY, maxX, maxY } = scene.value.bounds;
  return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
});

const description = computed(() => {
  const { nodes, edges } = scene.value;
  const names = new Map(nodes.map((node) => [node.id, node.label]));
  // Nodes sharing a number are parallel steps of one stage.
  const stages = new Map<number, string[]>();
  for (const node of [...nodes].sort((a, b) => a.step - b.step)) {
    if (node.n) stages.set(node.n, [...(stages.get(node.n) ?? []), node.label]);
  }
  const path = [...stages.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, labels]) => (labels.length > 1 ? `${labels.join(` ${ui.diagram.and} `)} ${ui.diagram.parallel}` : labels[0]));
  const branch = edges.filter((edge) => edge.kind === "fail" || edge.kind === "link");
  const parts = branch.map((edge) => {
    const verb = edge.kind === "link" ? ui.diagram.dependsOn : ui.diagram.onFailure;
    return `${names.get(edge.from)} ${verb} ${names.get(edge.to)}${edge.label ? ` (${edge.label})` : ""}`;
  });
  return `${ui.diagram.flow}: ${path.join(`, ${ui.diagram.then} `)}.${parts.length ? ` ${ui.diagram.branches}: ${parts.join("; ")}.` : ""}`;
});

// Build progress arrives as --graph-build (0..1). Every node and edge gets a start offset
// so the scene assembles in step order and is complete when the build reaches 1.
const stepDelay = computed(() => 0.55 / (scene.value.maxStep + 0.5));
const nodeStyle = (node: CompiledIsoNode) => ({ "--s": (node.step * stepDelay.value).toFixed(4) });
const edgeStyle = (step: number) => ({ "--s": ((step + 0.5) * stepDelay.value).toFixed(4) });

// Faces of the extruded footprint, relative to the node's floor centre.
const faces = (node: CompiledIsoNode) => {
  const { halfWidth: w, halfHeight: h, height: z } = node;
  const top = [`0,${-h - z}`, `${w},${-z}`, `0,${h - z}`, `${-w},${-z}`].join(" ");
  const left = [`${-w},${-z}`, `0,${h - z}`, `0,${h}`, `${-w},0`].join(" ");
  const right = [`0,${h - z}`, `${w},${-z}`, `${w},0`, `0,${h}`].join(" ");
  return { top, left, right };
};

const cylinder = (node: CompiledIsoNode) => {
  const rx = node.halfWidth * 0.78;
  const ry = rx / 2;
  const z = node.height;
  return {
    rx,
    ry,
    left: `M ${-rx} ${-z} L ${-rx} 0 A ${rx} ${ry} 0 0 0 0 ${ry} L 0 ${-z} Z`,
    right: `M 0 ${-z} L 0 ${ry} A ${rx} ${ry} 0 0 0 ${rx} 0 L ${rx} ${-z} Z`,
  };
};

// Pill origin is its left edge: beside the node, or centred above it.
const pillTransform = (node: CompiledIsoNode) => {
  const width = pillWidth(node.label, Boolean(node.n));
  if (node.pill === "above") {
    return `translate(${node.x - width / 2} ${node.y - node.height - node.halfHeight - 18})`;
  }
  if (node.pill === "below") {
    return `translate(${node.x - width / 2} ${node.y + node.halfHeight + 18})`;
  }
  return `translate(${node.x - node.halfWidth - 12 - width} ${node.y - node.height / 2 + node.halfHeight / 2})`;
};

// Block labels shrink to fit the two visible faces (about 66 units across).
const labelSize = (label: string) => Math.min(14, 66 / (label.length * 0.72));

const ICON_SIZE = 22;
const iconTransform = (node: CompiledIsoNode) =>
  `translate(${-ICON_SIZE / 2} ${-node.height - ICON_SIZE / 2}) scale(${ICON_SIZE / 24})`;

const TONE_FILL: Record<IsoTone, { top: string; left: string; right: string }> = {
  terracotta: { top: "#efb69d", left: "#e0916f", right: "#c9754f" },
  peach: { top: "#f7d9bd", left: "#ecbf96", right: "#dba67c" },
  sage: { top: "#d6e5c8", left: "#b8d2a3", right: "#9dbb88" },
  blue: { top: "#d5e2f3", left: "#b5cae7", right: "#9cb6da" },
  lavender: { top: "#ded5f3", left: "#c6b8e7", right: "#ad9fd4" },
  cream: { top: "#faf4e8", left: "#e9dfca", right: "#d6caaf" },
};
const toneStyle = (tone: IsoTone) => ({
  "--top": TONE_FILL[tone].top,
  "--left": TONE_FILL[tone].left,
  "--right": TONE_FILL[tone].right,
});

// Pulses travel the edges in step order, once per loop. Reduced motion keeps the still scene.
const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
const reduced = ref(reducedQuery.matches);
const syncReduced = () => (reduced.value = reducedQuery.matches);
reducedQuery.addEventListener("change", syncReduced);
onBeforeUnmount(() => reducedQuery.removeEventListener("change", syncReduced));

// The signal only runs while this system is the one in front, and it starts from zero each time it
// arrives: the diagram lands complete, then the packet walks it. The scroll runtime marks the
// project with data-active; the component follows it.
const svg = ref<SVGSVGElement | null>(null);
const active = ref(false);
let activeObserver: MutationObserver | null = null;
onMounted(() => {
  const project = svg.value?.closest<HTMLElement>(".systems-project");
  if (!project) return;
  const sync = () => (active.value = project.dataset.active === "1");
  sync();
  activeObserver = new MutationObserver(sync);
  activeObserver.observe(project, { attributes: true, attributeFilter: ["data-active"] });
});
onBeforeUnmount(() => activeObserver?.disconnect());

// Pointing at a block lights the connections that touch it and quiets the rest.
const hovered = ref<string | null>(null);
const litEdge = (edge: { from: string; to: string }) =>
  hovered.value !== null && (edge.from === hovered.value || edge.to === hovered.value);
const nearHover = (id: string) =>
  hovered.value === null ||
  id === hovered.value ||
  scene.value.edges.some(
    (edge) =>
      (edge.from === hovered.value && edge.to === id) || (edge.to === hovered.value && edge.from === id),
  );

const SEGMENT = 0.9;
const START = 0.7; // seconds after arrival, so the finished diagram is read first
const flowEdges = computed(() =>
  [...scene.value.edges].filter((edge) => edge.kind !== "link").sort((a, b) => a.step - b.step),
);
const loop = computed(() => flowEdges.value.length * SEGMENT + 1.6);
// When the packet reaches each node (seconds into the loop); nodes with no way in light first.
const arrival = computed(() => {
  const times = new Map<string, number>();
  flowEdges.value.forEach((edge, index) => {
    const at = (index + 1) * SEGMENT;
    times.set(edge.to, Math.min(times.get(edge.to) ?? Infinity, at));
  });
  const failTargets = new Set(flowEdges.value.filter((edge) => edge.kind === "fail").map((edge) => edge.to));
  return { times, failTargets };
});
const pingStyle = (node: CompiledIsoNode) => ({
  "--ping-at": `${(START + (arrival.value.times.get(node.id) ?? 0)).toFixed(2)}s`,
  "--ping-loop": `${loop.value.toFixed(2)}s`,
});
const pulses = computed(() =>
  flowEdges.value
    .map((edge, index) => {
      const a = (index * SEGMENT) / loop.value;
      const b = ((index + 1) * SEGMENT) / loop.value;
      return {
        key: `${edge.from}-${edge.to}`,
        d: edge.d,
        motionTimes: `0;${a.toFixed(4)};${b.toFixed(4)};1`,
        showTimes: `0;${a.toFixed(4)};${b.toFixed(4)}`,
        fail: edge.kind === "fail",
      };
    }),
);
</script>

<template>
  <svg
    ref="svg"
    class="iso-graph"
    :class="{ 'has-hover': hovered !== null }"
    :viewBox="viewBox"
    preserveAspectRatio="xMidYMid meet"
    role="img"
    :aria-labelledby="`iso-title-${project.id} iso-desc-${project.id}`"
  >
    <title :id="`iso-title-${project.id}`">{{ project.title }} — {{ ui.diagram.architecture }}</title>
    <desc :id="`iso-desc-${project.id}`">{{ description }}</desc>

    <defs>
      <!-- Lattice vertices sit on integer (col, row), so blocks stand exactly on the grid. -->
      <pattern
        :id="`iso-grid-${project.id}`"
        patternUnits="userSpaceOnUse"
        :width="TILE * 2"
        :height="TILE"
      >
        <path :d="`M 0 0 L ${TILE * 2} ${TILE} M 0 ${TILE} L ${TILE * 2} 0`" class="iso-grid__line" />
      </pattern>
    </defs>

    <rect class="iso-grid" x="-3000" y="-3000" width="6000" height="6000" :fill="`url(#iso-grid-${project.id})`" aria-hidden="true" />

    <g class="iso-edges" aria-hidden="true">
      <g
        v-for="edge in scene.edges"
        :key="`${edge.from}-${edge.to}`"
        class="iso-edge"
        :class="[`is-${edge.kind ?? 'flow'}`, { 'is-lit': litEdge(edge) }]"
        :style="edgeStyle(edge.step)"
      >
        <path class="iso-edge__line" :d="edge.d" :pathLength="edge.kind === 'link' ? undefined : 1" />
        <polygon v-for="head in edge.heads" :key="head" class="iso-edge__head" :points="head" />
      </g>
    </g>

    <g class="iso-nodes" aria-hidden="true">
      <g
        v-for="node in scene.nodes"
        :key="node.id"
        class="iso-node"
        :class="{ 'is-accent': node.accent, 'is-hover': hovered === node.id, 'is-quiet': !nearHover(node.id) }"
        :style="{ ...nodeStyle(node), ...toneStyle(node.tone) }"
        :transform="`translate(${node.x} ${node.y})`"
        @pointerenter="hovered = node.id"
        @pointerleave="hovered = null"
      >
        <g class="iso-node__rise">
          <template v-if="node.kind === 'cylinder'">
            <path class="iso-face iso-face--left" :d="cylinder(node).left" />
            <path class="iso-face iso-face--right" :d="cylinder(node).right" />
            <ellipse class="iso-face iso-face--top" :cx="0" :cy="-node.height" :rx="cylinder(node).rx" :ry="cylinder(node).ry" />
          </template>
          <template v-else>
            <polygon class="iso-face iso-face--left" :points="faces(node).left" />
            <polygon class="iso-face iso-face--right" :points="faces(node).right" />
            <polygon class="iso-face iso-face--top" :points="faces(node).top" />
          </template>

          <template v-if="active && !reduced">
            <ellipse
              v-if="node.kind === 'cylinder'"
              class="iso-ping"
              :class="{ 'is-fail': arrival.failTargets.has(node.id) }"
              :style="pingStyle(node)"
              :cx="0"
              :cy="-node.height"
              :rx="cylinder(node).rx"
              :ry="cylinder(node).ry"
            />
            <polygon
              v-else
              class="iso-ping"
              :class="{ 'is-fail': arrival.failTargets.has(node.id) }"
              :style="pingStyle(node)"
              :points="faces(node).top"
            />
          </template>

          <g class="iso-icon" :transform="iconTransform(node)">
            <path v-for="d in ISO_ICONS[node.icon]" :key="d" :d="d" />
          </g>

          <text
            v-if="node.kind === 'block'"
            class="iso-node__label"
            :style="{ '--fs': labelSize(node.label).toFixed(2) }"
            x="0"
            :y="node.halfHeight - node.height / 2 - 1"
            text-anchor="middle"
            dominant-baseline="middle"
          >{{ node.label }}</text>

          <g v-if="node.kind === 'block' && node.n" class="iso-badge" :transform="`translate(0 ${-node.height - node.halfHeight - 3})`">
            <circle r="10" />
            <text y=".5" text-anchor="middle" dominant-baseline="middle">{{ node.n }}</text>
          </g>
        </g>
      </g>
    </g>

    <g v-if="active && !reduced" class="iso-pulses" aria-hidden="true">
      <circle v-for="pulse in pulses" :key="pulse.key" class="iso-pulse" :class="{ 'is-fail': pulse.fail }" r="5" opacity="0">
        <animateMotion
          :path="pulse.d"
          :dur="`${loop}s`"
          :begin="`${START}s`"
          repeatCount="indefinite"
          calcMode="linear"
          keyPoints="0;0;1;1"
          :keyTimes="pulse.motionTimes"
        />
        <animate
          attributeName="opacity"
          :dur="`${loop}s`"
          :begin="`${START}s`"
          repeatCount="indefinite"
          calcMode="discrete"
          values="0;1;0"
          :keyTimes="pulse.showTimes"
        />
      </circle>
    </g>

    <g class="iso-pills" aria-hidden="true">
      <g
        v-for="node in scene.nodes.filter((item) => item.kind !== 'block')"
        :key="`pill-${node.id}`"
        class="iso-pill"
        :style="nodeStyle(node)"
        :transform="pillTransform(node)"
      >
        <rect class="iso-pill__shadow" :x="2" y="-11" :width="pillWidth(node.label, Boolean(node.n))" height="24" rx="12" />
        <rect class="iso-pill__body" x="0" y="-13" :width="pillWidth(node.label, Boolean(node.n))" height="24" rx="12" />
        <g v-if="node.n" class="iso-badge" transform="translate(13 -1)">
          <circle r="9" />
          <text y=".5" text-anchor="middle" dominant-baseline="middle">{{ node.n }}</text>
        </g>
        <text :x="node.n ? pillWidth(node.label, true) / 2 + 10 : pillWidth(node.label) / 2" y="0" text-anchor="middle" dominant-baseline="middle">{{ node.label }}</text>
      </g>
    </g>

    <g class="iso-edge-labels" aria-hidden="true">
      <g
        v-for="edge in scene.edges.filter((item) => item.label)"
        :key="`label-${edge.from}-${edge.to}`"
        class="iso-edge-label"
        :class="`is-${edge.kind ?? 'flow'}`"
        :style="edgeStyle(edge.step)"
        :transform="`translate(${edge.labelX} ${edge.labelY})`"
      >
        <rect :x="-(edge.label!.length * 6.2 + 16) / 2" y="-9" :width="edge.label!.length * 6.2 + 16" height="18" rx="9" />
        <text x="0" y="0.5" text-anchor="middle" dominant-baseline="middle">{{ edge.label }}</text>
      </g>
    </g>

  </svg>
</template>
