<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import PortfolioNavigation from "./PortfolioNavigation.vue";
import TextPortfolio from "./TextPortfolio.vue";
import ChapterSignal from "./narrative/ChapterSignal.vue";
import ContactScene from "./narrative/ContactScene.vue";
import GalleryScene from "./narrative/GalleryScene.vue";
import HeroScene from "./narrative/HeroScene.vue";
import SystemsScene from "./narrative/SystemsScene.vue";
import TrajectoryScene from "./narrative/TrajectoryScene.vue";
import { sectionIndexForNode } from "../experiences/narrative-model";
import { narrativeRuntime } from "../experiences/narrative-runtime";
import { ui } from "../i18n/ui";

const chapters = computed(() => [
  { key: "career", index: "02", ...ui.chapters.career },
  { key: "systems", index: "03", ...ui.chapters.systems },
  { key: "gallery", index: "04", ...ui.chapters.gallery },
  { key: "contact", index: "05", ...ui.chapters.contact },
] as const);

const textMode = ref(false);
const currentSection = ref(0);
let unsubscribeNarrative: (() => void) | null = null;

// Both versions stay mounted so the scroll runtime retains its DOM references.
const switchVersion = async (text: boolean) => {
  textMode.value = text;
  await nextTick();
  scrollTo(0, 0);
  dispatchEvent(new Event("resize"));
  if (text) document.getElementById("ref-fallback")?.focus();
};

const enterTextMode = () => switchVersion(true);
const leaveTextMode = () => switchVersion(false);

onMounted(() => {
  unsubscribeNarrative = narrativeRuntime.subscribe((state) => {
    currentSection.value = sectionIndexForNode(state.node);
  });
});
onBeforeUnmount(() => unsubscribeNarrative?.());
</script>

<template>
  <div class="ref-portfolio" :class="{ 'is-text-mode': textMode }">
    <a class="ref-skip" href="#ref-fallback" @click.prevent="enterTextMode">{{ ui.skip }}</a>
    <PortfolioNavigation :current-section="currentSection" @enter-text-mode="enterTextMode" />

    <main class="ref-track">
      <section class="ref-stage" data-scene="hero" :aria-label="ui.hero.stage">
        <div class="ref-grain" aria-hidden="true" />
        <HeroScene />
        <article class="ref-scene ref-scene--career"><TrajectoryScene /></article>
        <article class="ref-scene ref-scene--systems"><SystemsScene /></article>
        <GalleryScene />
        <article class="ref-scene ref-scene--contact"><ContactScene /></article>

        <article
          v-for="chapter in chapters"
          :key="chapter.key"
          class="ref-scene ref-scene--chapter"
          :data-chapter="chapter.key"
          aria-hidden="true"
        >
          <div class="ref-chapter">
            <ChapterSignal :index="chapter.index" :label="chapter.label" />
            <p>{{ chapter.line }}</p>
          </div>
        </article>
      </section>
    </main>

    <TextPortfolio :text-mode="textMode" @leave-text-mode="leaveTextMode" />
  </div>
</template>
