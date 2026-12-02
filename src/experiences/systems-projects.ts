import type { IsoIcon } from "../graph/iso-icons";

export type GraphNode = {
  id: string;
  label: string;
  x: number;
  y: number;
  step: number;
  accent?: boolean;
};

export type GraphEdge = {
  from: string;
  to: string;
  step: number;
  label?: string;
  path?: string;
};

export type IsoTone = "terracotta" | "peach" | "sage" | "blue" | "lavender" | "cream";

export type IsoNode = {
  id: string;
  label: string;
  /** block carries its label on its faces; cylinder and slab get a pill. */
  kind: "block" | "cylinder" | "slab";
  col: number;
  row: number;
  tone: IsoTone;
  icon: IsoIcon;
  step: number;
  accent?: boolean;
  /** Position on the happy path (1..n); unnumbered nodes are branches or dependencies. */
  n?: number;
  /** Where a cylinder or slab pill sits; defaults to the left. Outputs sit below so in-edge labels stay clear. */
  pill?: "left" | "above" | "below";
};

export type IsoEdge = {
  from: string;
  to: string;
  step: number;
  label?: string;
  /** flow: the happy path (default). fail: the recovery branch. link: a dependency, not a step. */
  kind?: "flow" | "fail" | "link";
  /** One bend on the grid; the edge runs from -> via -> to, each leg along a single axis. */
  via?: { col: number; row: number };
  both?: boolean;
};

export type IsoScene = { nodes: IsoNode[]; edges: IsoEdge[] };

export type SystemProject = {
  id: string;
  code: string;
  field: string;
  title: string;
  premise: string;
  detail: string;
  stack: string[];
  outcome: string;
  /** Public source repository, only where the CV lists one for this system. */
  repo?: string;
  graph: {
    nodes: GraphNode[];
    edges: GraphEdge[];
  };
  /** Isometric floor-plan version of the diagram; pilot, falls back to `graph`. */
  iso?: IsoScene;
};

// Scene authoring helper: cells on a coarse grid, scaled to the grid unit of one scene.
const grid = (unit: number) => (col: number, row: number) => ({ col: col * unit, row: row * unit });

