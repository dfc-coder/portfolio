<script setup lang="ts">
import { contact } from "../../experiences/contact-data";
import { ui } from "../../i18n/ui";
</script>

<template>
  <section class="contact-scene" :aria-label="ui.contact.aria">
    <h2 class="ref-marker"><span>05</span><i aria-hidden="true" /><span>{{ ui.contact.marker }}</span></h2>

    <div class="contact-scene__body">
      <p class="contact-scene__statement">
        {{ ui.contact.statement }} <em>{{ ui.contact.accent }}</em>
      </p>
      <p class="contact-scene__lede">{{ ui.contact.lede }}</p>

      <ul class="contact-scene__list">
        <li>
          <span>{{ ui.contact.email }}</span>
          <a class="contact-scene__primary" :href="`mailto:${contact.email}`" :data-cursor="ui.contact.writeMe">
            {{ contact.email }} <i aria-hidden="true">↗</i>
          </a>
        </li>
        <li>
          <span>{{ ui.contact.github }}</span>
          <a :href="contact.github" rel="noopener noreferrer" target="_blank" :data-cursor="ui.contact.viewGithub">
            github.com/dfc-coder <i aria-hidden="true">↗</i>
          </a>
        </li>
        <li>
          <span>{{ ui.contact.linkedin }}</span>
          <a :href="contact.linkedin" rel="noopener noreferrer" target="_blank" :data-cursor="ui.contact.viewLinkedIn">
            linkedin.com/in/software-engineer-diegocano <i aria-hidden="true">↗</i>
          </a>
        </li>
        <li>
          <span>{{ ui.contact.cvLabel }}</span>
          <a
            class="contact-scene__download"
            href="/downloads/diego-cano-cv.pdf"
            download="Diego-Fernando-Cano-CV.pdf"
            :data-cursor="ui.contact.downloadCv"
          >
            {{ ui.contact.downloadCv }} <i aria-hidden="true">↓</i>
          </a>
        </li>
      </ul>
    </div>
  </section>
</template>
