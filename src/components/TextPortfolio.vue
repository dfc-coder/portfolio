<script setup lang="ts">
import { computed } from "vue";
import {
  galleryImageSrcSet,
  galleryImageUrl,
  showOriginalOnError,
} from "../experiences/gallery";
import { contact } from "../experiences/contact-data";
import {
  localizedExperiences as experiences,
  localizedGallery as artworks,
  localizedProjects as projects,
} from "../i18n/content";
import { lang, switchLang } from "../i18n/lang";
import { ui } from "../i18n/ui";

defineProps<{ textMode: boolean }>();
const emit = defineEmits<{ "leave-text-mode": [] }>();

const galleryFallbackWidths = [480, 720, 960, 1280] as const;
const otherLang = computed(() => (lang.value === "en" ? "es" : "en"));
const leaveTextMode = () => emit("leave-text-mode");
</script>

<template>
  <section id="ref-fallback" class="ref-fallback" tabindex="-1" :aria-label="ui.text.aria">
    <header>
      <span>{{ ui.text.banner }}</span>
      <component :is="textMode ? 'h1' : 'p'" class="ref-fallback__title">{{ ui.text.title }}</component>
      <nav :aria-label="ui.text.navAria">
        <a href="#ref-experience">{{ ui.text.experience }}</a>
        <a href="#ref-systems">{{ ui.text.systems }}</a>
        <a href="#ref-archive">{{ ui.text.archive }}</a>
        <a href="#ref-contact">{{ ui.text.contact }}</a>
        <button type="button" class="ref-fallback__lang" :lang="otherLang" @click="switchLang(otherLang)">{{ ui.nav.langName }}</button>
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
</template>
