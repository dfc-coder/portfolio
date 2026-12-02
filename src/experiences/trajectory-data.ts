export type Experience = {
  period: string;
  role: string;
  company: string;
  summary: string;
  focus: string[];
};

export const experiences: Experience[] = [
  {
    period: "JAN 2024 — NOW",
    role: "AI Engineer / Full-Stack Developer",
    company: "Freelance · AI / Backend",
    summary:
      "Freelance work in parallel through Apr 2026, primary professional activity from May 2026. RAG assistants, MCP financial agents, portfolio pipelines and reliable Python services.",
    focus: ["RAG", "MCP", "Python / FastAPI", "Semantic Search"],
  },
  {
    period: "DEC 2025 — APR 2026",
    role: "AI Engineer",
    company: "AiRoss · AI Systems",
    summary:
      "Data and document automation with AI, on-premise and security first. An NL-to-SQL agent with guardrails, document extraction for a bank with no external APIs, per-field validation.",
    focus: ["NL→SQL", "Document AI", "Local-first", "AI Workflows"],
  },
  {
    period: "JAN 2023 — SEP 2025",
    role: "Software Engineer",
    company: "FK Tech · Backend / Full-Stack",
    summary:
      "Full-stack work and modernization of business services in Node.js. Legacy apps updated incrementally without breaking modules, C services and APIs, E2E tests and CI/CD.",
    focus: ["Node.js", "C services", "E2E tests", "CI/CD"],
  },
];
