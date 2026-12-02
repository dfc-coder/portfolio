import { createApp } from "vue";
import App from "./App.vue";
import { mountHeroExperience } from "./experiences/hero";
import { mountTrajectoryExperience } from "./experiences/trajectory";
import { mountSystemsExperience } from "./experiences/systems";
import { mountVisualContinuity } from "./experiences/continuity";
import { mountGalleryGel } from "./experiences/gallery";
import { mountGalleryTransition } from "./experiences/gallery-transition";
import { mountScrollSyncController } from "./experiences/scroll";
import { watch } from "vue";
import { lang } from "./i18n/lang";
import { ui } from "./i18n/ui";
import { localizedGallery } from "./i18n/content";

import "./styles/theme.css";
import "./styles/base.css";
import "./styles/shell.css";
import "./graphics/stage-graphics.css";
import "./experiences/scroll.css";
import "./experiences/hero.css";
import "./experiences/trajectory.css";
import "./experiences/trajectory-layout.css";
import "./styles/trajectory-role-fit.css";
import "./experiences/systems.css";
import "./experiences/systems-project-balance.css";
import "./experiences/continuity.css";
import "./styles/chapter-bridges.css";
import "./experiences/gallery.css";
import "./experiences/gallery-clean.css";
import "./experiences/gallery-transition.css";
import "./styles/mobile-experience.css";
import "./components/narrative/narrative-progress-rail.css";
import "./components/narrative/contact-scene.css";
import "./styles/mobile-hero-layout.css";
import "./styles/mobile-trajectory-layout.css";
import "./styles/mobile-systems-layout.css";
import "./styles/i18n-es.css";
import "./styles/grain.css";

// <html lang> drives the Spanish layout rules (i18n-es.css), so it changes in the same step as the text.
// Registered after ui.ts and content.ts, so their synchronous watchers have already run.
const syncDocumentLanguage = (next: string) => {
  document.documentElement.lang = next;
  document.title = ui.meta.title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", ui.meta.description);
};
syncDocumentLanguage(lang.value);
watch(lang, syncDocumentLanguage, { flush: "sync" });
document.documentElement.classList.add("creative-hero-pending");

createApp(App).mount("#app");

void document.fonts.ready.then(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("creative-hero-pending");
      mountScrollSyncController();
      mountVisualContinuity();
      mountHeroExperience();
      mountTrajectoryExperience();
      mountSystemsExperience();
      // Three.js (~116 KB gzipped) is only the atmosphere behind the hero: load it after first paint.
      void import("./graphics/stageGraphics").then(({ mountStageGraphics }) => mountStageGraphics());
      mountGalleryGel(localizedGallery);
      mountGalleryTransition();
    });
  });
});
