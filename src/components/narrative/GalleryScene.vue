<script setup lang="ts">
import {
  galleryImageSrcSet,
  galleryImageUrl,
  showOriginalOnError,
} from "../../experiences/gallery";
import { localizedGallery as artworks } from "../../i18n/content";
import { ui } from "../../i18n/ui";

const galleryCardWidths = [320, 480, 640, 800, 960] as const;
</script>

<template>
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
</template>
