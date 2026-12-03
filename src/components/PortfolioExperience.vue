<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import ChapterSignal from "./narrative/ChapterSignal.vue";
import ContactScene from "./narrative/ContactScene.vue";
import SystemsScene from "./narrative/SystemsScene.vue";
import TrajectoryScene from "./narrative/TrajectoryScene.vue";
import {
  galleryImageSrcSet,
  galleryImageUrl,
  showOriginalOnError,
} from "../experiences/gallery";
import { contact } from "../experiences/contact-data";
import { sectionIndexForNode } from "../experiences/narrative-model";
import { narrativeRuntime } from "../experiences/narrative-runtime";
import {
  localizedExperiences as experiences,
  localizedGallery as artworks,
  localizedProjects as projects,
} from "../i18n/content";
import { lang, switchLang } from "../i18n/lang";
import { ui } from "../i18n/ui";

const galleryCardWidths = [320, 480, 640, 800, 960] as const;
const galleryFallbackWidths = [480, 720, 960, 1280] as const;

const chapters = computed(() => [
  { key: "career", index: "02", ...ui.chapters.career },
  { key: "systems", index: "03", ...ui.chapters.systems },
  { key: "gallery", index: "04", ...ui.chapters.gallery },
  { key: "contact", index: "05", ...ui.chapters.contact },
] as const);

const textMode = ref(false);
const currentSection = ref(0);
let unsubscribeNarrative: (() => void) | null = null;

// The animated stage and the text version share one document; the resize
// event makes the scroll runtime re-measure after the stage is hidden or shown.
const switchVersion = async (text: boolean) => {
  textMode.value = text;
  await nextTick();
  scrollTo(0, 0);
  dispatchEvent(new Event("resize"));
  if (text) document.getElementById("ref-fallback")?.focus();
};
onMounted(() => {
  unsubscribeNarrative = narrativeRuntime.subscribe((state) => {
    currentSection.value = sectionIndexForNode(state.node);
  });
});
onBeforeUnmount(() => unsubscribeNarrative?.());

const otherLang = computed(() => (lang.value === "en" ? "es" : "en"));
const enterTextMode = () => switchVersion(true);
const leaveTextMode = () => switchVersion(false);
</script>

