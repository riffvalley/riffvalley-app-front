<script setup lang="ts">
import PublicProfileCover from "./PublicProfileCover.vue";
import type { PublicProfileAlbum } from "../../types/publicProfile";

defineProps<{
  title: string;
  albums: readonly PublicProfileAlbum[];
  year?: number;
}>();

const emit = defineEmits<{
  "update:year": [year: number];
}>();

const currentYear = new Date().getUTCFullYear();
const firstYear = 2025;
const years = Array.from(
  { length: Math.max(0, currentYear - firstYear + 1) },
  (_, index) => currentYear - index
);
const scoreFormatter = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

function changeYear(event: Event): void {
  const value = Number((event.target as HTMLSelectElement).value);
  if (Number.isInteger(value) && value >= firstYear && value <= currentYear) {
    emit("update:year", value);
  }
}
</script>

<template>
  <section class="min-w-0" :aria-label="title">
    <header class="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-bold tracking-tight text-rv-navy dark:text-white sm:text-xl">
        {{ title }}
      </h2>
      <select
        v-if="year !== undefined"
        :id="`profile-year-${year}`"
        :value="year"
        aria-label="Año de los discos favoritos"
        class="min-h-9 rounded-lg border border-gray-300 bg-white px-3 py-1 text-sm font-semibold text-rv-navy shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:border-white/20 dark:bg-rv-darkSurface dark:text-white dark:focus-visible:outline-rv-pink"
        @change="changeYear"
      >
        <option v-for="availableYear in years" :key="availableYear" :value="availableYear">
          {{ availableYear }}
        </option>
      </select>
    </header>

    <p
      v-if="albums.length === 0"
      role="status"
      class="py-8 text-sm text-gray-600 dark:text-gray-300"
    >
      {{
        year === undefined
          ? "Todavía no hay discos valorados."
          : `No hay discos valorados en ${year}.`
      }}
    </p>

    <ol v-else class="profile-album-mosaic" :aria-label="title">
      <li
        v-for="(album, index) in albums.slice(0, 5)"
        :key="album.discId"
        class="profile-album-tile group relative min-w-0 overflow-hidden rounded-md bg-rv-navy shadow-sm ring-1 ring-black/10 dark:ring-white/10"
        :class="{ 'profile-album-tile--featured': index === 0 }"
      >
        <PublicProfileCover
          :src="album.coverUrl"
          :alt="`Portada de ${album.title}`"
          class="h-full w-full"
        />
        <div
          class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent"
          aria-hidden="true"
        />
        <div class="absolute inset-x-0 bottom-0 min-w-0 p-2 text-white sm:p-3">
          <p
            class="line-clamp-2 break-words text-xs font-bold leading-tight drop-shadow sm:text-sm"
            :title="album.title"
          >
            {{ album.title }}
          </p>
          <div class="mt-1 flex min-w-0 items-end justify-between gap-1">
            <p
              class="line-clamp-1 min-w-0 break-all text-[10px] leading-tight text-white/90 drop-shadow sm:text-xs"
              :title="album.artist?.name ?? 'Artista no disponible'"
            >
              {{ album.artist?.name ?? "Artista no disponible" }}
            </p>
            <span
              class="shrink-0 rounded bg-black/60 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white sm:text-sm"
              :aria-label="`Nota ${scoreFormatter.format(album.rating)} sobre 10`"
            >
              {{ scoreFormatter.format(album.rating) }}
            </span>
          </div>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.profile-album-mosaic {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
  gap: 0.5rem;
  aspect-ratio: 2 / 1;
}

.profile-album-tile {
  aspect-ratio: 1;
}

.profile-album-tile--featured {
  grid-column: span 2;
  grid-row: span 2;
}

@media (max-width: 639px) {
  .profile-album-mosaic {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    aspect-ratio: 1 / 1;
  }
}
</style>
