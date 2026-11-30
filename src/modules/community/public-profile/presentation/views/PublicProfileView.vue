<script setup lang="ts">
import { ref, watch } from "vue";
import PublicProfileAlbumMosaic from "../components/PublicProfileAlbumMosaic.vue";
import PublicProfileGenres from "../components/PublicProfileGenres.vue";
import PublicProfileRecentRatings from "../components/PublicProfileRecentRatings.vue";
import type {
  PublicProfileAlbumRankingResponse,
  PublicProfileResponse,
} from "../../types/publicProfile";

const props = withDefaults(
  defineProps<{
    profile: PublicProfileResponse | null;
    annualRanking: PublicProfileAlbumRankingResponse | null;
    year: number;
    loading?: boolean;
    error?: string | null;
  }>(),
  {
    loading: false,
    error: null,
  }
);

const emit = defineEmits<{
  "update:year": [year: number];
  retry: [];
}>();

const avatarFailed = ref(false);
watch(
  () => props.profile?.user.avatarUrl,
  () => {
    avatarFailed.value = false;
  }
);

const monthYearFormatter = new Intl.DateTimeFormat("es-ES", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const scoreFormatter = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

function joinedAtLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Fecha de registro no disponible"
    : `Desde ${monthYearFormatter.format(date)}`;
}
</script>

<template>
  <main
    class="mx-auto w-full max-w-7xl px-4 py-6 text-gray-900 dark:text-gray-100 sm:px-6 sm:py-8 lg:px-8"
  >
    <div v-if="loading" class="py-16 text-center" role="status" aria-live="polite">
      <span
        class="inline-flex items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-200"
      >
        <i
          class="fa-solid fa-compact-disc animate-spin text-xl text-rv-pink motion-reduce:animate-none"
          aria-hidden="true"
        />
        Cargando perfil musical...
      </span>
    </div>

    <div v-else-if="error" class="py-14 text-center" role="alert">
      <p class="font-semibold text-gray-900 dark:text-white">No se pudo cargar el perfil.</p>
      <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 min-h-10 rounded-lg bg-rv-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rv-pink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:bg-gray-200 dark:text-rv-navy dark:hover:bg-rv-pink dark:hover:text-white dark:focus-visible:outline-rv-pink"
        @click="emit('retry')"
      >
        Reintentar
      </button>
    </div>

    <div
      v-else-if="!profile"
      class="py-14 text-center text-sm text-gray-600 dark:text-gray-300"
      role="status"
    >
      Perfil no disponible.
    </div>

    <template v-else>
      <header
        class="flex min-w-0 items-center gap-4 border-b border-gray-200 pb-5 dark:border-white/10 sm:gap-5 sm:pb-6"
      >
        <div
          class="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gray-200 ring-2 ring-rv-pink/70 dark:bg-rv-darkSurface sm:h-20 sm:w-20"
        >
          <img
            v-if="profile.user.avatarUrl && !avatarFailed"
            :src="profile.user.avatarUrl"
            :alt="`Avatar de ${profile.user.displayName}`"
            class="h-full w-full object-cover"
            @error="avatarFailed = true"
          />
          <svg
            v-else
            viewBox="0 0 64 64"
            class="h-full w-full p-3 text-gray-500 dark:text-gray-300"
            fill="currentColor"
            role="img"
            :aria-label="`Avatar no disponible de ${profile.user.displayName}`"
          >
            <path
              d="M32 32a12 12 0 1 0 0-24 12 12 0 0 0 0 24Zm0 5C17.64 37 6 47 6 59h52c0-12-11.64-22-26-22Z"
            />
          </svg>
        </div>
        <div class="min-w-0">
          <h1
            class="break-words text-2xl font-black leading-tight tracking-tight text-rv-navy dark:text-white sm:text-3xl"
          >
            {{ profile.user.displayName }}
          </h1>
          <p class="mt-1 text-sm capitalize text-gray-600 dark:text-gray-300">
            {{ joinedAtLabel(profile.user.joinedAt) }}
          </p>
        </div>
      </header>

      <dl
        class="grid grid-cols-2 divide-x divide-y divide-gray-200/80 border-b border-gray-200 py-4 dark:divide-white/10 dark:border-white/10 sm:grid-cols-4 sm:divide-y-0 sm:py-5"
      >
        <div class="px-3 py-2 first:pl-0 sm:py-1">
          <dt class="text-xs text-gray-600 dark:text-gray-300">Discos votados</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-rv-navy dark:text-white">
            {{ profile.summary.ratedDiscCount }}
          </dd>
        </div>
        <div class="px-3 py-2 sm:py-1">
          <dt class="text-xs text-gray-600 dark:text-gray-300">Nota media</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-rv-navy dark:text-white">
            {{
              profile.summary.averageRating === null
                ? "—"
                : scoreFormatter.format(profile.summary.averageRating)
            }}
          </dd>
        </div>
        <div class="px-3 py-2 first:pl-0 sm:py-1">
          <dt class="text-xs text-gray-600 dark:text-gray-300">Artistas valorados</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-rv-navy dark:text-white">
            {{ profile.summary.distinctArtistCount }}
          </dd>
        </div>
        <div class="px-3 py-2 sm:py-1">
          <dt class="text-xs text-gray-600 dark:text-gray-300">Géneros valorados</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-rv-navy dark:text-white">
            {{ profile.summary.distinctGenreCount }}
          </dd>
        </div>
      </dl>

      <div class="mt-6 grid min-w-0 gap-8 lg:grid-cols-2 lg:gap-10">
        <PublicProfileAlbumMosaic
          title="Favoritos del año"
          :albums="annualRanking?.year === year ? annualRanking.items : []"
          :year="year"
          @update:year="emit('update:year', $event)"
        />
        <PublicProfileAlbumMosaic
          title="Favoritos de todos los tiempos"
          :albums="profile.allTimeFavoriteAlbums"
        />
      </div>

      <div
        class="mt-8 grid min-w-0 gap-8 border-t border-gray-200 pt-6 dark:border-white/10 lg:grid-cols-2 lg:gap-10"
      >
        <PublicProfileGenres :genres="profile.favoriteGenres" />
        <PublicProfileRecentRatings :ratings="profile.recentRatings" />
      </div>
    </template>
  </main>
</template>