<template>
  <div class="ref-portfolio" :class="{ 'is-text-mode': textMode }">
    <a class="ref-skip" href="#ref-fallback" @click.prevent="enterTextMode">{{ ui.skip }}</a>

    <header class="ref-header">
      <nav class="ref-index" :style="{ '--dock-i': currentSection }" :aria-label="ui.nav.label">
        <i class="ref-index__thumb" aria-hidden="true" />
        <button type="button" :aria-current="currentSection === 0 ? 'location' : undefined"><span>01</span><strong>{{ ui.nav.opening }}</strong></button>
        <button type="button" :aria-current="currentSection === 1 ? 'location' : undefined"><span>02</span><strong>{{ ui.nav.trajectory }}</strong></button>
        <button type="button" :aria-current="currentSection === 2 ? 'location' : undefined"><span>03</span><strong>{{ ui.nav.systems }}</strong></button>
        <button type="button" :aria-current="currentSection === 3 ? 'location' : undefined"><span>04</span><strong>{{ ui.nav.archive }}</strong></button>
        <button type="button" :aria-current="currentSection === 4 ? 'location' : undefined"><span>05</span><strong>{{ ui.nav.contact }}</strong></button>
        <button type="button" class="ref-index__text" @click="enterTextMode"><span>{{ ui.nav.textShort }}</span><strong>{{ ui.nav.text }}</strong></button>
        <button type="button" class="ref-index__lang" :lang="otherLang" :aria-label="ui.nav.langName" @click="switchLang(otherLang)"><span>{{ ui.nav.langShort }}</span></button>
      </nav>
    </header>

    <main class="ref-track">
      <section class="ref-stage" data-scene="hero" :aria-label="ui.hero.stage">
        <div class="ref-grain" aria-hidden="true" />

        <article class="ref-scene ref-scene--hero">
          <p class="ref-hero__meta">
            <span>{{ ui.hero.place }}</span>
            <span>{{ ui.hero.practice }}</span>
          </p>
          <h1 class="ref-hero__title">
            <span><i><b class="ref-hero__initial">D</b><b class="ref-hero__tail">IEGO</b></i></span>
            <span><i><b class="ref-hero__initial">C</b><b class="ref-hero__tail">ANO</b></i></span>
          </h1>
          <p class="ref-hero__thesis">
            <i class="ref-hero__thesis-accent" aria-hidden="true" />
            <span class="ref-hero__thesis-copy">
              {{ ui.hero.thesis }}
              <em>{{ ui.hero.principle }}</em>
            </span>
          </p>
          <div class="ref-scroll-cue"><span>{{ ui.hero.cue }}</span><i /></div>
        </article>

        <article class="ref-scene ref-scene--career"><TrajectoryScene /></article>
        <article class="ref-scene ref-scene--systems"><SystemsScene /></article>

        <article class="ref-scene ref-scene--gallery">
          <h2 class="ref-marker"><span>04</span><i aria-hidden="true" /><span>{{ ui.gallery.marker }}</span></h2>
          <div class="ref-gallery-stage" :aria-label="ui.gallery.stage">
            <button
              v-for="artwork in artworks"
              :key="artwork.src"
              class="ref-art-card"
              type="button"
              :aria-label="ui.gallery.open(artwork.title)"
              :data-cursor="artwork.title"
            >
              <img
                class="ref-art-card__masked"
                :src="galleryImageUrl(artwork.src, 640, 80)"
                :srcset="galleryImageSrcSet(artwork.src, galleryCardWidths, 80)"
                sizes="(max-width: 680px) 50vw, (max-width: 980px) 24vw, 18vw"
                :alt="artwork.alt"
                loading="lazy"
                decoding="async"
                draggable="false"
                @error="showOriginalOnError($event, artwork.src)"
              />
              <img
                class="ref-art-card__unmasked"
                :src="galleryImageUrl(artwork.src, 640, 80)"
                :srcset="galleryImageSrcSet(artwork.src, galleryCardWidths, 80)"
                sizes="(max-width: 680px) 50vw, (max-width: 980px) 24vw, 18vw"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                draggable="false"
                @error="showOriginalOnError($event, artwork.src)"
              />
            </button>
          </div>
        </article>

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

    <section id="ref-fallback" class="ref-fallback" tabindex="-1" :aria-label="ui.text.aria">
      <header>
        <span>{{ ui.text.banner }}</span>
        <component :is="textMode ? 'h1' : 'p'" class="ref-fallback__title">{{ ui.text.title }}</component>
        <nav :aria-label="ui.text.navAria">
          <a href="#ref-experience">{{ ui.text.experience }}</a>
          <a href="#ref-systems">{{ ui.text.systems }}</a>
          <a href="#ref-archive">{{ ui.text.archive }}</a>
          <a href="#ref-contact">{{ ui.text.contact }}</a>
          <button type="button" class="ref-fallback__return" @click="leaveTextMode">{{ ui.text.back }}</button>
        </nav>
      </header>

      <div id="ref-experience">
        <h2>{{ ui.text.experience }}</h2>
        <article v-for="(item, index) in experiences" :key="index">
          <span>{{ item.period }} · {{ item.company }}</span>
          <h3>{{ item.role }}</h3>
          <p>{{ item.summary }}</p>
          <p>{{ item.focus.join(" · ") }}</p>
        </article>
      </div>

      <div id="ref-systems">
        <h2>{{ ui.text.technicalSystems }}</h2>
        <article v-for="item in projects" :key="item.id">
          <span>{{ item.id }} · {{ item.field }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.premise }}</p>
          <p>{{ item.detail }}</p>
          <p><strong>{{ item.outcome }}</strong></p>
          <p>{{ item.stack.join(" · ") }}</p>
          <p v-if="item.repo"><a :href="item.repo" rel="noopener noreferrer">{{ item.repo.replace("https://", "") }}</a></p>
        </article>
      </div>

      <div>
        <h2>{{ ui.text.originTitle }}</h2>
        <p>{{ ui.text.origin }}</p>
      </div>

      <div id="ref-contact">
        <h2>{{ ui.text.contact }}</h2>
        <p><a :href="`mailto:${contact.email}`">{{ contact.email }}</a></p>
        <p>
          <a :href="contact.github" rel="noopener noreferrer">{{ contact.github.replace("https://", "") }}</a>
        </p>
        <p>
          <a :href="contact.linkedin" rel="noopener noreferrer">{{ contact.linkedin.replace("https://www.", "") }}</a>
        </p>
        <p>
          <a href="/downloads/diego-cano-cv.pdf" download="Diego-Fernando-Cano-CV.pdf">{{ ui.contact.downloadCv }}</a>
        </p>
      </div>

      <div id="ref-archive" class="ref-fallback-art">
        <h2>{{ ui.text.archive }}</h2>
        <figure v-for="item in artworks" :key="item.src">
          <img
            :src="galleryImageUrl(item.src, 960, 80)"
            :srcset="galleryImageSrcSet(item.src, galleryFallbackWidths, 80)"
            sizes="(max-width: 820px) 100vw, 50vw"
            :alt="item.alt"
            loading="lazy"
            decoding="async"
            @error="showOriginalOnError($event, item.src)"
          />
          <figcaption>{{ item.title }} · {{ item.type }} — {{ item.description }}</figcaption>
        </figure>
      </div>
    </section>
  </div>
</template>