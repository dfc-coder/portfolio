import type { IsoEdge, IsoNode, IsoScene } from "../experiences/systems-projects";

// True 2:1 isometric projection. Grid (col, row) -> screen (x, y); z lifts a point up.
// Anchor: a node's (col, row) is the centre of its footprint on the floor.
export const TILE = 48;
export const FOOTPRINT = 0.78;

const KIND_HEIGHT = { block: 62, cylinder: 52, slab: 12 } as const;

export type GridPoint = { col: number; row: number };
export type ScreenPoint = { x: number; y: number };

export const project = (col: number, row: number, z = 0): ScreenPoint => ({
  x: (col - row) * TILE,
  y: ((col + row) * TILE) / 2 - z,
});

export const unproject = (x: number, y: number): GridPoint => ({
  col: (x / TILE + y / (TILE / 2)) / 2,
  row: (y / (TILE / 2) - x / TILE) / 2,
});

export type CompiledIsoNode = IsoNode & {
  x: number;
  y: number;
  height: number;
  halfWidth: number;
  halfHeight: number;
};

export type CompiledIsoEdge = IsoEdge & {
  points: GridPoint[];
  screen: ScreenPoint[];
  d: string;
  heads: string[];
  labelX: number;
  labelY: number;
};

export type CompiledIsoScene = {
  nodes: CompiledIsoNode[];
  edges: CompiledIsoEdge[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  maxStep: number;
};

const GAP = 0.12; // floor clearance between an edge and a footprint, in tiles
const HEAD_LENGTH = 11;
const HEAD_HALF = 5;
const BOUNDS_PAD = 14;
const PILL_GAP = 12;
const PILL_ROOM = 34;
const PILL_BELOW = 32;

// Pill labels sit to the left of cylinders and slabs; width is estimated from the text.
export const BADGE_ROOM = 24;
export const pillWidth = (label: string, numbered = false) =>
  Math.round(label.length * 7.4 + 24 + (numbered ? 22 : 0));

const arrowHead = (tip: ScreenPoint, from: ScreenPoint): string => {
  const length = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
  const ux = (tip.x - from.x) / length;
  const uy = (tip.y - from.y) / length;
  const bx = tip.x - ux * HEAD_LENGTH;
  const by = tip.y - uy * HEAD_LENGTH;
  const f = (n: number) => n.toFixed(2);
  return `${f(tip.x)},${f(tip.y)} ${f(bx - uy * HEAD_HALF)},${f(by + ux * HEAD_HALF)} ${f(bx + uy * HEAD_HALF)},${f(by - ux * HEAD_HALF)}`;
};

// An arrowhead on the back side of a block (the path comes from a smaller col/row) would hide
// behind the block's silhouette, so it stops one footprint away instead of at the footprint edge.
const endpointClearance = (arrow: boolean, onBackSide: boolean) =>
  arrow && onBackSide ? FOOTPRINT + 0.1 : FOOTPRINT / 2 + GAP;

// Edge pills sit beside the longest leg, on its upper side, so they never cover the shaft or a head.
const LABEL_OFFSET = 17;
const labelAnchor = (screen: ScreenPoint[]) => {
  let [a, b] = screen;
  for (let i = 2; i < screen.length; i += 1) {
    const [p, q] = [screen[i - 1], screen[i]];
    if (Math.hypot(q.x - p.x, q.y - p.y) > Math.hypot(b.x - a.x, b.y - a.y)) [a, b] = [p, q];
  }
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  let nx = -(b.y - a.y) / length;
  let ny = (b.x - a.x) / length;
  if (ny > 0) [nx, ny] = [-nx, -ny];
  return {
    labelX: (a.x + b.x) / 2 + nx * LABEL_OFFSET,
    labelY: (a.y + b.y) / 2 + ny * LABEL_OFFSET,
  };
};

const axisOf = (a: GridPoint, b: GridPoint) =>
  a.row === b.row && a.col !== b.col ? "col" : a.col === b.col && a.row !== b.row ? "row" : null;

// Edges run along grid axes only, with at most one bend. Each leg is checked, so a diagonal
// can never be drawn by accident.
const routeEdge = (from: IsoNode, to: IsoNode, via: GridPoint | undefined, both: boolean): GridPoint[] => {
  const corners: GridPoint[] = [from, ...(via ? [via] : []), to];
  const first = axisOf(corners[0], corners[1]);
  const last = axisOf(corners[corners.length - 2], corners[corners.length - 1]);
  const legs = corners.slice(1).map((c, i) => axisOf(corners[i], c));
  if (!first || !last || legs.some((axis) => !axis)) {
    throw new Error(`Edge ${from.id} -> ${to.id} is not axis-aligned on the iso grid.`);
  }

  const startDir = Math.sign(corners[1][first] - from[first]);
  const start = { ...from, [first]: from[first] + startDir * endpointClearance(both, startDir < 0) };
  const prev = corners[corners.length - 2];
  const endDir = Math.sign(to[last] - prev[last]);
  const end = { ...to, [last]: to[last] - endDir * endpointClearance(true, endDir > 0) };
  return [
    { col: start.col, row: start.row },
    ...(via ? [{ col: via.col, row: via.row }] : []),
    { col: end.col, row: end.row },
  ];
};

export const compileIsoScene = (scene: IsoScene): CompiledIsoScene => {
  const nodes: CompiledIsoNode[] = scene.nodes
    .map((node) => {
      const { x, y } = project(node.col, node.row);
      return {
        ...node,
        x,
        y,
        height: KIND_HEIGHT[node.kind],
        halfWidth: FOOTPRINT * TILE,
        halfHeight: (FOOTPRINT * TILE) / 2,
      };
    })
    // Back to front: larger col + row is nearer the viewer.
    .sort((a, b) => a.col + a.row - (b.col + b.row) || a.row - b.row);

  const byId = new Map(nodes.map((node) => [node.id, node]));

  const edges: CompiledIsoEdge[] = scene.edges.map((edge) => {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) throw new Error(`Unknown iso node in edge ${edge.from} -> ${edge.to}.`);

    const link = edge.kind === "link";
    const points = routeEdge(from, to, edge.via, Boolean(edge.both));
    const screen = points.map((p) => project(p.col, p.row));
    const [a, b] = [screen[0], screen[screen.length - 1]];
    const heads = link ? [] : [arrowHead(b, screen[screen.length - 2])];
    if (edge.both && !link) heads.push(arrowHead(a, screen[1]));

    return {
      ...edge,
      points,
      screen,
      d: screen.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" "),
      heads,
      ...labelAnchor(screen),
    };
  });

  // Pills extend the sheet: beside a node (left), or centred over/under it.
  const bounds = nodes.reduce(
    (box, n) => {
      const pill = n.kind === "block" ? undefined : (n.pill ?? "left");
      const width = pillWidth(n.label, Boolean(n.n));
      const centred = pill === "above" || pill === "below";
      return {
        minX: Math.min(
          box.minX,
          n.x - Math.max(n.halfWidth, centred ? width / 2 : 0) - (pill === "left" ? PILL_GAP + width : 0),
        ),
        maxX: Math.max(box.maxX, n.x + Math.max(n.halfWidth, centred ? width / 2 : 0)),
        minY: Math.min(
          box.minY,
          n.y - n.height - n.halfHeight - (pill === "above" ? PILL_ROOM : n.n && !pill ? BADGE_ROOM : 0),
        ),
        maxY: Math.max(box.maxY, n.y + n.halfHeight + (pill === "below" ? PILL_BELOW : 0)),
      };
    },
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
  );
  for (const { screen } of edges) {
    for (const p of screen) {
      bounds.minX = Math.min(bounds.minX, p.x);
      bounds.maxX = Math.max(bounds.maxX, p.x);
      bounds.minY = Math.min(bounds.minY, p.y);
      bounds.maxY = Math.max(bounds.maxY, p.y);
    }
  }
  if (nodes.length) {
    bounds.minX -= BOUNDS_PAD;
    bounds.maxX += BOUNDS_PAD;
    bounds.minY -= BOUNDS_PAD;
    bounds.maxY += BOUNDS_PAD;
  }

  const maxStep = Math.max(0, ...nodes.map((n) => n.step), ...edges.map((e) => e.step));
  return { nodes, edges, bounds, maxStep };
};
