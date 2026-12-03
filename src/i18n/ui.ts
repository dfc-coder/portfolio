import { shallowReactive, watch } from "vue";
import { lang, type Lang } from "./lang";

export type Chapter = { label: string; line: string };

export type UiCopy = {
  meta: { title: string; description: string };
  skip: string;
  nav: {
    label: string;
    opening: string;
    trajectory: string;
    systems: string;
    archive: string;
    contact: string;
    textShort: string;
    text: string;
    langShort: string;
    langName: string;
  };
  hero: {
    stage: string;
    place: string;
    practice: string;
    thesis: string;
    principle: string;
    cue: string;
  };
  chapters: { career: Chapter; systems: Chapter; gallery: Chapter; contact: Chapter };
  gallery: {
    marker: string;
    stage: string;
    open: (title: string) => string;
    close: string;
    closeLabel: string;
    closeCue: string;
  };
  opening: { credit: string; place: string; label: readonly [string, string, string] };
  sectionMeta: string;
  trajectory: {
    label: string;
    aria: string;
    introFirst: string;
    introSecond: string;
    span: string;
    roles: (count: string) => string;
    organization: string;
    context: string;
    focus: string;
    role: string;
    roleFocus: string;
    remote: string;
    railLabel: string;
    goTo: (name: string) => string;
  };
  systems: {
    label: string;
    aria: string;
    introFirst: string;
    introAccent: string;
    count: (count: string) => string;
    publicCode: (count: string) => string;
    architecture: string;
    note: string;
    evidence: string;
    implementation: string;
    source: string;
    viewCode: string;
    railLabel: string;
    goTo: (name: string) => string;
  };
  contact: {
    marker: string;
    aria: string;
    statement: string;
    accent: string;
    lede: string;
    email: string;
    github: string;
    linkedin: string;
    cvLabel: string;
    downloadCv: string;
    writeMe: string;
    viewGithub: string;
    viewLinkedIn: string;
  };
  text: {
    aria: string;
    banner: string;
    title: string;
    navAria: string;
    experience: string;
    systems: string;
    archive: string;
    contact: string;
    back: string;
    technicalSystems: string;
    originTitle: string;
    origin: string;
  };
  diagram: {
    architecture: string;
    flow: string;
    then: string;
    and: string;
    parallel: string;
    branches: string;
    dependsOn: string;
    onFailure: string;
    components: string;
    connections: string;
    to: string;
  };
};

