<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute } from "vue-router";
import { isAxiosError } from "axios";
import { toast } from "vue-sonner";
import { useDiscListSuggestions } from "@/modules/catalog/discs";
import discPlaceholder from "@/assets/disco.png";
import SwalService from "@/services/swal/SwalService";
import { useAwardEditionQuery, useAwardGenreQuery } from "../../application/awardsQueries";
import { useAwardsOperations } from "../../application/awardsOperations";
import type { AwardEditionDisc } from "../../types/award";

const route = useRoute();
const genreId = computed(() => String(route.params.genreId ?? ""));
const editionId = computed(() => String(route.params.editionId ?? ""));
const genre = useAwardGenreQuery(() => genreId.value);
const edition = useAwardEditionQuery(
  () => genreId.value,
  () => editionId.value
);
const operations = useAwardsOperations();
const selectedDiscs = ref<AwardEditionDisc[]>([]);
const searchQuery = ref("");
const searchOpen = ref(false);
const replacementIndex = ref<number | null>(null);
const operationError = ref("");
const loadedEditionId = ref("");
const suggestions = useDiscListSuggestions(() => searchQuery.value, searchOpen);
const persistedDiscs = computed(() => edition.data.value?.discs ?? []);
const isDirty = computed(
  () =>
    selectedDiscs.value.map((disc) => disc.id).join("|") !==
    persistedDiscs.value.map((disc) => disc.id).join("|")
);
const isPublished = computed(() => edition.data.value?.isPublished ?? false);
const isBusy = computed(
  () => operations.replaceEditionDiscs.isPending.value || operations.updateEdition.isPending.value
);
const canSave = computed(
  () => isDirty.value && !isBusy.value && (!isPublished.value || selectedDiscs.value.length === 10)
);

watch(
  [persistedDiscs, editionId, () => edition.data.value],
  ([discs, id, loaded]) => {
    if (!loaded) return;
    if (loadedEditionId.value !== id || !isDirty.value) {
      selectedDiscs.value = [...discs];
      loadedEditionId.value = id;
    }
  },
  { immediate: true }
);

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) return "La sesión ha caducado. Inicia sesión de nuevo.";
    if (error.response?.status === 403) return "Tu cuenta no tiene permiso para gestionar Premios.";
    if (error.response?.status === 404) return "No se encontró el género premio o la edición.";
    if (error.response?.status === 409)
      return "La edición entra en conflicto con otro cambio. Recarga e inténtalo de nuevo.";
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    return typeof message === "string" ? message : "No se pudo completar la operación.";
  }
  return error instanceof Error ? error.message : "No se pudo completar la operación.";
}

function onDiscSelected(disc: {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  image: string | null;
}) {
  operationError.value = "";
  if (selectedDiscs.value.some((selected) => selected.id === disc.id)) {
    operationError.value = "Ese disco ya está seleccionado.";
    return;
  }
  const mapped: AwardEditionDisc = {
    id: disc.id,
    name: disc.title,
    image: disc.image,
    link: null,
    position: 0,
    artist: { id: disc.artistId, name: disc.artistName, country: null },
  };
  if (replacementIndex.value !== null) {
    selectedDiscs.value.splice(replacementIndex.value, 1, mapped);
    replacementIndex.value = null;
  } else {
    if (selectedDiscs.value.length >= 10) {
      operationError.value = "Una edición admite como máximo diez discos.";
      return;
    }
    selectedDiscs.value.push(mapped);
  }
  searchQuery.value = "";
  searchOpen.value = false;
}

function move(index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= selectedDiscs.value.length) return;
  const next = [...selectedDiscs.value];
  [next[index], next[target]] = [next[target], next[index]];
  selectedDiscs.value = next;
}

function discardChanges() {
  selectedDiscs.value = [...persistedDiscs.value];
  operationError.value = "";
  replacementIndex.value = null;
  searchQuery.value = "";
}

async function confirmLeave(): Promise<boolean> {
  if (!isDirty.value) return true;
  const result = await SwalService.confirm(
    "¿Descartar los cambios pendientes?",
    "La selección que no hayas guardado se perderá.",
    "Salir sin guardar",
    "Seguir editando"
  );
  return result.isConfirmed;
}

