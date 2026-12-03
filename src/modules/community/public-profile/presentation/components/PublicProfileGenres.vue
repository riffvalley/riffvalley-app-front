<script setup lang="ts">
import { computed } from "vue";
import type { PublicProfileGenre } from "../../types/publicProfile";

const props = defineProps<{ genres: readonly PublicProfileGenre[] }>();
const visibleGenres = computed(() => props.genres.slice(0, 6));
const maxCount = computed(() =>
  Math.max(1, ...visibleGenres.value.map((genre) => genre.ratedDiscCount))
);

function barWidth(count: number): string {
  return `${Math.max(0, (count / maxCount.value) * 100)}%`;
}
</script>

<template>
  <section class="min-w-0" aria-labelledby="public-profile-genres-title">
    <h2
      id="public-profile-genres-title"
      class="mb-3 text-lg font-bold tracking-tight text-rv-navy dark:text-white sm:text-xl"
    >
      Géneros más votados
    </h2>
    <p
      v-if="visibleGenres.length === 0"
      role="status"
      class="py-3 text-sm text-gray-600 dark:text-gray-300"
    >
      Aún no hay géneros valorados.
    </p>
    <ol v-else class="divide-y divide-gray-200/80 dark:divide-white/10">
      <li v-for="genre in visibleGenres" :key="genre.id" class="py-2.5">
        <div class="mb-1.5 flex min-w-0 items-baseline justify-between gap-3">
          <h3
            class="min-w-0 break-words text-sm font-semibold text-gray-900 dark:text-gray-100"
            :title="genre.name"
          >
            {{ genre.name }}
          </h3>
          <span class="shrink-0 text-xs tabular-nums text-gray-600 dark:text-gray-300">
            {{ genre.ratedDiscCount }} {{ genre.ratedDiscCount === 1 ? "disco" : "discos" }}
          </span>
        </div>
        <div
          class="h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10"
          role="img"
          :aria-label="`${genre.name}: ${genre.ratedDiscCount} ${genre.ratedDiscCount === 1 ? 'disco valorado' : 'discos valorados'}`"
        >
          <span
            class="block h-full rounded-full bg-rv-pink"
            :style="{ width: barWidth(genre.ratedDiscCount) }"
            aria-hidden="true"
          />
        </div>
      </li>
    </ol>
  </section>
</template>
