<script setup lang="ts">
import { computed } from "vue";
import PublicProfileCover from "./PublicProfileCover.vue";
import type { PublicProfileResponse } from "../../types/publicProfile";

const props = defineProps<{ ratings: PublicProfileResponse["recentRatings"] }>();
const visibleRatings = computed(() => props.ratings.slice(0, 5));
const scoreFormatter = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatActivityDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : dateFormatter.format(date);
}
</script>

<template>
  <section class="min-w-0" aria-labelledby="public-profile-recent-title">
    <h2
      id="public-profile-recent-title"
      class="mb-3 text-lg font-bold tracking-tight text-rv-navy dark:text-white sm:text-xl"
    >
      Últimas valoraciones
    </h2>
    <p
      v-if="visibleRatings.length === 0"
      role="status"
      class="py-3 text-sm text-gray-600 dark:text-gray-300"
    >
      Todavía no hay valoraciones recientes.
    </p>
    <ul v-else class="divide-y divide-gray-200/80 dark:divide-white/10">
      <li
        v-for="rating in visibleRatings"
        :key="rating.discId"
        class="flex min-w-0 items-center gap-3 py-2.5"
      >
        <PublicProfileCover
          :src="rating.coverUrl"
          :alt="`Portada de ${rating.title}`"
          class="w-12 shrink-0 rounded-sm"
        />
        <div class="min-w-0 flex-1">
          <p
            class="line-clamp-2 break-words text-sm font-semibold leading-snug text-gray-900 dark:text-white"
            :title="rating.title"
          >
            {{ rating.title }}
          </p>
          <p
            class="mt-0.5 line-clamp-1 break-all text-xs text-gray-600 dark:text-gray-300"
            :title="rating.artist?.name ?? 'Artista no disponible'"
          >
            {{ rating.artist?.name ?? "Artista no disponible" }}
          </p>
        </div>
        <div class="shrink-0 text-right">
          <p class="text-sm font-bold tabular-nums text-rv-navy dark:text-pink-200">
            {{ scoreFormatter.format(rating.rating)
            }}<span class="text-xs font-medium text-gray-600 dark:text-gray-300">/10</span>
          </p>
          <time
            class="mt-0.5 block text-[11px] text-gray-600 dark:text-gray-400"
            :datetime="rating.lastActivityAt"
          >
            {{ formatActivityDate(rating.lastActivityAt) }}
          </time>
        </div>
      </li>
    </ul>
  </section>
</template>
