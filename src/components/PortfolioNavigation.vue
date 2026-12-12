<script setup lang="ts">
import { computed } from "vue";
import { lang, switchLang } from "../i18n/lang";
import { ui } from "../i18n/ui";

defineProps<{ currentSection: number }>();
const emit = defineEmits<{ "enter-text-mode": [] }>();

const otherLang = computed(() => (lang.value === "en" ? "es" : "en"));
const enterTextMode = () => emit("enter-text-mode");
</script>

<template>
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
</template>
