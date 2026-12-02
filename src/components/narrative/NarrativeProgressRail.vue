<script setup lang="ts">
type RailItem = {
  key: string;
  label: string;
  /** Spoken name when the checkpoint is a button; the label (a year, a code) alone says little. */
  title?: string;
  meta?: string;
};

const props = defineProps<{
  items: RailItem[];
  variant: "trajectory" | "systems";
  /** Makes each checkpoint a button; the scroll runtime reads data-index to travel there. */
  navLabel?: string;
  goLabel?: (label: string) => string;
}>();

const interactive = props.navLabel !== undefined;

const axisClass = props.variant === "trajectory" ? "trajectory-axis" : "systems-axis";
const itemsClass = props.variant === "trajectory" ? "trajectory-years" : "systems-axis-items";
const itemClass = props.variant === "trajectory" ? "trajectory-year" : "systems-axis-item";
</script>

<template>
  <div
    class="narrative-progress-rail narrative-rail"
    :class="axisClass"
    :aria-hidden="interactive ? undefined : 'true'"
    :role="interactive ? 'navigation' : undefined"
    :data-rail="interactive ? variant : undefined"
    :aria-label="navLabel"
  >
    <i class="narrative-progress-rail__progress" />
    <div class="narrative-progress-rail__items" :class="itemsClass">
      <component
        :is="interactive ? 'button' : 'div'"
        v-for="(item, index) in items"
        :key="item.key"
        class="narrative-progress-rail__item"
        :class="[itemClass, { 'is-interactive': interactive }]"
        :type="interactive ? 'button' : undefined"
        :aria-label="interactive && goLabel ? goLabel(item.title ?? item.label) : undefined"
        :data-index="index"
        :style="{ '--rail-slot': items.length > 1 ? index / (items.length - 1) : 0, '--rail-count': items.length }"
      >
        <i />
        <b>{{ item.label }}</b>
        <span v-if="item.meta" class="narrative-progress-rail__meta">{{ item.meta }}</span>
      </component>
    </div>
  </div>
</template>