onBeforeRouteLeave(() => confirmLeave());
onBeforeRouteUpdate(async (to, from) => {
  if (to.params.editionId !== from.params.editionId || to.params.genreId !== from.params.genreId) {
    return confirmLeave();
  }
  return true;
});

function beforeUnload(event: BeforeUnloadEvent) {
  if (!isDirty.value) return;
  event.preventDefault();
  event.returnValue = "";
}
if (typeof window !== "undefined") window.addEventListener("beforeunload", beforeUnload);
onUnmounted(() => {
  if (typeof window !== "undefined") window.removeEventListener("beforeunload", beforeUnload);
});

async function save() {
  if (!canSave.value) return;
  operationError.value = "";
  try {
    await operations.replaceEditionDiscs.mutateAsync({
      genreId: genreId.value,
      editionId: editionId.value,
      discIds: selectedDiscs.value.map((disc) => disc.id),
    });
    toast.success("Selección editorial guardada.");
  } catch (error) {
    operationError.value = errorText(error);
  }
}

async function setPublished(published: boolean) {
  if (isBusy.value || isDirty.value || !edition.data.value) return;
  if (published && (isPublished.value || persistedDiscs.value.length !== 10)) return;
  const result = await SwalService.confirm(
    published ? "¿Publicar esta edición?" : "¿Retirar la publicación?",
    published
      ? "La edición estará disponible mediante la API pública y podrá mostrarse en WordPress."
      : "La edición dejará de estar disponible mediante la API pública. Se conservarán los diez discos y su orden.",
    published ? "Sí, publicar" : "Retirar publicación",
    "Cancelar"
  );
  if (!result.isConfirmed) return;
  operationError.value = "";
  try {
    await operations.updateEdition.mutateAsync({
      genreId: genreId.value,
      editionId: editionId.value,
      input: { isPublished: published },
    });
    toast.success(published ? "Edición publicada." : "Publicación retirada.");
  } catch (error) {
    operationError.value = errorText(error);
  }
}

function retryLoad() {
  void genre.refetch();
  void edition.refetch();
}
</script>

