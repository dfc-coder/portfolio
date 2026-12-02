import { galleryItems } from "./gallery";
import { systemsProjects } from "./systems-projects";
import { experiences } from "./trajectory-data";

export type NarrativeModel = {
  careerStartNode: number;
  chapterSystemsNode: number;
  systemsStartNode: number;
  chapterGalleryNode: number;
  galleryStartNode: number;
  virtualChapterContactNode: number;
  virtualLastNode: number;
  physicalChapterContactNode: number;
  physicalLastNode: number;
};

export const buildNarrativeModel = (
  experienceCount = experiences.length,
  systemCount = systemsProjects.length,
  artworkCount = galleryItems.length,
): NarrativeModel => {
  const careerStartNode = 2;
  const chapterSystemsNode = careerStartNode + experienceCount;
  const systemsStartNode = chapterSystemsNode + 1;
  const chapterGalleryNode = systemsStartNode + systemCount;
  const galleryStartNode = chapterGalleryNode + 1;
  const virtualChapterContactNode = galleryStartNode + artworkCount;
  const virtualLastNode = virtualChapterContactNode + 1;
  const physicalChapterContactNode = galleryStartNode + 1;
  const physicalLastNode = physicalChapterContactNode + 1;

  return {
    careerStartNode,
    chapterSystemsNode,
    systemsStartNode,
    chapterGalleryNode,
    galleryStartNode,
    virtualChapterContactNode,
    virtualLastNode,
    physicalChapterContactNode,
    physicalLastNode,
  };
};

// Index of the menu section that owns a virtual node. Chapter bridges belong to the section they introduce.
export const sectionIndexForNode = (
  node: number,
  model: NarrativeModel = narrativeModel,
): number => {
  if (node < model.careerStartNode - 0.5) return 0;
  if (node < model.systemsStartNode - 0.5) return 1;
  if (node < model.galleryStartNode - 0.5) return 2;
  if (node < model.virtualChapterContactNode - 0.5) return 3;
  return 4;
};

export const narrativeModel = buildNarrativeModel();