const en: UiCopy = {
  meta: {
    title: "Diego Cano — AI engineer. Complexity, made legible.",
    description:
      "Diego Cano — AI engineer and full-stack developer. RAG, agents and NL-to-SQL for finance and banking, built local-first and auditable.",
  },
  skip: "Skip to text version",
  nav: {
    label: "Portfolio sections",
    opening: "Opening",
    trajectory: "Trajectory",
    systems: "Systems",
    archive: "Archive",
    contact: "Contact",
    textShort: "TXT",
    text: "Text version",
    langShort: "ES",
    langName: "Español",
  },
  hero: {
    stage: "Scroll-driven portfolio narrative",
    place: "BUENOS AIRES · ARGENTINA",
    practice: "SELECTED WORK / 2026",
    thesis:
      "I build AI systems — RAG, agents and NL-to-SQL for finance and banking — that run local-first and stay auditable. One principle:",
    principle: "complexity must become legible.",
    cue: "SCROLL TO ENTER",
  },
  chapters: {
    career: { label: "EXPERIENCE", line: "Where I've worked: AI, backend and full-stack roles." },
    systems: { label: "SYSTEMS", line: "What I've built, and how it works." },
    gallery: {
      label: "BACKGROUND",
      line: "I started in industrial design. Here is the visual side of my work.",
    },
    contact: { label: "CONTACT", line: "A question, a project or an idea: write to me." },
  },
  gallery: {
    marker: "VISUAL ARCHIVE",
    stage: "Visual works",
    open: (title) => `Open ${title}`,
    close: "CLOSE",
    closeLabel: "Close artwork",
    closeCue: "Close",
  },
  opening: {
    credit: "Diego Cano / Portfolio 2026",
    place: "Buenos Aires · GMT−3",
    label: ["Software", "Intelligence", "Objects"],
  },
  sectionMeta: "Section metadata",
  trajectory: {
    label: "PROFESSIONAL TRAJECTORY",
    aria: "Professional trajectory",
    introFirst: "Where I've worked:",
    introSecond: "AI, backend and full-stack roles.",
    span: "2023 — NOW",
    roles: (count) => `${count} ROLES`,
    organization: "ORGANIZATION",
    context: "CONTEXT",
    focus: "FOCUS",
    role: "ROLE",
    railLabel: "Roles index",
    goTo: (name) => `Go to ${name}`,
    roleFocus: "Role focus",
    remote: "Remote",
  },
  systems: {
    label: "SELECTED TECHNICAL SYSTEMS",
    aria: "Selected technical systems",
    introFirst: "What I've built,",
    introAccent: "and how it works.",
    count: (count) => `${count} SYSTEMS`,
    publicCode: (count) => `${count} WITH PUBLIC CODE`,
    architecture: "SYSTEM ARCHITECTURE",
    note: "SYSTEM NOTE",
    evidence: "EVIDENCE",
    implementation: "IMPLEMENTATION",
    source: "SOURCE",
    viewCode: "View code",
    railLabel: "Systems index",
    goTo: (name) => `Go to ${name}`,
  },
  contact: {
    marker: "CONTACT",
    aria: "Contact",
    statement: "Let's talk about",
    accent: "what you're building.",
    lede: "RAG, agents and local-first tools for finance and banking. Tell me the problem and we'll find the solution together.",
    email: "EMAIL",
    github: "GITHUB",
    linkedin: "LINKEDIN",
    cvLabel: "CV",
    downloadCv: "Download CV (PDF)",
    writeMe: "Email me",
    viewGithub: "View GitHub",
    viewLinkedIn: "View LinkedIn",
  },
  text: {
    aria: "Text version",
    banner: "DIEGO CANO / TEXT VERSION",
    title: "AI engineer and full-stack developer.",
    navAria: "Text version sections",
    experience: "Experience",
    systems: "Systems",
    archive: "Visual archive",
    contact: "Contact",
    back: "Back to the animated version",
    technicalSystems: "Technical systems",
    originTitle: "Background",
    origin:
      "I started in industrial design: objects, proportion, materials. That eye is still part of how I do engineering. Below is the visual side of my work.",
  },
  diagram: {
    architecture: "architecture",
    flow: "Flow",
    then: "then",
    and: "and",
    parallel: "in parallel",
    branches: "Branches",
    dependsOn: "depends on",
    onFailure: "on failure goes to",
    components: "Components",
    connections: "Connections",
    to: "to",
  },
};