<template>
  <main class="min-h-screen bg-gray-50/50 p-4 text-left dark:bg-rv-darkBg sm:p-6">
    <div class="mx-auto max-w-6xl space-y-5">
      <RouterLink
        :to="`/awards/${genreId}`"
        class="inline-flex min-h-9 items-center gap-2 rounded-lg text-sm font-semibold text-rv-purple hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:focus-visible:ring-rv-pink"
        ><i class="fa-solid fa-arrow-left" aria-hidden="true" />Volver a las ediciones</RouterLink
      >
      <p
        v-if="genre.isPending.value || edition.isPending.value"
        role="status"
        class="text-sm text-gray-600 dark:text-gray-300"
      >
        Cargando edición…
      </p>
      <div
        v-else-if="genre.isError.value || edition.isError.value"
        role="alert"
        class="text-sm text-red-700 dark:text-red-300"
      >
        {{ errorText(genre.error.value ?? edition.error.value) }}
        <button type="button" class="ml-2 underline" @click="retryLoad">Reintentar</button>
      </div>
      <template v-else-if="edition.data.value">
        <header
          class="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-rv-darkCard"
        >
          <h1
            class="text-2xl font-extrabold tracking-tight text-rv-navy dark:text-white sm:text-3xl"
          >
            {{ genre.data.value?.title }} · {{ edition.data.value.year }}
          </h1>
          <div class="mt-3 flex flex-wrap items-center gap-3">
            <span
              class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="
                isPublished
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'
                  : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200'
              "
              >{{ isPublished ? "Publicado" : "Borrador" }}</span
            >
            <span class="text-sm font-semibold text-gray-700 dark:text-gray-200"
              >{{ selectedDiscs.length }} / 10 discos seleccionados</span
            >
          </div>
        </header>

        <section
          class="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-rv-darkCard"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="text-lg font-bold text-rv-navy dark:text-white">Discos seleccionados</h2>
              <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Busca en el catálogo y añade los discos en el orden editorial deseado.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="isPublished"
                type="button"
                :disabled="isBusy || isDirty"
                class="rounded-lg border border-amber-500 px-3 py-2 text-sm font-semibold text-amber-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-amber-200"
                @click="setPublished(false)"
              >
                Retirar publicación
              </button>
              <button
                v-else
                type="button"
                :disabled="isBusy || isDirty || persistedDiscs.length !== 10"
                class="rounded-lg border border-green-600 px-3 py-2 text-sm font-semibold text-green-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-green-200"
                @click="setPublished(true)"
              >
                Publicar
              </button>
              <button
                v-if="isDirty"
                type="button"
                :disabled="isBusy"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50 dark:border-white/20 dark:text-gray-200"
                @click="discardChanges"
              >
                Descartar
              </button>
              <button
                type="button"
                :disabled="!canSave"
                class="rounded-lg bg-rv-navy px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-200 dark:text-rv-navy"
                @click="save"
              >
                {{
                  isBusy && operations.replaceEditionDiscs.isPending.value
                    ? "Guardando…"
                    : "Guardar"
                }}
              </button>
            </div>
          </div>
          <p
            v-if="isPublished && selectedDiscs.length !== 10"
            class="mt-3 text-sm text-amber-800 dark:text-amber-200"
          >
            Una edición publicada debe conservar diez discos. Retira la publicación para reducir la
            selección.
          </p>
          <div class="relative mt-4">
            <span
              id="award-disc-search-label"
              class="mb-1 block text-sm font-semibold text-rv-navy dark:text-white"
              >Buscar discos o artistas</span
            >
            <input
              id="award-disc-search"
              aria-labelledby="award-disc-search-label"
              v-model="searchQuery"
              type="search"
              autocomplete="off"
              placeholder="Escribe al menos dos caracteres…"
              class="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-rv-navy placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-navy dark:border-white/20 dark:bg-rv-darkSurface dark:text-white dark:placeholder:text-gray-300 dark:focus-visible:ring-gray-200"
              :disabled="
                (isPublished && replacementIndex === null) ||
                (selectedDiscs.length >= 10 && replacementIndex === null)
              "
              @focus="searchOpen = true"
              @input="searchOpen = true"
            />
            <p
              v-if="replacementIndex !== null"
              class="mt-1 text-sm text-gray-600 dark:text-gray-300"
            >
              Elige un disco para sustituir la posición {{ replacementIndex + 1 }}.
              <button
                type="button"
                class="ml-1 font-semibold underline"
                @click="replacementIndex = null"
              >
                Cancelar sustitución
              </button>
            </p>
            <div
              v-if="searchOpen && searchQuery.trim().length >= 2"
              class="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-white/15 dark:bg-rv-darkCard"
            >
              <p
                v-if="suggestions.isDebouncing.value || suggestions.isFetching.value"
                role="status"
                class="p-3 text-sm text-gray-600 dark:text-gray-300"
              >
                Buscando discos…
              </p>
              <div
                v-else-if="suggestions.error.value"
                role="alert"
                class="p-3 text-sm text-red-700 dark:text-red-300"
              >
                No se pudieron cargar los resultados.
                <button type="button" class="underline" @click="suggestions.retry">
                  Reintentar
                </button>
              </div>
              <p
                v-else-if="
                  suggestions.suggestions.value && !suggestions.suggestions.value.discs.length
                "
                role="status"
                class="p-3 text-sm text-gray-600 dark:text-gray-300"
              >
                No se han encontrado discos.
              </p>
              <ul
                v-else-if="suggestions.suggestions.value"
                role="listbox"
                aria-label="Discos del catálogo"
              >
                <li v-for="disc in suggestions.suggestions.value.discs" :key="disc.id">
                  <button
                    type="button"
                    role="option"
                    :aria-disabled="selectedDiscs.some((selected) => selected.id === disc.id)"
                    :aria-selected="selectedDiscs.some((selected) => selected.id === disc.id)"
                    :disabled="selectedDiscs.some((selected) => selected.id === disc.id)"
                    class="flex w-full items-center gap-3 rounded-lg p-2 text-left text-rv-navy hover:bg-rv-navy hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-navy disabled:cursor-not-allowed disabled:opacity-50 dark:text-white dark:hover:bg-gray-200 dark:hover:text-rv-navy dark:focus-visible:ring-gray-200"
                    @click="onDiscSelected(disc)"
                  >
                    <img
                      :src="disc.image || discPlaceholder"
                      :alt="disc.image ? `Portada de ${disc.title}` : ''"
                      class="h-12 w-12 rounded object-cover"
                    />
                    <span class="min-w-0"
                      ><span class="block truncate text-sm font-semibold">{{ disc.title }}</span
                      ><span class="block truncate text-xs opacity-75">{{
                        disc.artistName
                      }}</span></span
                    >
                    <span
                      v-if="selectedDiscs.some((selected) => selected.id === disc.id)"
                      class="ml-auto text-xs"
                      >Seleccionado</span
                    >
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <p v-if="operationError" role="alert" class="mt-3 text-sm text-red-700 dark:text-red-300">
            {{ operationError }}
          </p>
          <ul
            v-if="selectedDiscs.length"
            class="mt-5 divide-y divide-gray-100 dark:divide-white/10"
            aria-label="Orden editorial de discos"
          >
            <li
              v-for="(disc, index) in selectedDiscs"
              :key="disc.id"
              class="flex items-center gap-3 py-3 sm:gap-4"
            >
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tabular-nums"
                :class="
                  index < 3
                    ? [
                        'bg-amber-100 text-amber-900 dark:bg-amber-300 dark:text-gray-950',
                        'bg-gray-200 text-rv-navy dark:bg-gray-300 dark:text-gray-950',
                        'bg-orange-200 text-orange-900 dark:bg-orange-300 dark:text-gray-950',
                      ][index]
                    : 'bg-gray-100 text-rv-navy dark:bg-gray-700 dark:text-white'
                "
                >{{ index + 1 }}</span
              >
              <img
                :src="disc.image || discPlaceholder"
                :alt="disc.image ? `Portada de ${disc.name}` : ''"
                class="h-12 w-12 shrink-0 rounded object-cover"
              />
              <span class="min-w-0 flex-1"
                ><span class="block truncate text-sm font-semibold text-gray-900 dark:text-white">{{
                  disc.name
                }}</span
                ><span class="block truncate text-xs text-gray-600 dark:text-gray-300">{{
                  disc.artist?.name ?? "Artista sin datos"
                }}</span></span
              >
              <div class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  :aria-label="`Subir ${disc.name}`"
                  :disabled="isBusy || index === 0"
                  class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 text-gray-700 disabled:opacity-40 dark:border-white/20 dark:text-gray-200"
                  @click="move(index, -1)"
                >
                  <i class="fa-solid fa-arrow-up" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  :aria-label="`Bajar ${disc.name}`"
                  :disabled="isBusy || index === selectedDiscs.length - 1"
                  class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 text-gray-700 disabled:opacity-40 dark:border-white/20 dark:text-gray-200"
                  @click="move(index, 1)"
                >
                  <i class="fa-solid fa-arrow-down" aria-hidden="true" />
                </button>
                <button
                  v-if="isPublished"
                  type="button"
                  :aria-label="`Sustituir ${disc.name}`"
                  :disabled="isBusy"
                  class="rounded-lg border border-gray-300 px-2.5 py-2 text-xs font-semibold text-gray-700 disabled:opacity-40 dark:border-white/20 dark:text-gray-200"
                  @click="
                    replacementIndex = index;
                    searchOpen = true;
                  "
                >
                  Sustituir
                </button>
                <button
                  v-else
                  type="button"
                  :disabled="isBusy"
                  :aria-label="`Eliminar ${disc.name}`"
                  class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-700 disabled:opacity-40 dark:border-red-900 dark:text-red-300"
                  @click="selectedDiscs.splice(index, 1)"
                >
                  <i class="fa-solid fa-trash" aria-hidden="true" />
                </button>
              </div>
            </li>
          </ul>
          <p
            v-else
            class="mt-5 rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-600 dark:bg-white/5 dark:text-gray-300"
          >
            Todavía no hay discos seleccionados. Busca en el catálogo para añadir el primero.
          </p>
        </section>
      </template>
    </div>
  </main>
</template>
