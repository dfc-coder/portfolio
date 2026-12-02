import { shallowReactive, watch } from "vue";
import { galleryItems, type GalleryItem } from "../experiences/gallery";
import type { SystemProject } from "../experiences/systems-projects";
import { systemsProjects } from "../experiences/systems-projects";
import { experiences, type Experience } from "../experiences/trajectory-data";
import { lang, type Lang } from "./lang";
import { galleryEs } from "./gallery-es";
import { translateTerm } from "./terms";

// The data modules stay in English (single source, pure data). Spanish only replaces the prose;
// ids, graphs, stacks, repositories and focus keywords are technical and stay as they are.
type ProjectCopy = Pick<SystemProject, "code" | "field" | "title" | "premise" | "detail" | "outcome">;

const projectsEs: Record<string, ProjectCopy> = {
  "00": {
    code: "SEC—RUST",
    field: "SEGURIDAD / DETECCIÓN DE SECRETOS",
    title: "Basset Hunt",
    premise:
      "Una credencial filtrada debería encontrarse en el pull request que la introduce, y distinguirse con facilidad de una coincidencia inofensiva.",
    detail:
      "Una CLI offline en Rust que escanea archivos, cambios en staging, rangos de pull request y todo el historial de Git, incluidos los mensajes de commit y el contenido en Base64, hexadecimal o dentro de archivos comprimidos. Cada hallazgo indica el detector, el tipo de credencial, la ruta y la línea, pero nunca imprime el secreto. Solo toca la red con --verify, y un escaneo que no pudo leerlo todo termina con código 2 en lugar de declarar limpio un resultado que no completó.",
    outcome: "21 reglas de detección · código 2 si el escaneo queda incompleto, nunca un falso limpio",
  },
  "01": {
    code: "DOC—AI",
    field: "IA PRIVADA / BANCA",
    title: "Extractor seguro de documentos",
    premise:
      "Los documentos de un banco no deberían tener que salir del edificio para convertirse en datos.",
    detail:
      "Los documentos PDF y de imagen se segmentan, se ordenan por campo y los leen modelos locales. Cada valor se valida por campo y queda enlazado a su origen: una respuesta dudosa pasa a revisión en lugar de hacerse pasar por una segura.",
    outcome: "On-premise para un banco · sin APIs externas · validación por campo",
  },
  "02": {
    code: "NL—SQL",
    field: "AGENTES / ACCESO A DATOS",
    title: "Lenguaje natural a SQL",
    premise:
      "Preguntarle a una base de datos en lenguaje natural no debería implicar entregarle las llaves al modelo.",
    detail:
      "Un planificador resuelve la intención, recupera solo el esquema relevante, aplica reglas de negocio y rechaza las solicitudes ambiguas o inseguras antes de generar una consulta protegida.",
    outcome: "Descubrimiento de esquema · resolución de ambigüedades · guardrails de SQL",
  },
  "03": {
    code: "MCP—FIN",
    field: "FINTECH / HERRAMIENTAS PARA AGENTES",
    title: "Servidor MCP financiero",
    premise:
      "Los agentes leen datos de mercado a través de herramientas que pueden nombrar, invocar y citar, no a través de un veredicto que no saben explicar.",
    detail:
      "Cada capacidad tiene un contrato estricto, una fuente identificada y una salida predecible, de modo que agentes especializados puedan combinar evidencia y aun así mostrar cómo se llegó a una interpretación.",
    outcome: "Datos de mercado, indicadores técnicos y análisis de portafolios como herramientas tipadas",
  },
  "04": {
    code: "SEARCH—AI",
    field: "BÚSQUEDA SEMÁNTICA / PRODUCTO",
    title: "Asistente de compras por intención",
    premise:
      "Las personas describen lo que necesitan, rara vez las palabras clave que lo encontrarían.",
    detail:
      "El lenguaje incompleto se convierte en atributos comparables, candidatos de recuperación híbrida y señales de ranking que se pueden explicar y evaluar por separado de la conversación.",
    outcome: "Recuperación híbrida · ranking explicable · evaluado aparte del chat",
  },
  "05": {
    code: "TRACE—RUST",
    field: "OBSERVABILIDAD / LOCAL-FIRST",
    title: "PocketTrace",
    premise: "Depurar un agente no debería implicar subir sus trazas a otro lado.",
    detail:
      "Un único binario en Rust ingiere snapshots de trazas acotados, valida sus referencias y límites de carga, normaliza cada ejecución en un árbol y la persiste de forma atómica en SQLite/WAL. Una UI HTTP local, la búsqueda, la exportación por CLI y las actualizaciones por SSE exponen la misma evidencia sin subir telemetría ni depender de la nube.",
    outcome: "Probado contra IDs duplicados, referencias inválidas, límites de tamaño y snapshots malformados",
  },
  "06": {
    code: "VOICE—GO",
    field: "IA DE VOZ / SISTEMAS EN TIEMPO REAL",
    title: "Xarlatan",
    premise:
      "Un agente que solo maneja texto puede ganar voz sin mover su LLM, su memoria ni sus herramientas al runtime de audio.",
    detail:
      "Un gateway de voz en Go se encarga de la captura de micrófono, Silero VAD, la palabra de activación y la detección de fin de turno, un STT persistente con Whisper/OpenVINO, un TTS por oraciones con Kokoro y la reproducción. ACP v1 mantiene al agente externo detrás de una frontera limpia, mientras la cancelación por turno, el rechazo de deltas obsoletos y la interrupción calificada por palabra de activación mantienen deterministas la latencia y las interrupciones.",
    outcome: "Pruebas de contrato, de carreras y de aceptación · instrumentación de latencia",
  },
  "07": {
    code: "RUNTIME—GO",
    field: "RUNTIME / TYPESCRIPT SOBRE GO",
    title: "Dou",
    premise:
      "¿Cómo sería un runtime de TypeScript diseñado desde el principio con la filosofía de Go?",
    detail:
      "Un runtime TypeScript-first escrito en Go, con Goja como único motor de JavaScript. Un frontend valida el grafo completo de módulos locales antes de ejecutar nada; un solo dueño de Goja ejecuta ECMAScript mientras el runtime anfitrión de Dou se ocupa del resto, con Ref, Post y Unref para que el trabajo asíncrono sea explícito. La superficie nativa es deliberadamente pequeña (dou.sleep y E/S de texto UTF-8) y los hitos M0 a M4 están implementados.",
    outcome: "M0–M4 implementados · build sin CGO · probado con go test -race",
  },
};