const es: UiCopy = {
  meta: {
    title: "Diego Cano — Ingeniero de IA. La complejidad, hecha legible.",
    description:
      "Diego Cano — ingeniero de IA y desarrollador full-stack. RAG, agentes y NL-to-SQL para finanzas y banca, construidos local-first y auditables.",
  },
  skip: "Saltar a la versión de texto",
  nav: {
    label: "Secciones del portafolio",
    opening: "Inicio",
    trajectory: "Trayectoria",
    systems: "Sistemas",
    archive: "Archivo",
    contact: "Contacto",
    textShort: "TXT",
    text: "Versión de texto",
    langShort: "EN",
    langName: "English",
  },
  hero: {
    stage: "Narrativa del portafolio guiada por el scroll",
    place: "BUENOS AIRES · ARGENTINA",
    practice: "TRABAJO SELECTO / 2026",
    thesis:
      "Construyo sistemas de IA —RAG, agentes y NL-to-SQL para finanzas y banca— que corren local-first y se pueden auditar. Un principio:",
    principle: "la complejidad tiene que volverse legible.",
    cue: "DESLIZA PARA ENTRAR",
  },
  chapters: {
    career: { label: "EXPERIENCIA", line: "Dónde he trabajado: roles de IA, backend y full-stack." },
    systems: { label: "SISTEMAS", line: "Lo que he construido y cómo funciona." },
    gallery: {
      label: "TRAYECTORIA PREVIA",
      line: "Empecé en el diseño industrial. Este es el lado visual de mi trabajo.",
    },
    contact: { label: "CONTACTO", line: "Una duda, un proyecto o una idea: escríbeme." },
  },
  gallery: {
    marker: "ARCHIVO VISUAL",
    stage: "Obras visuales",
    open: (title) => `Abrir ${title}`,
    close: "CERRAR",
    closeLabel: "Cerrar obra",
    closeCue: "Cerrar",
  },
  opening: {
    credit: "Diego Cano / Portafolio 2026",
    place: "Buenos Aires · GMT−3",
    label: ["Software", "Inteligencia", "Objetos"],
  },
  sectionMeta: "Datos de la sección",
  trajectory: {
    label: "TRAYECTORIA PROFESIONAL",
    aria: "Trayectoria profesional",
    introFirst: "Dónde he trabajado:",
    introSecond: "roles de IA, backend y full-stack.",
    span: "2023 — HOY",
    roles: (count) => `${count} ROLES`,
    organization: "ORGANIZACIÓN",
    context: "CONTEXTO",
    focus: "ENFOQUE",
    role: "ROL",
    railLabel: "Índice de roles",
    goTo: (name) => `Ir a ${name}`,
    roleFocus: "Enfoque del rol",
    remote: "Remoto",
  },
  systems: {
    label: "SISTEMAS TÉCNICOS SELECCIONADOS",
    aria: "Sistemas técnicos seleccionados",
    introFirst: "Lo que he construido",
    introAccent: "y cómo funciona.",
    count: (count) => `${count} SISTEMAS`,
    publicCode: (count) => `${count} CON CÓDIGO PÚBLICO`,
    architecture: "ARQUITECTURA DEL SISTEMA",
    note: "NOTA DEL SISTEMA",
    evidence: "EVIDENCIA",
    implementation: "IMPLEMENTACIÓN",
    source: "CÓDIGO",
    viewCode: "Ver código",
    railLabel: "Índice de sistemas",
    goTo: (name) => `Ir a ${name}`,
  },
  contact: {
    marker: "CONTACTO",
    aria: "Contacto",
    statement: "Hablemos de",
    accent: "lo que estás construyendo.",
    lede: "RAG, agentes y herramientas local-first para finanzas y banca. Cuéntame el problema y encontraremos la solución juntos.",
    email: "CORREO",
    github: "GITHUB",
    linkedin: "LINKEDIN",
    cvLabel: "CV",
    downloadCv: "Descargar CV (PDF)",
    writeMe: "Escríbeme",
    viewGithub: "Ver GitHub",
    viewLinkedIn: "Ver LinkedIn",
  },
  text: {
    aria: "Versión de texto",
    banner: "DIEGO CANO / VERSIÓN DE TEXTO",
    title: "Ingeniero de IA y desarrollador full-stack.",
    navAria: "Secciones de la versión de texto",
    experience: "Experiencia",
    systems: "Sistemas",
    archive: "Archivo visual",
    contact: "Contacto",
    back: "Volver a la versión animada",
    technicalSystems: "Sistemas técnicos",
    originTitle: "Trayectoria previa",
    origin:
      "Empecé en el diseño industrial: objetos, proporción, materiales. Esa mirada sigue presente en mi forma de hacer ingeniería. Abajo, el lado visual de mi trabajo.",
  },
  diagram: {
    architecture: "arquitectura",
    flow: "Flujo",
    then: "luego",
    and: "y",
    parallel: "en paralelo",
    branches: "Ramas",
    dependsOn: "depende de",
    onFailure: "si falla va a",
    components: "Componentes",
    connections: "Conexiones",
    to: "a",
  },
};

const copy: Record<Lang, UiCopy> = { en, es };

// Top-level sections are swapped as whole objects: components that read `ui.systems.x` re-render,
// the rest are untouched. The watcher is synchronous so it runs inside the language switch itself.
export const ui = shallowReactive<UiCopy>({ ...copy[lang.value] });
watch(lang, (next) => Object.assign(ui, copy[next]), { flush: "sync" });
