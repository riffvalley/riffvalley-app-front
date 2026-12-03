<script setup lang="ts">
import { ref, watch } from "vue";

const props = defineProps<{
  src: string | null;
  alt: string;
}>();

const imageFailed = ref(false);

watch(
  () => props.src,
  () => {
    imageFailed.value = false;
  }
);
</script>

<template>
  <div class="relative aspect-square overflow-hidden bg-rv-navy text-white dark:bg-rv-darkSurface">
    <img
      v-if="src && !imageFailed"
      :src="src"
      :alt="alt"
      class="h-full w-full object-cover"
      loading="lazy"
      @error="imageFailed = true"
    />
    <div
      v-else
      class="flex h-full w-full items-center justify-center bg-gradient-to-br from-rv-pink/80 via-rv-purple to-rv-navy text-white"
      role="img"
      :aria-label="`${alt}; portada no disponible`"
    >
      <svg aria-hidden="true" viewBox="0 0 64 64" class="h-2/5 w-2/5 opacity-80" fill="none">
        <circle cx="32" cy="32" r="29" stroke="currentColor" stroke-width="2" />
        <circle cx="32" cy="32" r="17" stroke="currentColor" stroke-width="2" />
        <circle cx="32" cy="32" r="5" fill="currentColor" />
        <path
          d="M32 3v12M61 32H49M32 61V49M3 32h12"
          stroke="currentColor"
          stroke-width="1.5"
          opacity=".65"
        />
      </svg>
    </div>
  </div>
</template>
