<script setup lang="ts">
import { computed } from "vue";
import ChapterSignal from "./ChapterSignal.vue";
import NarrativeHeader from "./NarrativeHeader.vue";
import NarrativeProgressRail from "./NarrativeProgressRail.vue";
import { localizedExperiences as experiences } from "../../i18n/content";
import { ui } from "../../i18n/ui";

const splitCompany = (company: string) => {
  const [organization, ...rest] = company.split(" · ");
  return { organization, location: rest.join(" · ") || ui.trajectory.remote };
};

const startYear = (period: string) => period.match(/\b\d{4}\b/)?.[0] ?? period.slice(0, 4);
const roleCount = computed(() => String(experiences.length).padStart(2, "0"));
const trajectoryRailItems = computed(() =>
  experiences.map((experience, index) => ({
    key: String(index),
    label: startYear(experience.period),
    title: experience.role,
    meta: String(index + 1).padStart(2, "0"),
  })),
);
</script>

<template>
  <div class="trajectory-experience" :aria-label="ui.trajectory.aria">
    <div class="trajectory-intro" aria-hidden="true">
      <ChapterSignal class="trajectory-intro__kicker" index="02" :label="ui.chapters.career.label" />
      <p>{{ ui.trajectory.introFirst }}<br />{{ ui.trajectory.introSecond }}</p>
    </div>

    <NarrativeHeader
      class="trajectory-header"
      variant="trajectory"
      index="02"
            :label="ui.trajectory.label"
      :meta="[ui.trajectory.span, ui.trajectory.roles(roleCount)]"
    />

    <NarrativeProgressRail
      class="trajectory-progress-rail"
      variant="trajectory"
      :items="trajectoryRailItems"
      :nav-label="ui.trajectory.railLabel"
      :go-label="ui.trajectory.goTo"
    />

    <div class="trajectory-static-chrome" aria-hidden="true">
      <div class="trajectory-static-chrome__context">
        <span>{{ ui.trajectory.organization }}</span>
        <span>{{ ui.trajectory.context }}</span>
      </div>
      <span class="trajectory-static-chrome__focus">{{ ui.trajectory.focus }}</span>
    </div>

    <div class="trajectory-entries">
      <article
        v-for="(experience, index) in experiences"
        :key="index"
        class="trajectory-entry"
        :class="{ 'trajectory-entry--long-role': experience.role.length > 24 }"
        :data-index="index"
      >
        <div class="trajectory-entry__eyebrow">
          <span>{{ String(index + 1).padStart(2, "0") }}</span><i /><time>{{ experience.period }}</time>
        </div>
        <h3>{{ experience.role }}</h3>
        <dl class="trajectory-entry__context">
          <div>
            <dt>{{ ui.trajectory.organization }}</dt>
            <dd>{{ splitCompany(experience.company).organization }}</dd>
          </div>
          <div>
            <dt>{{ ui.trajectory.context }}</dt>
            <dd>{{ splitCompany(experience.company).location }}</dd>
          </div>
        </dl>
        <div class="trajectory-entry__statement"><i /><p>{{ experience.summary }}</p></div>
        <section class="trajectory-entry__focus" :aria-label="ui.trajectory.roleFocus">
          <h4>{{ ui.trajectory.focus }}</h4>
          <ul>
            <li
              v-for="(item, tagIndex) in experience.focus"
              :key="tagIndex"
              :style="{ '--tag-index': tagIndex }"
            >
              {{ item }}
            </li>
          </ul>
        </section>
      </article>
    </div>

    <div class="trajectory-counter" aria-hidden="true">
      <span>{{ ui.trajectory.role }}</span>
      <div class="trajectory-counter__row">
        <div class="trajectory-counter__viewport">
          <div class="trajectory-counter__track">
            <span v-for="(_, index) in experiences" :key="index">{{ String(index + 1).padStart(2, "0") }}</span>
          </div>
        </div>
        <i /><span>{{ roleCount }}</span>
      </div>
    </div>
  </div>
</template>
