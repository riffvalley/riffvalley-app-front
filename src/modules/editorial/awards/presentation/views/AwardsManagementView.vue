<script setup lang="ts">
import { computed, ref } from "vue";
import { isAxiosError } from "axios";
import { toast } from "vue-sonner";
import SwalService from "@services/swal/SwalService";
import { useAwardGenresQuery } from "../../application/awardsQueries";
import { useAwardsOperations } from "../../application/awardsOperations";
import type { AwardGenre } from "../../types/award";
import AwardGenreDialog from "../components/AwardGenreDialog.vue";

const query = useAwardGenresQuery();
const operations = useAwardsOperations();
const dialogOpen = ref(false);
const editing = ref<AwardGenre | null>(null);
const saveError = ref("");
const genres = computed(() => query.data.value ?? []);
const saving = computed(
  () => operations.createGenre.isPending.value || operations.updateGenre.isPending.value
);

function apiError(error: unknown, duplicateYear = false): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (status === 401) return "La sesión ha caducado. Inicia sesión de nuevo.";
    if (status === 403) return "Tu cuenta no tiene permiso para gestionar Premios.";
    if (status === 404) return "El género premio o la edición ya no existe. Actualiza la vista.";
    if (status === 409 && duplicateYear)
      return "Ya existe una edición de ese año para este género premio.";
    if (typeof message === "string" && message.length < 300) return message;
    if (Array.isArray(message))
      return message.filter((item): item is string => typeof item === "string").join(" ");
    return error.response
      ? "No se pudo completar la operación. Revisa los datos e inténtalo de nuevo."
      : "No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.";
  }
  return error instanceof Error
    ? error.message
    : "No se pudo completar la operación. Inténtalo de nuevo.";
}
function openCreate() {
  editing.value = null;
  saveError.value = "";
  dialogOpen.value = true;
}
function openEdit(genre: AwardGenre) {
  editing.value = genre;
  saveError.value = "";
  dialogOpen.value = true;
}
function closeDialog() {
  if (saving.value) return;
  dialogOpen.value = false;
  editing.value = null;
}
async function save(input: { title: string; description: string }) {
  saveError.value = "";
  try {
    if (editing.value) await operations.updateGenre.mutateAsync({ id: editing.value.id, input });
    else await operations.createGenre.mutateAsync(input);
    toast.success(editing.value ? "Género premio actualizado." : "Género premio creado.");
    closeDialog();
  } catch (error) {
    saveError.value = apiError(error);
  }
}
async function remove(genre: AwardGenre) {
  const result = await SwalService.confirm(
    `¿Eliminar «${genre.title}»?`,
    "También se eliminarán todas sus ediciones y selecciones editoriales. No se eliminará ningún disco del catálogo.",
    "Sí, eliminar",
    "Cancelar"
  );
  if (!result.isConfirmed) return;
  try {
    await operations.removeGenre.mutateAsync(genre.id);
    toast.success("Género premio eliminado.");
  } catch (error) {
    await SwalService.error(apiError(error));
  }
}
function retry() {
  void query.refetch();
}
</script>

<template>
  <main class="min-h-screen bg-gray-50/50 p-4 text-left dark:bg-rv-darkBg sm:p-6">
    <div class="mx-auto max-w-6xl space-y-5">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            class="text-2xl font-extrabold tracking-tight text-rv-navy dark:text-white sm:text-3xl"
          >
            Premios
          </h1>
        </div>
        <button
          type="button"
          class="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkBg"
          @click="openCreate"
        >
          <i class="fa-solid fa-plus" aria-hidden="true" />Crear género premio
        </button>
      </header>

      <p
        v-if="query.isPending.value"
        role="status"
        class="text-sm text-gray-600 dark:text-gray-300"
      >
        Cargando premios…
      </p>
      <div
        v-else-if="query.isError.value && !query.data.value"
        role="alert"
        class="text-sm text-red-700 dark:text-red-300"
      >
        <span>{{ apiError(query.error.value) }}</span
        ><button type="button" class="ml-2 underline underline-offset-2" @click="retry">
          Reintentar
        </button>
      </div>
      <p
        v-if="query.isFetching.value && query.data.value"
        role="status"
        class="text-sm text-gray-600 dark:text-gray-300"
      >
        Actualizando premios…
      </p>

      <section
        v-if="query.isSuccess.value && genres.length === 0"
        class="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-12 text-center dark:border-white/15 dark:bg-rv-darkCard"
      >
        <i
          class="fa-solid fa-trophy text-3xl text-rv-purple dark:text-rv-pink"
          aria-hidden="true"
        />
        <h2 class="mt-4 text-lg font-bold text-rv-navy dark:text-white">
          Aún no hay géneros premio
        </h2>
        <p class="mx-auto mt-2 max-w-lg text-sm text-gray-600 dark:text-gray-300">
          Crea el primer género para empezar a organizar sus ediciones anuales.
        </p>
        <button
          type="button"
          class="mt-5 min-h-11 rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 dark:bg-rv-pink dark:focus-visible:ring-offset-rv-darkBg"
          @click="openCreate"
        >
          Crear primer género premio
        </button>
      </section>

      <div
        v-else-if="genres.length"
        class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-rv-darkCard"
      >
        <ul class="divide-y divide-gray-100 dark:divide-white/10">
          <li
            v-for="genre in genres"
            :key="genre.id"
            class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-5"
          >
            <RouterLink
              :to="`/awards/${genre.id}`"
              class="min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:focus-visible:ring-rv-pink"
            >
              <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span class="text-base font-bold text-rv-navy dark:text-white">{{
                  genre.title
                }}</span>
                <span class="text-xs font-medium text-gray-600 dark:text-gray-300"
                  >{{ genre.editions.length }}
                  {{ genre.editions.length === 1 ? "edición" : "ediciones" }}</span
                >
              </span>
              <span
                class="mt-1 block whitespace-pre-line text-sm text-gray-600 dark:text-gray-300"
                >{{ genre.description || "Sin descripción" }}</span
              >
            </RouterLink>
            <div class="flex items-center gap-2">
              <RouterLink
                :to="`/awards/${genre.id}`"
                class="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
                ><i class="fa-solid fa-calendar-days" aria-hidden="true" />Ediciones</RouterLink
              >
              <button
                type="button"
                :aria-label="`Editar ${genre.title}`"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
                @click="openEdit(genre)"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
              </button>
              <button
                type="button"
                :aria-label="`Eliminar ${genre.title}`"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 dark:text-red-300 dark:hover:bg-red-900/20"
                @click="remove(genre)"
              >
                <i class="fa-solid fa-trash-can" aria-hidden="true" />
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>
    <AwardGenreDialog
      v-if="dialogOpen"
      :genre="editing"
      :saving="saving"
      :error="saveError"
      @close="closeDialog"
      @save="save"
    />
  </main>
</template>
