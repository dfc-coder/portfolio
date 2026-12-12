<script setup lang="ts">
import { ui } from "../../i18n/ui";
</script>

<template>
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
</template>
