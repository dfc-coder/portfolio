import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFile(resolve(process.cwd(), path), "utf8");

const loadTsModule = async (path) => {
  const { outputText } = ts.transpileModule(await read(path), {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
    fileName: path,
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
};

const iso = await loadTsModule("src/graph/iso-scene.ts");
const { systemsProjects } = await loadTsModule("src/experiences/systems-projects.ts");

const node = (id, col, row, extra = {}) => ({
  id, label: id.toUpperCase(), kind: "block", col, row, tone: "sage", icon: "tools", step: 0, ...extra,
});

test("projection is true 2:1 and round-trips", () => {
  const { x, y } = iso.project(1, 0);
  assert.equal(x, iso.TILE);
  assert.equal(y, iso.TILE / 2);
  for (const [col, row] of [[0, 0], [3, 1], [2.5, 4], [4, 4]]) {
    const p = iso.project(col, row);
    const back = iso.unproject(p.x, p.y);
    assert.ok(Math.abs(back.col - col) < 1e-9 && Math.abs(back.row - row) < 1e-9);
  }
});

test("edges run along grid axes and stop at the node footprints", () => {
  const scene = {
    nodes: [node("a", 0, 0), node("b", 3, 0), node("c", 3, 2)],
    edges: [{ from: "a", to: "b", step: 0 }, { from: "b", to: "c", step: 1 }],
  };
  const compiled = iso.compileIsoScene(scene);
  const [ab, bc] = compiled.edges;

  assert.deepEqual(ab.points.map((p) => p.row), [0, 0]);
  assert.ok(ab.points[0].col > 0.5 && ab.points[1].col < 2.5, "clear of both footprints");
  assert.deepEqual(bc.points.map((p) => p.col), [3, 3]);
  assert.ok(bc.points[0].row > 0.5 && bc.points[1].row < 1.5);
  assert.match(ab.d, /^M [\d.-]+ [\d.-]+ L [\d.-]+ [\d.-]+$/);
});

test("off-axis edges and unknown nodes fail explicitly", () => {
  assert.throws(
    () => iso.compileIsoScene({ nodes: [node("a", 0, 0), node("b", 2, 2)], edges: [{ from: "a", to: "b", step: 0 }] }),
    /axis/,
  );
  assert.throws(
    () => iso.compileIsoScene({ nodes: [node("a", 0, 0)], edges: [{ from: "a", to: "zz", step: 0 }] }),
    /Unknown/,
  );
});

test("nodes are depth-sorted back to front and bounds contain every node", () => {
  const compiled = iso.compileIsoScene({
    nodes: [node("front", 4, 4), node("back", 0, 0), node("mid", 2, 2)],
    edges: [],
  });
  assert.deepEqual(compiled.nodes.map((n) => n.id), ["back", "mid", "front"]);
  for (const n of compiled.nodes) {
    assert.ok(n.x >= compiled.bounds.minX && n.x <= compiled.bounds.maxX);
    assert.ok(n.y >= compiled.bounds.minY && n.y <= compiled.bounds.maxY);
  }
});

test("every system has an isometric scene that compiles", () => {
  assert.equal(systemsProjects.length, 8);
  for (const project of systemsProjects) {
    assert.ok(project.iso, `${project.id} has an iso scene`);
    const compiled = iso.compileIsoScene(project.iso);
    assert.ok(compiled.nodes.length >= 6, `${project.id} has enough nodes`);
    assert.ok(compiled.bounds.maxX > compiled.bounds.minX && compiled.bounds.maxY > compiled.bounds.minY);
  }
  const agent = iso.compileIsoScene(systemsProjects[0].iso);
  assert.equal(agent.nodes.length, 7);
  assert.ok(agent.edges.some((edge) => edge.from === "incomplete" && edge.to === "exit"), "incomplete scans end in exit 2");
});

test("every scene reads as a flow: one entry, a numbered path ending in an output, typed side branches", () => {
  for (const project of systemsProjects) {
    const { nodes, edges } = project.iso;
    const kind = (edge) => edge.kind ?? "flow";
    const label = `system ${project.id}`;
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const linked = new Set(edges.filter((e) => kind(e) === "link").flatMap((e) => [e.from, e.to]));
    const branchOnly = new Set(
      nodes.filter((n) => !n.n && (edges.some((e) => kind(e) === "fail" && e.to === n.id) || linked.has(n.id))).map((n) => n.id),
    );

    // Numbers 1..k are contiguous; equal numbers are parallel steps.
    const numbers = [...new Set(nodes.filter((n) => n.n).map((n) => n.n))].sort((a, b) => a - b);
    assert.deepEqual(numbers, numbers.map((_, i) => i + 1), `${label}: contiguous numbering`);

    // Each stage is reached by a flow edge from the previous stage.
    for (const n of numbers.slice(1)) {
      for (const node of nodes.filter((item) => item.n === n)) {
        assert.ok(
          edges.some((e) => kind(e) === "flow" && e.to === node.id && byId.get(e.from).n === n - 1),
          `${label}: step ${n} (${node.id}) follows step ${n - 1}`,
        );
      }
    }

    // One entry (number 1, nothing flows into it). The last stage is the output: it may fan out into
    // several parallel outputs, but each of them is terminal.
    const first = nodes.filter((n) => n.n === 1);
    const last = nodes.filter((n) => n.n === numbers.at(-1));
    assert.equal(first.length, 1, `${label}: single entry`);
    assert.ok(last.length >= 1);
    assert.ok(!edges.some((e) => e.to === first[0].id && kind(e) !== "link"), `${label}: nothing flows into the entry`);
    for (const out of last) {
      assert.ok(!edges.some((e) => e.from === out.id && kind(e) !== "link"), `${label}: ${out.id} is terminal`);
    }

    // Nothing is orphaned: every node is on the path or a typed branch/dependency.
    for (const node of nodes) {
      assert.ok(node.n || branchOnly.has(node.id), `${label}: ${node.id} is on the path or a typed branch`);
    }
    // Side branches and dependencies are labelled by kind, never plain flow.
    for (const e of edges.filter((e) => !byId.get(e.from).n || !byId.get(e.to).n)) {
      assert.notEqual(kind(e), "flow", `${label}: ${e.from} -> ${e.to} must be fail or link`);
    }
  }
});

test("Basset Hunt keeps its numbered path, the opt-in verify dependency and the exit-2 branch", () => {
  const project = systemsProjects.find((item) => item.id === "00");
  const scene = project.iso;
  const kind = (edge) => edge.kind ?? "flow";
  assert.equal(project.title, "Basset Hunt");
  assert.ok(scene.edges.some((e) => kind(e) === "fail" && e.from === "unpack" && e.to === "incomplete" && e.label === "UNREADABLE"));
  assert.ok(scene.edges.some((e) => kind(e) === "fail" && e.from === "incomplete" && e.to === "exit" && e.label === "EXIT 2"));
  assert.ok(scene.edges.some((e) => kind(e) === "link" && e.from === "detect" && e.to === "provider" && e.label === "--VERIFY"));
  assert.ok(!scene.nodes.find((node) => node.id === "provider").n, "the provider is not numbered: verification is opt-in");
});

test("elbow edges bend once on the grid, point at their target and are never diagonal", () => {
  const compiled = iso.compileIsoScene({
    nodes: [node("a", 0, 3), node("b", 6, 0)],
    edges: [{ from: "a", to: "b", step: 0, via: { col: 0, row: 0 } }],
  });
  const [edge] = compiled.edges;
  assert.equal(edge.points.length, 3);
  for (let i = 1; i < edge.points.length; i += 1) {
    const [p, q] = [edge.points[i - 1], edge.points[i]];
    assert.ok(p.col === q.col || p.row === q.row, "each segment follows a grid axis");
  }
  assert.equal(edge.points.at(-1).row, 0);
  assert.ok(edge.points.at(-1).col < 6 - iso.FOOTPRINT / 2, "stops before the target footprint");
  assert.equal(edge.d.match(/L/g).length, 2);
  assert.throws(
    () => iso.compileIsoScene({
      nodes: [node("a", 0, 3), node("b", 6, 0)],
      edges: [{ from: "a", to: "b", step: 0, via: { col: 2, row: 1 } }],
    }),
    /axis-aligned/,
  );
});

test("dependency links carry no arrowheads", () => {
  const compiled = iso.compileIsoScene({
    nodes: [node("a", 0, 0), node("b", 3, 0)],
    edges: [{ from: "a", to: "b", step: 0, kind: "link" }],
  });
  assert.equal(compiled.edges[0].heads.length, 0);
});

test("the isometric diagram is wired in, accessible, and calm under reduced motion", async () => {
  const diagram = await read("src/components/narrative/SystemDiagram.vue");
  const component = await read("src/components/narrative/IsoDiagram.vue");

  assert.match(diagram, /project\.iso/);
  assert.match(component, /role="img"/);
  assert.match(component, /<title/);
  assert.match(component, /prefers-reduced-motion/);
  assert.match(component, /animateMotion/);
});

test("Dou validates its module graph before running and loops Goja with the host", () => {
  const project = systemsProjects.find((item) => item.id === "07");
  const kind = (edge) => edge.kind ?? "flow";
  assert.equal(project.title, "Dou");
  assert.ok(project.iso.edges.some((e) => kind(e) === "fail" && e.from === "modules" && e.to === "rejected" && e.label === "INVALID"));
  assert.ok(project.iso.edges.some((e) => e.from === "goja" && e.to === "host" && e.both));
});