export const systemsProjects: SystemProject[] = [
  {
    id: "00",
    code: "SEC—RUST",
    field: "SECURITY / SECRET SCANNING",
    title: "Basset Hunt",
    premise:
      "A leaked credential should be found in the pull request that introduces it, and be easy to tell apart from a harmless match.",
    detail:
      "An offline Rust CLI scans files, staged changes, pull-request ranges and full Git history, including commit messages and Base64, hex or archive-wrapped content. Every finding names the detector, credential type, path and line, but never prints the secret. The network is touched only with --verify, and a scan that could not read everything exits 2 instead of reporting a clean result it did not finish.",
    stack: [
      "Rust",
      "Git history",
      "21 detection rules",
      "TOML rules",
      "SARIF 2.1.0",
      "JSON Lines",
      "GitHub Action",
      "pre-commit",
      "Podman / Docker",
    ],
    outcome: "21 detection rules · exit 2 when a scan is incomplete, never a false clean",
    repo: "https://github.com/dfc-coder/basset-hunt",
    graph: {
      nodes: [
        { id: "source", label: "SOURCE", x: 6, y: 32, step: 0 },
        { id: "unpack", label: "UNPACK", x: 26, y: 32, step: 1 },
        { id: "detect", label: "DETECT", x: 48, y: 32, step: 2, accent: true },
        { id: "report", label: "REPORT", x: 70, y: 32, step: 3 },
        { id: "exit", label: "EXIT CODE", x: 90, y: 32, step: 4, accent: true },
        { id: "provider", label: "PROVIDER", x: 48, y: 9, step: 5 },
        { id: "incomplete", label: "INCOMPLETE", x: 26, y: 54, step: 6 },
      ],
      edges: [
        { from: "source", to: "unpack", step: 0 },
        { from: "unpack", to: "detect", step: 1, label: "TEXT" },
        { from: "detect", to: "report", step: 2, label: "FINDINGS" },
        { from: "report", to: "exit", step: 3 },
        { from: "detect", to: "provider", step: 4, label: "--VERIFY", path: "M 48 32 V 9" },
        { from: "unpack", to: "incomplete", step: 5, label: "UNREADABLE", path: "M 26 32 V 54" },
        { from: "incomplete", to: "exit", step: 6, label: "EXIT 2", path: "M 26 54 H 90 V 32" },
      ],
    },
    iso: {
      nodes: [
        { id: "source", label: "Source", kind: "slab", col: 0, row: 0, tone: "cream", icon: "document", step: 0, n: 1, pill: "above" },
        { id: "unpack", label: "Unpack", kind: "block", col: 3, row: 0, tone: "blue", icon: "box", step: 1, n: 2 },
        { id: "detect", label: "Detect", kind: "block", col: 6, row: 0, tone: "terracotta", icon: "search", step: 2, n: 3, accent: true },
        { id: "provider", label: "Provider", kind: "cylinder", col: 6, row: -3, tone: "lavender", icon: "plug", step: 3, pill: "above" },
        { id: "report", label: "Report", kind: "block", col: 9, row: 0, tone: "sage", icon: "explain", step: 4, n: 4 },
        { id: "exit", label: "Exit 0 / 1", kind: "slab", col: 9, row: 3, tone: "cream", icon: "answer", step: 5, n: 5, pill: "below" },
        { id: "incomplete", label: "Incomplete", kind: "block", col: 3, row: 3, tone: "peach", icon: "reject", step: 6, accent: true },
      ],
      edges: [
        { from: "source", to: "unpack", step: 0 },
        { from: "unpack", to: "detect", step: 1, label: "TEXT" },
        { from: "detect", to: "provider", step: 2, label: "--VERIFY", kind: "link" },
        { from: "detect", to: "report", step: 3, label: "FINDINGS" },
        { from: "report", to: "exit", step: 4, label: "EXIT" },
        { from: "unpack", to: "incomplete", step: 5, label: "UNREADABLE", kind: "fail" },
        { from: "incomplete", to: "exit", step: 6, label: "EXIT 2", kind: "fail" },
      ],
    },
  },
  {
    id: "01",
    code: "DOC—AI",
    field: "PRIVATE AI / BANKING",
    title: "Secure Document Extractor",
    premise:
      "A bank's documents shouldn't have to leave the building to become data.",
    detail:
      "PDF and image documents are segmented, ranked by field and read by local models. Each value is validated per field and linked to its source, so an uncertain answer goes to review instead of passing as a confident one.",
    stack: ["Python", "FastAPI", "Docling", "Local LLM", "Redis"],
    outcome: "On-premise for a bank · no external APIs · per-field validation",
    graph: {
      nodes: [
        { id: "document", label: "DOCUMENT", x: 7, y: 18, step: 0 },
        { id: "segment", label: "SEGMENT", x: 25, y: 18, step: 1 },
        { id: "rank", label: "RANK", x: 43, y: 18, step: 2, accent: true },
        { id: "extract", label: "EXTRACT", x: 61, y: 18, step: 3 },
        { id: "validate", label: "VALIDATE", x: 79, y: 18, step: 4 },
        { id: "review", label: "REVIEW", x: 43, y: 49, step: 5 },
        { id: "evidence", label: "EVIDENCE", x: 82, y: 49, step: 6, accent: true },
      ],
      edges: [
        { from: "document", to: "segment", step: 0 },
        { from: "segment", to: "rank", step: 1 },
        { from: "rank", to: "extract", step: 2, label: "FIELD" },
        { from: "extract", to: "validate", step: 3 },
        { from: "segment", to: "review", step: 4, path: "M 25 18 V 49 H 43" },
        { from: "review", to: "extract", step: 5, label: "UNCERTAIN", path: "M 43 49 H 52 V 18 H 61" },
        { from: "validate", to: "evidence", step: 6, path: "M 79 18 H 82 V 49" },
      ],
    },
    iso: (() => {
      const at = grid(2.6);
      return {
        nodes: [
          { id: "document", label: "Document", kind: "slab", ...at(0, 0), tone: "cream", icon: "document", step: 0, n: 1, pill: "above" },
          { id: "segment", label: "Segment", kind: "block", ...at(1, 0), tone: "blue", icon: "segment", step: 1, n: 2 },
          { id: "extract", label: "Extract", kind: "block", ...at(2, 0), tone: "terracotta", icon: "table", step: 2, n: 3, accent: true },
          { id: "llm", label: "Local LLM", kind: "cylinder", ...at(2, -1), tone: "lavender", icon: "model", step: 3, pill: "above" },
          { id: "validate", label: "Validate", kind: "block", ...at(3, 0), tone: "sage", icon: "verify", step: 4, n: 4 },
          { id: "evidence", label: "Evidence", kind: "slab", ...at(4, 0), tone: "cream", icon: "evidence", step: 5, n: 5, pill: "below" },
          { id: "review", label: "Review", kind: "block", ...at(3, 1), tone: "peach", icon: "user", step: 6, accent: true },
        ],
        edges: [
          { from: "document", to: "segment", step: 0 },
          { from: "segment", to: "extract", step: 1, label: "RANK" },
          { from: "extract", to: "llm", step: 2, kind: "link" },
          { from: "extract", to: "validate", step: 3, label: "FIELDS" },
          { from: "validate", to: "evidence", step: 4, label: "PASS" },
          { from: "validate", to: "review", step: 5, label: "UNCERTAIN", kind: "fail" },
          { from: "review", to: "extract", step: 6, label: "REDO", kind: "fail", via: at(2, 1) },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "02",
    code: "NL—SQL",
    field: "AGENTS / DATA ACCESS",
    title: "Natural Language to SQL",
    premise:
      "Asking a database in plain language shouldn't mean handing the model the keys.",
    detail:
      "A planner resolves intent, retrieves only the schema that matters, applies business rules and rejects ambiguous or unsafe requests before a guarded query is generated.",
    stack: ["Python", "Tool calling", "Schema RAG", "SQL policies", "Evaluation"],
    outcome: "Schema discovery · ambiguity resolution · SQL guardrails",
    graph: {
      nodes: [
        { id: "question", label: "QUESTION", x: 10, y: 10, step: 0 },
        { id: "intent", label: "INTENT", x: 35, y: 10, step: 1, accent: true },
        { id: "schema", label: "SCHEMA", x: 24, y: 32, step: 2 },
        { id: "policy", label: "POLICY", x: 47, y: 32, step: 3 },
        { id: "planner", label: "PLANNER", x: 35, y: 53, step: 4 },
        { id: "sql", label: "GUARDED SQL", x: 79, y: 53, step: 5, accent: true },
      ],
      edges: [
        { from: "question", to: "intent", step: 0 },
        { from: "intent", to: "schema", step: 1, label: "GROUND", path: "M 35 10 V 20 H 24 V 32" },
        { from: "intent", to: "policy", step: 2, label: "BOUND", path: "M 35 10 V 20 H 47 V 32" },
        { from: "schema", to: "planner", step: 3, path: "M 24 32 V 43 H 35 V 53" },
        { from: "policy", to: "planner", step: 4, path: "M 47 32 V 43 H 35 V 53" },
        { from: "planner", to: "sql", step: 5 },
      ],
    },
    iso: (() => {
      const at = grid(3);
      return {
        nodes: [
          { id: "question", label: "Question", kind: "slab", ...at(0, 0), tone: "cream", icon: "request", step: 0, n: 1, pill: "above" },
          { id: "intent", label: "Intent", kind: "block", ...at(1, 0), tone: "blue", icon: "target", step: 1, n: 2 },
          { id: "plan", label: "Plan", kind: "block", ...at(1, 1), tone: "terracotta", icon: "plan", step: 2, n: 3, accent: true },
          { id: "schema", label: "Schema index", kind: "cylinder", ...at(0, 1), tone: "lavender", icon: "database", step: 3, pill: "above" },
          { id: "policy", label: "Policy", kind: "block", ...at(2, 1), tone: "sage", icon: "verify", step: 4, n: 4 },
          { id: "clarify", label: "Clarify", kind: "block", ...at(2, 0), tone: "peach", icon: "clarify", step: 5, accent: true },
          { id: "sql", label: "SQL", kind: "block", ...at(2, 2), tone: "lavender", icon: "terminal", step: 6, n: 5 },
          { id: "result", label: "Result", kind: "slab", ...at(3, 2), tone: "cream", icon: "table", step: 7, n: 6, pill: "below" },
        ],
        edges: [
          { from: "question", to: "intent", step: 0 },
          { from: "intent", to: "plan", step: 1, label: "GROUND" },
          { from: "plan", to: "schema", step: 2, label: "RAG", kind: "link" },
          { from: "plan", to: "policy", step: 3, label: "CHECK" },
          { from: "policy", to: "sql", step: 4, label: "SAFE" },
          { from: "sql", to: "result", step: 5, label: "ROWS" },
          { from: "policy", to: "clarify", step: 6, label: "REJECT", kind: "fail" },
          { from: "clarify", to: "intent", step: 7, label: "ASK", kind: "fail" },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "03",
    code: "MCP—FIN",
    field: "FINTECH / AGENT TOOLS",
    title: "Financial MCP Server",
    premise:
      "Agents read market data through tools they can name, call and cite, not through a verdict they can't explain.",
    detail:
      "Each capability has a strict contract, a named source and a predictable output, so specialized agents can combine evidence and still show how an interpretation was reached.",
    stack: ["MCP", "Python", "Market data", "Typed tools", "Agents"],
    outcome: "Market data, technical indicators and portfolio analysis as typed tools",
    graph: {
      nodes: [
        { id: "agent", label: "AGENT", x: 7, y: 32, step: 0 },
        { id: "contract", label: "TOOL CONTRACT", x: 28, y: 32, step: 1, accent: true },
        { id: "quote", label: "QUOTE", x: 53, y: 10, step: 2 },
        { id: "history", label: "HISTORY", x: 53, y: 32, step: 3 },
        { id: "signals", label: "SIGNALS", x: 53, y: 54, step: 4 },
        { id: "typed", label: "TYPED RESULT", x: 76, y: 32, step: 5 },
        { id: "evidence", label: "EVIDENCE", x: 92, y: 32, step: 6, accent: true },
      ],
      edges: [
        { from: "agent", to: "contract", step: 0 },
        { from: "contract", to: "quote", step: 1, path: "M 28 32 H 39 V 10 H 53" },
        { from: "contract", to: "history", step: 2 },
        { from: "contract", to: "signals", step: 3, path: "M 28 32 H 39 V 54 H 53" },
        { from: "quote", to: "typed", step: 4, path: "M 53 10 H 65 V 32 H 76" },
        { from: "history", to: "typed", step: 5 },
        { from: "signals", to: "typed", step: 6, path: "M 53 54 H 65 V 32 H 76" },
        { from: "typed", to: "evidence", step: 7 },
      ],
    },
    iso: (() => {
      const at = grid(2.4);
      return {
        nodes: [
          { id: "agent", label: "Agent", kind: "slab", ...at(0, 1), tone: "cream", icon: "agent", step: 0, n: 1, pill: "above" },
          { id: "contract", label: "Contract", kind: "block", ...at(1, 1), tone: "terracotta", icon: "contract", step: 1, n: 2, accent: true },
          { id: "quote", label: "Quote", kind: "block", ...at(2, 0), tone: "blue", icon: "quote", step: 2, n: 3 },
          { id: "history", label: "History", kind: "block", ...at(2, 1), tone: "sage", icon: "history", step: 3, n: 3 },
          { id: "signals", label: "Signals", kind: "block", ...at(2, 2), tone: "lavender", icon: "activity", step: 4, n: 3 },
          { id: "typed", label: "Typed", kind: "block", ...at(3, 1), tone: "peach", icon: "box", step: 5, n: 4, accent: true },
          { id: "evidence", label: "Evidence", kind: "slab", ...at(4, 1), tone: "cream", icon: "evidence", step: 6, n: 5, pill: "below" },
        ],
        edges: [
          { from: "agent", to: "contract", step: 0, label: "CALL" },
          { from: "contract", to: "quote", step: 1, via: at(1, 0) },
          { from: "contract", to: "history", step: 2 },
          { from: "contract", to: "signals", step: 3, via: at(1, 2) },
          { from: "quote", to: "typed", step: 4, via: at(3, 0) },
          { from: "history", to: "typed", step: 5 },
          { from: "signals", to: "typed", step: 6, via: at(3, 2) },
          { from: "typed", to: "evidence", step: 7, label: "SOURCE" },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "04",
    code: "SEARCH—AI",
    field: "SEMANTIC SEARCH / PRODUCT",
    title: "Intent-aware Shopping Assistant",
    premise:
      "People describe what they need, rarely the keywords that would find it.",
    detail:
      "Incomplete language becomes comparable attributes, hybrid retrieval candidates and ranking signals that can be explained and evaluated apart from the conversation.",
    stack: ["TypeScript", "Embeddings", "Hybrid search", "Catalog API", "Metrics"],
    outcome: "Hybrid retrieval · explainable ranking · evaluated apart from the chat",
    graph: {
      nodes: [
        { id: "need", label: "NEED", x: 7, y: 32, step: 0 },
        { id: "attributes", label: "ATTRIBUTES", x: 23, y: 32, step: 1, accent: true },
        { id: "semantic", label: "SEMANTIC", x: 42, y: 13, step: 2 },
        { id: "keyword", label: "KEYWORD", x: 42, y: 51, step: 3 },
        { id: "vector", label: "VECTOR SET", x: 62, y: 13, step: 4 },
        { id: "lexical", label: "LEXICAL SET", x: 62, y: 51, step: 5 },
        { id: "rank", label: "RANK", x: 79, y: 32, step: 6 },
        { id: "explain", label: "EXPLAIN", x: 93, y: 32, step: 7, accent: true },
      ],
      edges: [
        { from: "need", to: "attributes", step: 0 },
        { from: "attributes", to: "semantic", step: 1, label: "EMBED", path: "M 23 32 H 31 V 13 H 42" },
        { from: "attributes", to: "keyword", step: 2, label: "MATCH", path: "M 23 32 H 31 V 51 H 42" },
        { from: "semantic", to: "vector", step: 3 },
        { from: "keyword", to: "lexical", step: 4 },
        { from: "vector", to: "rank", step: 5, path: "M 62 13 H 70 V 32 H 79" },
        { from: "lexical", to: "rank", step: 6, path: "M 62 51 H 70 V 32 H 79" },
        { from: "rank", to: "explain", step: 7 },
      ],
    },
    iso: (() => {
      const at = grid(3);
      return {
        nodes: [
          { id: "need", label: "Need", kind: "slab", ...at(0, 0), tone: "cream", icon: "request", step: 0, n: 1, pill: "above" },
          { id: "attributes", label: "Facets", kind: "block", ...at(1, 0), tone: "terracotta", icon: "sliders", step: 1, n: 2, accent: true },
          { id: "semantic", label: "Semantic", kind: "block", ...at(2, 0), tone: "blue", icon: "sparkles", step: 2, n: 3 },
          { id: "keyword", label: "Keyword", kind: "block", ...at(1, 1), tone: "sage", icon: "hash", step: 3, n: 3 },
          { id: "rank", label: "Rank", kind: "block", ...at(2, 1), tone: "lavender", icon: "rank", step: 4, n: 4, accent: true },
          { id: "explain", label: "Explain", kind: "slab", ...at(3, 1), tone: "cream", icon: "explain", step: 5, n: 5, pill: "below" },
        ],
        edges: [
          { from: "need", to: "attributes", step: 0 },
          { from: "attributes", to: "semantic", step: 1, label: "EMBED" },
          { from: "attributes", to: "keyword", step: 2, label: "MATCH" },
          { from: "semantic", to: "rank", step: 3, label: "VECTORS" },
          { from: "keyword", to: "rank", step: 4, label: "LEXICAL" },
          { from: "rank", to: "explain", step: 5, label: "SCORES" },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "05",
    code: "TRACE—RUST",
    field: "OBSERVABILITY / LOCAL-FIRST",
    title: "PocketTrace",
    premise:
      "Debugging an agent shouldn't mean uploading its traces somewhere.",
    detail:
      "A single Rust binary ingests bounded trace snapshots, validates their references and payload limits, normalizes runs into execution trees and persists them atomically in SQLite/WAL. A local HTTP UI, search, CLI export and SSE updates expose the same evidence without uploading telemetry or introducing a cloud dependency.",
    stack: [
      "Rust",
      "SQLite / WAL",
      "rusqlite",
      "serde",
      "Local HTTP",
      "SSE",
      "CLI",
      "Security hardening",
    ],
    outcome: "Tested against duplicate IDs, invalid references, size limits and malformed snapshots",
    repo: "https://github.com/dfc-coder/pockettrace",
    graph: {
      nodes: [
        { id: "ingest", label: "SNAPSHOT", x: 7, y: 32, step: 0 },
        { id: "validate", label: "VALIDATE", x: 24, y: 32, step: 1, accent: true },
        { id: "normalize", label: "EXEC TREE", x: 43, y: 32, step: 2 },
        { id: "sqlite", label: "SQLITE/WAL", x: 62, y: 32, step: 3, accent: true },
        { id: "viewer", label: "LOCAL UI", x: 84, y: 13, step: 4 },
        { id: "search", label: "SEARCH", x: 84, y: 32, step: 5 },
        { id: "export", label: "EXPORT", x: 84, y: 51, step: 6 },
      ],
      edges: [
        { from: "ingest", to: "validate", step: 0, label: "SCHEMA" },
        { from: "validate", to: "normalize", step: 1 },
        { from: "normalize", to: "sqlite", step: 2, label: "ATOMIC" },
        { from: "sqlite", to: "viewer", step: 3, path: "M 62 32 H 73 V 13 H 84" },
        { from: "sqlite", to: "search", step: 4 },
        { from: "sqlite", to: "export", step: 5, path: "M 62 32 H 73 V 51 H 84" },
      ],
    },
    iso: (() => {
      const at = grid(2.4);
      return {
        nodes: [
          { id: "snapshot", label: "Snapshot", kind: "slab", ...at(0, 1), tone: "cream", icon: "document", step: 0, n: 1, pill: "above" },
          { id: "validate", label: "Validate", kind: "block", ...at(1, 1), tone: "sage", icon: "verify", step: 1, n: 2, accent: true },
          { id: "reject", label: "Reject", kind: "slab", ...at(1, 2), tone: "peach", icon: "reject", step: 2, pill: "above" },
          { id: "tree", label: "Tree", kind: "block", ...at(2, 1), tone: "blue", icon: "tree", step: 3, n: 3 },
          { id: "store", label: "SQLite / WAL", kind: "cylinder", ...at(3, 1), tone: "lavender", icon: "database", step: 4, n: 4, pill: "above" },
          { id: "ui", label: "Local UI", kind: "block", ...at(4, 0), tone: "terracotta", icon: "monitor", step: 5, n: 5 },
          { id: "search", label: "Search", kind: "block", ...at(4, 1), tone: "blue", icon: "search", step: 6, n: 5 },
          { id: "export", label: "Export", kind: "block", ...at(4, 2), tone: "peach", icon: "download", step: 7, n: 5 },
        ],
        edges: [
          { from: "snapshot", to: "validate", step: 0, label: "SCHEMA" },
          { from: "validate", to: "reject", step: 1, kind: "fail" },
          { from: "validate", to: "tree", step: 2 },
          { from: "tree", to: "store", step: 3, label: "ATOMIC" },
          { from: "store", to: "ui", step: 4, via: at(3, 0) },
          { from: "store", to: "search", step: 5 },
          { from: "store", to: "export", step: 6, via: at(3, 2) },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "06",
    code: "VOICE—GO",
    field: "VOICE AI / REALTIME SYSTEMS",
    title: "Xarlatan",
    premise:
      "A text-only agent can get a voice without moving its LLM, memory or tools into the audio runtime.",
    detail:
      "A Go voice gateway owns microphone capture, Silero VAD, wake and endpointing, persistent Whisper/OpenVINO STT, sentence-level Kokoro TTS and playback. ACP v1 keeps the external agent behind a clean wire boundary, while per-turn cancellation, stale-delta rejection and wake-qualified barge-in keep latency and interruption behavior deterministic.",
    stack: [
      "Go",
      "Silero VAD",
      "Whisper / OpenVINO",
      "ACP v1",
      "Kokoro TTS",
      "ALSA",
      "Turn cancellation",
      "Latency instrumentation",
    ],
    outcome: "Contract, race and acceptance tests · latency instrumentation",
    repo: "https://github.com/dfc-coder/xarlatan",
    graph: {
      nodes: [
        { id: "mic", label: "MIC", x: 6, y: 32, step: 0 },
        { id: "vad", label: "VAD / WAKE", x: 20, y: 32, step: 1, accent: true },
        { id: "stt", label: "STT", x: 37, y: 17, step: 2 },
        { id: "acp", label: "ACP v1", x: 55, y: 17, step: 3, accent: true },
        { id: "agent", label: "AGENT", x: 76, y: 17, step: 4 },
        { id: "cancel", label: "CANCEL", x: 37, y: 49, step: 5 },
        { id: "tts", label: "KOKORO", x: 56, y: 49, step: 6 },
        { id: "speaker", label: "SPEAKER", x: 78, y: 49, step: 7 },
      ],
      edges: [
        { from: "mic", to: "vad", step: 0 },
        { from: "vad", to: "stt", step: 1, label: "FINAL", path: "M 20 32 H 28 V 17 H 37" },
        { from: "stt", to: "acp", step: 2 },
        { from: "acp", to: "agent", step: 3, label: "PROMPT" },
        { from: "agent", to: "tts", step: 4, label: "CHUNKS", path: "M 76 17 H 66 V 49 H 56" },
        { from: "tts", to: "speaker", step: 5 },
        { from: "vad", to: "cancel", step: 6, label: "BARGE-IN", path: "M 20 32 H 28 V 49 H 37" },
        { from: "cancel", to: "acp", step: 7, label: "CANCEL", path: "M 37 49 H 46 V 17 H 55" },
        { from: "cancel", to: "tts", step: 8, label: "STOP" },
      ],
    },
    iso: (() => {
      const at = grid(3);
      return {
        nodes: [
          { id: "mic", label: "Mic", kind: "slab", ...at(0, 0), tone: "cream", icon: "mic", step: 0, n: 1, pill: "above" },
          { id: "vad", label: "VAD", kind: "block", ...at(1, 0), tone: "terracotta", icon: "activity", step: 1, n: 2, accent: true },
          { id: "stt", label: "STT", kind: "block", ...at(1, 1), tone: "blue", icon: "text", step: 2, n: 3 },
          { id: "acp", label: "ACP", kind: "block", ...at(2, 1), tone: "lavender", icon: "plug", step: 3, n: 4, accent: true },
          { id: "agent", label: "Agent", kind: "block", ...at(2, 2), tone: "cream", icon: "agent", step: 4, n: 5 },
          { id: "tts", label: "TTS", kind: "block", ...at(3, 2), tone: "sage", icon: "waveform", step: 5, n: 6 },
          { id: "speaker", label: "Speaker", kind: "slab", ...at(3, 3), tone: "cream", icon: "speaker", step: 6, n: 7, pill: "above" },
          { id: "cancel", label: "Cancel", kind: "block", ...at(3, 1), tone: "peach", icon: "reject", step: 7, accent: true },
        ],
        edges: [
          { from: "mic", to: "vad", step: 0 },
          { from: "vad", to: "stt", step: 1, label: "FINAL" },
          { from: "stt", to: "acp", step: 2 },
          { from: "acp", to: "agent", step: 3, label: "PROMPT" },
          { from: "agent", to: "tts", step: 4, label: "CHUNKS" },
          { from: "tts", to: "speaker", step: 5 },
          { from: "vad", to: "cancel", step: 6, label: "BARGE-IN", kind: "fail", via: at(3, 0) },
          { from: "cancel", to: "acp", step: 7, label: "CANCEL", kind: "fail" },
          { from: "cancel", to: "tts", step: 8, label: "STOP", kind: "fail" },
        ],
      } satisfies IsoScene;
    })(),
  },
  {
    id: "07",
    code: "RUNTIME—GO",
    field: "RUNTIME / TYPESCRIPT ON GO",
    title: "Dou",
    premise:
      "What would a TypeScript runtime look like if it were designed with Go's philosophy from the beginning?",
    detail:
      "A TypeScript-first runtime written in Go with Goja as its single JavaScript engine. A frontend validates the complete static graph of local modules before anything runs; one Goja owner executes ECMAScript while Dou's host runtime owns the rest, with Ref, Post and Unref keeping asynchronous work explicit. The native surface is deliberately small (dou.sleep and UTF-8 text I/O), and milestones M0 to M4 are implemented.",
    stack: [
      "Go",
      "Goja",
      "TypeScript",
      "esbuild transform",
      "Static local modules",
      "Promises",
      "No CGO",
      "go test -race",
    ],
    outcome: "M0–M4 implemented · CGO-free build · tested with go test -race",
    repo: "https://github.com/dfc-coder/dou",
    graph: {
      nodes: [
        { id: "source", label: "MAIN.TS", x: 6, y: 32, step: 0 },
        { id: "frontend", label: "FRONTEND", x: 24, y: 32, step: 1 },
        { id: "modules", label: "MODULES", x: 43, y: 32, step: 2, accent: true },
        { id: "goja", label: "GOJA", x: 62, y: 32, step: 3, accent: true },
        { id: "host", label: "HOST", x: 82, y: 32, step: 4 },
        { id: "file", label: "TEXT FILE", x: 82, y: 54, step: 5 },
        { id: "rejected", label: "REJECTED", x: 43, y: 54, step: 6 },
      ],
      edges: [
        { from: "source", to: "frontend", step: 0 },
        { from: "frontend", to: "modules", step: 1, label: "GRAPH" },
        { from: "modules", to: "goja", step: 2, label: "RUN" },
        { from: "goja", to: "host", step: 3, label: "CALL / POST" },
        { from: "host", to: "file", step: 4, path: "M 82 32 V 54" },
        { from: "modules", to: "rejected", step: 5, label: "INVALID", path: "M 43 32 V 54" },
      ],
    },
    iso: {
      nodes: [
        { id: "source", label: "main.ts", kind: "slab", col: 0, row: 0, tone: "cream", icon: "terminal", step: 0, n: 1, pill: "above" },
        { id: "frontend", label: "Frontend", kind: "block", col: 3, row: 0, tone: "blue", icon: "text", step: 1, n: 2 },
        { id: "modules", label: "Modules", kind: "block", col: 6, row: 0, tone: "sage", icon: "tree", step: 2, n: 3 },
        { id: "goja", label: "Goja", kind: "block", col: 9, row: 0, tone: "terracotta", icon: "reason", step: 3, n: 4, accent: true },
        { id: "host", label: "Host", kind: "block", col: 9, row: 3, tone: "lavender", icon: "plug", step: 4, n: 5 },
        { id: "file", label: "Text file", kind: "slab", col: 9, row: 6, tone: "cream", icon: "document", step: 5, n: 6, pill: "below" },
        { id: "rejected", label: "Rejected", kind: "block", col: 6, row: 3, tone: "peach", icon: "reject", step: 6, accent: true },
      ],
      edges: [
        { from: "source", to: "frontend", step: 0 },
        { from: "frontend", to: "modules", step: 1, label: "GRAPH" },
        { from: "modules", to: "goja", step: 2, label: "RUN" },
        { from: "goja", to: "host", step: 3, label: "CALL / POST", both: true },
        { from: "host", to: "file", step: 4, label: "FS" },
        { from: "modules", to: "rejected", step: 5, label: "INVALID", kind: "fail" },
      ],
    },
  },
];
