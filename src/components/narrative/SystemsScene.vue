<script setup lang="ts">
import { computed } from "vue";
import ChapterSignal from "./ChapterSignal.vue";
import NarrativeHeader from "./NarrativeHeader.vue";
import NarrativeProgressRail from "./NarrativeProgressRail.vue";
import SystemDiagram from "./SystemDiagram.vue";
import { localizedProjects as projects } from "../../i18n/content";
import { ui } from "../../i18n/ui";

const publicCodeCount = computed(() => String(projects.filter((project) => project.repo).length).padStart(2, "0"));

const systemCount = computed(() => String(projects.length).padStart(2, "0"));
const systemRailItems = computed(() =>
  projects.map((project) => ({
    key: project.id,
    label: project.code,
  })),
);
</script>

<template>
  <div class="systems-experience" :aria-label="ui.systems.aria">
    <div class="systems-intro" aria-hidden="true">
      <ChapterSignal class="systems-intro__kicker" index="03" :label="ui.chapters.systems.label" />
      <p>{{ ui.systems.introFirst }}<br /><em>{{ ui.systems.introAccent }}</em></p>
    </div>

    <NarrativeHeader
      class="systems-header"
      variant="systems"
      index="03"
      :label="ui.systems.label"
      :meta="[ui.systems.count(systemCount), ui.systems.publicCode(publicCodeCount)]"
    />

    <NarrativeProgressRail
      class="systems-progress-rail"
      variant="systems"
      :items="systemRailItems"
      :nav-label="ui.systems.railLabel"
      :go-label="ui.systems.goTo"
    />

    <div class="systems-static-chrome" aria-hidden="true">
      <div class="systems-static-chrome__architecture">
        <span>{{ ui.systems.architecture }}</span><i />
      </div>
      <div class="systems-static-chrome__detail"><span>{{ ui.systems.note }}</span></div>
      <div class="systems-static-chrome__evidence"><span>{{ ui.systems.evidence }}</span><i /></div>
      <div class="systems-static-chrome__implementation"><span>{{ ui.systems.implementation }}</span></div>
    </div>

    <div class="systems-projects">
      <article
        v-for="(project, index) in projects"
        :key="project.id"
        class="systems-project"
        :data-index="index"
        :data-project="project.id"
      >
        <div class="systems-project__identity">
          <h3>{{ project.title }}</h3>
          <p class="systems-project__premise">{{ project.premise }}</p>
          <a
            v-if="project.repo"
            class="systems-project__repo"
            :data-cursor="ui.systems.viewCode"
            :href="project.repo"
            rel="noopener noreferrer"
            target="_blank"
          >
            <span>{{ ui.systems.source }}</span>{{ project.repo.replace("https://", "") }}<i aria-hidden="true">↗</i>
          </a>
        </div>

        <section class="systems-project__architecture">
          <h4 class="sr-only">{{ ui.systems.architecture }}</h4>

          <div class="systems-graph-field" :class="{ 'is-iso': project.iso }">
            <div class="systems-graph-field__crosshair" aria-hidden="true" />
            <SystemDiagram :project="project" />
          </div>
        </section>

        <section class="systems-project__detail">
          <h4 class="sr-only">{{ ui.systems.note }}</h4>
          <p>{{ project.detail }}</p>
        </section>

        <section class="systems-project__evidence">
          <h4 class="sr-only">{{ ui.systems.evidence }}</h4>
          <p>{{ project.outcome }}</p>
        </section>

        <section class="systems-project__implementation">
          <h4 class="sr-only">{{ ui.systems.implementation }}</h4>
          <ul>
            <li
              v-for="(item, stackIndex) in project.stack"
              :key="stackIndex"
              :style="{ '--stack-index': stackIndex }"
            >
              {{ item }}
            </li>
          </ul>
        </section>
      </article>
    </div>
  </div>
</template>
