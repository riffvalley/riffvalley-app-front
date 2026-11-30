<script setup lang="ts">
import { inject } from "vue";
import { discCardDialogKey } from "@/composables/discCardDialog";
import PublicProfileCover from "./PublicProfileCover.vue";
import type { PublicProfileAlbum } from "../../types/publicProfile";

const props = defineProps<{
  title: string;
  albums: readonly PublicProfileAlbum[];
}>();

const emit = defineEmits<{ updated: [] }>();
const discCardDialog = inject(discCardDialogKey, null);

const scoreFormatter = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

function openAlbum(discId: string): void {
  discCardDialog?.open(discId, {
    onClose: (changed) => {
      if (changed) emit("updated");
    },
  });
}
</script>

<template>
  <section class="min-w-0" :aria-label="title">
    <header class="mb-3 flex min-h-9 items-center">
      <h2 class="text-lg font-bold tracking-tight text-rv-navy dark:text-white sm:text-xl">
        {{ title }}
      </h2>
    </header>

    <p
      v-if="props.albums.length === 0"
      role="status"
      class="py-8 text-sm text-gray-600 dark:text-gray-300"
    >
      Todavía no hay discos favoritos en este periodo.
    </p>

    <ol v-else class="profile-album-mosaic" :aria-label="title">
      <li
        v-for="(album, index) in props.albums.slice(0, 5)"
        :key="album.discId"
        class="profile-album-tile min-w-0 overflow-hidden rounded-md bg-rv-navy shadow-sm ring-1 ring-black/10 dark:ring-white/10"
        :class="{ 'profile-album-tile--featured': index === 0 }"
      >
        <button
          type="button"
          class="group relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:focus-visible:outline-rv-pink"
          :aria-label="`Abrir ficha de ${album.title}, ${album.artist?.name ?? 'artista no disponible'}`"
          aria-haspopup="dialog"
          @click="openAlbum(album.discId)"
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
        </button>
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