type ExperienceCopy = Pick<Experience, "period" | "role" | "company" | "summary" | "focus">;

// Same order as `experiences`.
const experiencesEs: ExperienceCopy[] = [
  {
    period: "ENE 2024 — HOY",
    role: "Ingeniero de IA / Desarrollador Full-Stack",
    company: "Freelance · IA / Backend",
    summary:
      "Freelance en paralelo hasta abril de 2026 y actividad principal desde mayo de 2026. Asistentes RAG, agentes financieros con MCP, pipelines de portafolios y servicios Python confiables.",
    focus: ["RAG", "MCP", "Python / FastAPI", "Búsqueda semántica"],
  },
  {
    period: "DIC 2025 — ABR 2026",
    role: "Ingeniero de IA",
    company: "AiRoss · Sistemas de IA",
    summary:
      "Automatización de datos y documentos con IA, on-premise y con seguridad primero. Agente NL-to-SQL con guardrails, extracción documental para un banco sin APIs externas y validación por campo.",
    focus: ["NL→SQL", "IA documental", "Local-first", "Flujos de IA"],
  },
  {
    period: "ENE 2023 — SEP 2025",
    role: "Ingeniero de Software",
    company: "FK Tech · Backend / Full-Stack",
    summary:
      "Desarrollo full-stack y modernización de servicios de negocio en Node.js. Apps legacy actualizadas de forma incremental sin romper módulos, servicios en C y APIs, pruebas E2E y CI/CD.",
    focus: ["Node.js", "Servicios en C", "Pruebas E2E", "CI/CD"],
  },
];

// Diagram labels and technology chips are translated by dictionary (terms.ts); ids and geometry are
// untouched, so a Spanish diagram is the same drawing with different words.
const relabel = <T extends { label?: string }>(items: T[]): T[] =>
  items.map((item) => (item.label ? { ...item, label: translateTerm(item.label) } : item));

const translateProject = (project: SystemProject): SystemProject => ({
  ...project,
  ...projectsEs[project.id],
  stack: project.stack.map(translateTerm),
  graph: { nodes: relabel(project.graph.nodes), edges: relabel(project.graph.edges) },
  iso: project.iso && { nodes: relabel(project.iso.nodes), edges: relabel(project.iso.edges) },
});

const galleryFor = (to: Lang): GalleryItem[] =>
  to === "es" ? galleryItems.map((item, index) => ({ ...item, ...galleryEs[index] })) : galleryItems;

const projectsFor = (to: Lang): SystemProject[] =>
  to === "es" ? systemsProjects.map(translateProject) : systemsProjects;

const experiencesFor = (to: Lang): Experience[] =>
  to === "es"
    ? experiences.map((experience, index) => ({ ...experience, ...experiencesEs[index] }))
    : experiences;

// Shallow: an entry is replaced as a whole, so lists keyed by `id` patch their DOM in place.
// The arrays are copies: the English source arrays must never be mutated by the language switch.
export const localizedProjects = shallowReactive<SystemProject[]>([...projectsFor(lang.value)]);
export const localizedExperiences = shallowReactive<Experience[]>([...experiencesFor(lang.value)]);
export const localizedGallery = shallowReactive<GalleryItem[]>([...galleryFor(lang.value)]);

watch(
  lang,
  (next) => {
    localizedProjects.splice(0, localizedProjects.length, ...projectsFor(next));
    localizedExperiences.splice(0, localizedExperiences.length, ...experiencesFor(next));
    localizedGallery.splice(0, localizedGallery.length, ...galleryFor(next));
  },
  { flush: "sync" },
);
