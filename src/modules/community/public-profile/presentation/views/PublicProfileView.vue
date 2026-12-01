<script setup lang="ts">
import { ref, watch } from "vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faCrown, faMedal } from "@fortawesome/free-solid-svg-icons";
import PublicProfileAlbumMosaic from "../components/PublicProfileAlbumMosaic.vue";
import PublicProfileGenres from "../components/PublicProfileGenres.vue";
import PublicProfileRecentRatings from "../components/PublicProfileRecentRatings.vue";
import type {
  PublicProfilePeriod,
  PublicProfileResponse,
  PublicProfileUser,
} from "../../types/publicProfile";

const props = defineProps<{
  profile: PublicProfileResponse | null;
  profileUser: PublicProfileUser | null;
  period: PublicProfilePeriod;
  loading?: boolean;
  error?: string | null;
}>();

const emit = defineEmits<{
  "update:period": [period: PublicProfilePeriod];
  retry: [];
  "refresh-profile": [];
}>();

const avatarFailed = ref(false);
watch(
  () => props.profileUser?.avatarUrl,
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
const currentYear = new Date().getUTCFullYear();
const firstYear = 2025;
const years = Array.from(
  { length: Math.max(0, currentYear - firstYear + 1) },
  (_, index) => currentYear - index
);

function joinedAtLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Fecha de registro no disponible"
    : `Desde ${monthYearFormatter.format(date)}`;
}

function changePeriod(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  if (value === "all") {
    emit("update:period", value);
    return;
  }
  const selectedYear = Number(value);
  if (Number.isInteger(selectedYear) && years.includes(selectedYear)) {
    emit("update:period", selectedYear);
  }
}

function medalTier(position: number): string {
  if (position === 1) return "gold";
  if (position === 2) return "silver";
  return "bronze";
}
</script>

