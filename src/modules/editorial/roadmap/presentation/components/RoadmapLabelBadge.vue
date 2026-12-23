<script setup lang="ts">
import { computed } from "vue";
import type { RoadmapLabel } from "../../types/roadmap";
import { roadmapColorSwatchStyle } from "../../application/roadmapColor";

const props = defineProps<{ label: RoadmapLabel }>();
const swatchStyle = computed(() => roadmapColorSwatchStyle(props.label.color));
</script>

<template>
  <span
    class="inline-flex max-w-full items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-xs font-semibold text-gray-800 dark:border-white/15 dark:bg-rv-darkSurface dark:text-gray-100"
  >
    <span
      class="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10 dark:border-white/20"
      :style="swatchStyle"
      aria-hidden="true"
    />
    <span class="truncate">{{ label.name }}</span>
  </span>
</template>
