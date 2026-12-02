<script setup lang="ts">
import { nextTick, ref } from "vue";
import SystemDiagram from "./narrative/SystemDiagram.vue";
import {
  galleryItems as artworks,
  galleryImageSrcSet,
  galleryImageUrl,
  type GalleryItem,
} from "../experiences/gallery";
import { systemsProjects as projects } from "../experiences/systems-projects";
import { experiences } from "../experiences/trajectory-data";

const menuDialog = ref<HTMLDialogElement | null>(null);
const lightbox = ref<HTMLDialogElement | null>(null);
const menuOpen = ref(false);
const activeArtwork = ref<GalleryItem | null>(null);

const toggleMenu = () => {
  const dialog = menuDialog.value;
  if (!dialog) return;
  if (dialog.open) dialog.close();
  else {
    dialog.showModal();
    menuOpen.value = true;
  }
};

const openArtwork = async (artwork: GalleryItem) => {
  activeArtwork.value = artwork;
  await nextTick();
  lightbox.value?.showModal();
};

</script>

<template>
  <div class="cyd-home">
    <a class="cyd-skip" href="#intro">Skip to content</a>

    <div class="cyd-wordmark" aria-hidden="true">
      <div class="cyd-wordmark__track"><span>DIEGO CANO&nbsp;·&nbsp;</span><span>DIEGO CANO&nbsp;·&nbsp;</span></div>
    </div>

    <header class="cyd-header">
      <a class="cyd-header__brand" href="#intro" aria-label="DC — Diego Cano home">DC</a>
      <p class="cyd-header__role">SOFTWARE ENGINEER<br />+ CREATIVE TECHNOLOGIST</p>
      <nav class="cyd-header__nav" aria-label="Main navigation">
        <a href="#work">Work</a>
        <a href="#trajectory">Experience</a>
        <a href="#systems">Systems</a>
      </nav>
      <button
        class="cyd-header__menu-button"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="cyd-menu"
        @click="toggleMenu"
      >
        <span>Menu</span><i aria-hidden="true"><b /><b /><b /></i>
      </button>
    </header>

    <dialog
      id="cyd-menu"
      ref="menuDialog"
      class="cyd-menu"
      aria-label="Main navigation"
      @click.self="menuDialog?.close()"
      @close="menuOpen = false"
    >
      <div class="cyd-menu__top"><a href="#intro" @click="menuDialog?.close()">DC</a><button type="button" @click="menuDialog?.close()">Close ×</button></div>
      <nav aria-label="Main navigation menu">
        <a href="#work" @click="menuDialog?.close()">Work</a>
        <a href="#trajectory" @click="menuDialog?.close()">Experience</a>
        <a href="#systems" @click="menuDialog?.close()">Systems</a>
      </nav>
      <p>SOFTWARE · INTELLIGENCE · OBJECTS</p>
    </dialog>

    <main>
      <section id="intro" class="cyd-hero" aria-labelledby="hero-title">
        <div class="cyd-hero__bar">
          <span>SOFTWARE · INTELLIGENCE · OBJECTS</span>
          <a href="#work">SCROLL TO EXPLORE <i aria-hidden="true">↓</i></a>
        </div>

        <div class="cyd-hero__composition">
          <button
            class="cyd-hero__image"
            type="button"
            :aria-label="`01 / MATERIAL STUDY — ${artworks[0].alt} — Open ${artworks[0].title}`"
            @click="openArtwork(artworks[0])"
          >
            <i aria-hidden="true" />
            <img
              :src="galleryImageUrl(artworks[0].src, 960, 86)"
              :srcset="galleryImageSrcSet(artworks[0].src, [640, 960, 1280], 86)"
              sizes="(max-width: 700px) 100vw, 48vw"
              :alt="artworks[0].alt"
              fetchpriority="high"
            />
            <span>01 / MATERIAL STUDY</span>
          </button>

          <div class="cyd-hero__copy" data-reveal>
            <h1 id="hero-title"><span>Software</span><em>Engineer</em></h1>
            <p>
              I design software systems, intelligent products and physical ideas with one principle:
              <em>complexity must become legible.</em>
            </p>
            <a class="cyd-pill" href="#systems">Explore the systems <span aria-hidden="true">↗</span></a>
          </div>
          <span class="cyd-sticker" aria-hidden="true">SOFTWARE<br />× DESIGN</span>
        </div>
      </section>

      <section id="work" class="cyd-section cyd-work" aria-labelledby="work-title">
        <div class="cyd-section__intro" data-reveal>
          <p class="cyd-kicker"><span>01</span> VISUAL ARCHIVE</p>
          <h2 id="work-title">My first language was design — <em>here the argument turns visual.</em></h2>
          <p class="cyd-section__lede">Objects, proportion, material honesty. That eye never left the engineering; it only changed medium. What follows is the other half of the practice, where the argument is visual.</p>
        </div>

        <div class="cyd-work__grid">
          <button
            v-for="(artwork, index) in artworks"
            :key="artwork.src"
            class="cyd-work-card"
            :class="`cyd-work-card--${index % 4}`"
            type="button"
            data-reveal
            @click="openArtwork(artwork)"
          >
            <span class="cyd-work-card__image">
              <img
                :src="galleryImageUrl(artwork.src, 640, 82)"
                :srcset="galleryImageSrcSet(artwork.src, [320, 480, 640, 800], 82)"
                sizes="(max-width: 650px) 88vw, (max-width: 1000px) 42vw, 30vw"
                :alt="artwork.alt"
                loading="lazy"
                decoding="async"
              />
              <i aria-hidden="true">↗</i>
            </span>
            <span class="cyd-work-card__caption"><b>{{ artwork.title }}</b><small>{{ artwork.type }}</small></span>
          </button>
        </div>
      </section>

      <section id="trajectory" class="cyd-section cyd-trajectory" aria-labelledby="trajectory-title">
        <div class="cyd-section__intro" data-reveal>
          <p class="cyd-kicker"><span>02</span> EXPERIENCE</p>
          <h2 id="trajectory-title">The path behind <em>the practice.</em></h2>
        </div>
        <div class="cyd-trajectory__list">
          <article v-for="(experience, index) in experiences" :key="experience.period" class="cyd-role" data-reveal>
            <span class="cyd-role__index">{{ String(index + 1).padStart(2, "0") }}</span>
            <div class="cyd-role__main">
              <p>{{ experience.period }} · {{ experience.company }}</p>
              <h3>{{ experience.role }}</h3>
              <p class="cyd-role__summary">{{ experience.summary }}</p>
              <ul><li v-for="skill in experience.focus" :key="skill">{{ skill }}</li></ul>
            </div>
            <span class="cyd-role__arrow" aria-hidden="true">↗</span>
          </article>
        </div>
      </section>

      <section id="systems" class="cyd-section cyd-systems" aria-labelledby="systems-title">
        <div class="cyd-section__intro" data-reveal>
          <p class="cyd-kicker"><span>03</span> SELECTED SYSTEMS</p>
          <h2 id="systems-title">Complexity, made <em>legible.</em></h2>
          <p class="cyd-section__lede">Technical systems and project descriptions from the current portfolio.</p>
        </div>
        <div class="cyd-systems__grid">
          <article v-for="project in projects" :key="project.id" class="cyd-system-card" data-reveal>
            <header><span>{{ project.code }}</span><span>{{ project.field }}</span></header>
            <div class="cyd-system-card__diagram"><SystemDiagram :project="project" /></div>
            <div class="cyd-system-card__copy">
              <h3>{{ project.title }}</h3>
              <p>{{ project.premise }}</p>
              <details><summary>System notes</summary><p>{{ project.detail }}</p><ul><li v-for="item in project.stack" :key="item">{{ item }}</li></ul></details>
            </div>
          </article>
        </div>
      </section>
    </main>

    <footer class="cyd-footer">
      <a href="#intro" class="cyd-footer__mark">DIEGO CANO <span>↑</span></a>
      <p>SOFTWARE ENGINEER · CREATIVE TECHNOLOGIST</p>
      <a href="mailto:diegocanomera@gmail.com">Contact ↗</a>
    </footer>

    <dialog ref="lightbox" class="cyd-lightbox" aria-label="Artwork preview" @click.self="lightbox?.close()" @close="activeArtwork = null">
      <button class="cyd-lightbox__close" type="button" aria-label="Close preview" @click="lightbox?.close()">Close ×</button>
      <template v-if="activeArtwork">
        <img :src="galleryImageUrl(activeArtwork.src, 1600, 88)" :alt="activeArtwork.alt" />
        <div><h2>{{ activeArtwork.title }}</h2><p>{{ activeArtwork.type }} — {{ activeArtwork.description }}</p></div>
      </template>
    </dialog>
  </div>
</template>