<template>
  <div class="w-full px-4 py-5 text-gray-900 dark:text-gray-100 sm:px-6 sm:py-6">
    <div v-if="!profileUser && loading" class="py-16 text-center" role="status" aria-live="polite">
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

    <div v-else-if="!profileUser && error" class="py-14 text-center" role="alert">
      <p class="font-semibold text-gray-900 dark:text-white">No se pudo cargar el perfil.</p>
      <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">{{ error }}</p>
      <button
        type="button"
        class="mt-4 rounded-lg border-2 border-rv-navy bg-rv-navy px-4 py-2 text-sm font-semibold text-white transition hover:border-rv-pink hover:bg-rv-pink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-pink"
        @click="emit('retry')"
      >
        Reintentar
      </button>
    </div>

    <div
      v-else-if="!profileUser"
      class="py-14 text-center text-sm text-gray-600 dark:text-gray-300"
      role="status"
    >
      Perfil no disponible.
    </div>

    <template v-else>
      <header
        class="flex min-w-0 flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-5 pr-12 dark:border-white/10 sm:gap-5"
      >
        <div class="flex min-w-0 items-center gap-4 sm:gap-5">
          <div
            class="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-gray-200 ring-2 ring-rv-pink/70 dark:bg-rv-darkSurface sm:h-20 sm:w-20"
          >
            <img
              v-if="profileUser.avatarUrl && !avatarFailed"
              :src="profileUser.avatarUrl"
              :alt="`Avatar de ${profileUser.displayName}`"
              class="h-full w-full object-cover"
              @error="avatarFailed = true"
            />
            <svg
              v-else
              viewBox="0 0 64 64"
              class="h-full w-full p-3 text-gray-500 dark:text-gray-300"
              fill="currentColor"
              role="img"
              :aria-label="`Avatar no disponible de ${profileUser.displayName}`"
            >
              <path
                d="M32 32a12 12 0 1 0 0-24 12 12 0 0 0 0 24Zm0 5C17.64 37 6 47 6 59h52c0-12-11.64-22-26-22Z"
              />
            </svg>
          </div>
          <div class="min-w-0">
            <h2
              class="break-words text-xl font-extrabold leading-tight tracking-tight text-rv-navy dark:text-white sm:text-2xl"
            >
              {{ profileUser.displayName }}
            </h2>
            <p class="mt-1 text-sm text-gray-600 first-letter:uppercase dark:text-gray-300">
              {{ joinedAtLabel(profileUser.joinedAt) }}
            </p>
          </div>
        </div>
        <label
          for="public-profile-period"
          class="flex shrink-0 items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200"
        >
          <span>Periodo</span>
          <span class="relative inline-flex">
            <select
              id="public-profile-period"
              :value="period"
              aria-label="Periodo del perfil"
              class="min-h-9 cursor-pointer appearance-none rounded-full border border-gray-300 bg-white py-1 pl-3.5 pr-9 text-sm font-semibold text-rv-navy shadow-sm transition hover:border-rv-pink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-pink dark:border-white/20 dark:bg-rv-darkCard dark:text-white"
              @change="changePeriod"
            >
              <option value="all">Todos los tiempos</option>
              <option v-for="availableYear in years" :key="availableYear" :value="availableYear">
                {{ availableYear }}
              </option>
            </select>
            <i
              class="fa-solid fa-chevron-down pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-rv-navy dark:text-white"
              aria-hidden="true"
            ></i>
          </span>
        </label>
      </header>

      <div
        v-if="loading && !profile"
        class="py-12 text-center text-sm text-gray-600 dark:text-gray-300"
        role="status"
        aria-live="polite"
      >
        Cargando estadísticas de {{ period === "all" ? "todos los tiempos" : period }}...
      </div>
      <div v-else-if="error && !profile" class="py-10 text-center" role="alert">
        <p class="text-sm text-gray-700 dark:text-gray-200">{{ error }}</p>
        <button
          type="button"
          class="mt-3 rounded-lg border-2 border-rv-navy bg-rv-navy px-4 py-2 text-sm font-semibold text-white transition hover:border-rv-pink hover:bg-rv-pink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-pink"
          @click="emit('retry')"
        >
          Reintentar
        </button>
      </div>

      <template v-else-if="profile">
        <dl class="mt-5 grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-5">
          <div
            class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 shadow-sm dark:border-white/10 dark:bg-white/5 sm:px-4"
          >
            <dt
              class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Discos votados
            </dt>
            <dd class="truncate text-2xl font-bold tabular-nums text-rv-pink">
              {{ profile.summary.ratedDiscCount }}
            </dd>
          </div>
          <div
            class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 shadow-sm dark:border-white/10 dark:bg-white/5 sm:px-4"
          >
            <dt
              class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Nota media
            </dt>
            <dd class="truncate text-2xl font-bold tabular-nums text-rv-pink">
              {{
                profile.summary.averageRating === null
                  ? "—"
                  : scoreFormatter.format(profile.summary.averageRating)
              }}
            </dd>
          </div>
          <div
            class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 shadow-sm dark:border-white/10 dark:bg-white/5 sm:px-4"
          >
            <dt
              class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Artistas valorados
            </dt>
            <dd class="truncate text-2xl font-bold tabular-nums text-rv-pink">
              {{ profile.summary.distinctArtistCount }}
            </dd>
          </div>
          <div
            class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 shadow-sm dark:border-white/10 dark:bg-white/5 sm:px-4"
          >
            <dt
              class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Géneros valorados
            </dt>
            <dd class="truncate text-2xl font-bold tabular-nums text-rv-pink">
              {{ profile.summary.distinctGenreCount }}
            </dd>
          </div>
          <div
            class="col-span-2 min-w-0 rounded-2xl border border-gray-200 bg-gray-50 px-3 py-3 text-center shadow-sm xl:col-span-1 dark:border-white/10 dark:bg-white/5 sm:px-4"
          >
            <dt
              class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              Posición
            </dt>
            <dd
              class="flex min-h-8 items-center justify-center text-2xl font-bold tabular-nums text-rv-pink"
            >
              <span v-if="profile.communityRanking.position === null">—</span>
              <span
                v-else-if="profile.communityRanking.position <= 3"
                class="medal-chip"
                :class="`medal-${medalTier(profile.communityRanking.position)}`"
                :aria-label="`Posición ${profile.communityRanking.position}`"
                data-testid="profile-position-medal"
              >
                <FontAwesomeIcon
                  :icon="profile.communityRanking.position === 1 ? faCrown : faMedal"
                  class="medal-icon"
                  aria-hidden="true"
                />
                {{ profile.communityRanking.position }}º
              </span>
              <span v-else>{{ profile.communityRanking.position }}º</span>
            </dd>
          </div>
        </dl>

        <div class="mx-auto mt-6 min-w-0 w-full max-w-xl">
          <PublicProfileAlbumMosaic
            title="Discos favoritos"
            :albums="profile.favoriteAlbums"
            @updated="emit('refresh-profile')"
          />
        </div>

        <div
          class="mt-8 grid min-w-0 gap-8 border-t border-gray-200 pt-6 dark:border-white/10 lg:grid-cols-2 lg:gap-10"
        >
          <PublicProfileGenres :genres="profile.favoriteGenres" />
          <PublicProfileRecentRatings
            :ratings="profile.recentRatings"
            @updated="emit('refresh-profile')"
          />
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.medal-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.8rem;
  border: 2px solid #fff;
  border-radius: 9999px;
  color: #fff;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-shadow: 0 1px 2px rgb(0 0 0 / 25%);
  box-shadow: 0 4px 12px rgb(var(--tier) / 50%);
  white-space: nowrap;
}

.medal-icon {
  font-size: 0.7rem;
}

.medal-gold {
  --tier: 234 170 0;
  background: linear-gradient(135deg, #ffd54a, #e08a00);
}

.medal-silver {
  --tier: 140 150 165;
  background: linear-gradient(135deg, #d4d8de, #7d8692);
}

.medal-bronze {
  --tier: 196 112 48;
  background: linear-gradient(135deg, #e0a06a, #9a4f1c);
}

.dark .medal-chip {
  border-color: #1b1d3a;
}
</style>
