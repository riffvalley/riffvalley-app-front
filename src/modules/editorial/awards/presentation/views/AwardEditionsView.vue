<script setup lang="ts">
import { computed, ref } from "vue";
import { isAxiosError } from "axios";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import SwalService from "@services/swal/SwalService";
import { useAwardEditionsQuery, useAwardGenreQuery } from "../../application/awardsQueries";
import { useAwardsOperations } from "../../application/awardsOperations";
import type { AwardEditionSummary } from "../../types/award";
import AwardEditionDialog from "../components/AwardEditionDialog.vue";

const route = useRoute();
const genreId = computed(() => String(route.params.genreId ?? ""));
const genreQuery = useAwardGenreQuery(() => genreId.value);
const editionsQuery = useAwardEditionsQuery(() => genreId.value);
const operations = useAwardsOperations();
const dialogOpen = ref(false);
const editing = ref<AwardEditionSummary | null>(null);
const saveError = ref("");
const editions = computed(() =>
  [...(editionsQuery.data.value ?? [])].sort((a, b) => b.year - a.year)
);
const saving = computed(
  () => operations.createEdition.isPending.value || operations.updateEdition.isPending.value
);
function apiError(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (status === 401) return "La sesión ha caducado. Inicia sesión de nuevo.";
    if (status === 403) return "Tu cuenta no tiene permiso para gestionar Premios.";
    if (status === 404) return "No se encontró el género premio o la edición.";
    if (status === 409) return "Ya existe una edición con ese año para este género premio.";
    if (typeof message === "string" && message.length < 300) return message;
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
function openEdit(edition: AwardEditionSummary) {
  editing.value = edition;
  saveError.value = "";
  dialogOpen.value = true;
}
function closeDialog() {
  if (saving.value) return;
  dialogOpen.value = false;
  editing.value = null;
}
async function save(year: number) {
  saveError.value = "";
  try {
    if (editing.value)
      await operations.updateEdition.mutateAsync({
        genreId: genreId.value,
        editionId: editing.value.id,
        input: { year },
      });
    else await operations.createEdition.mutateAsync({ genreId: genreId.value, input: { year } });
    toast.success(editing.value ? "Edición actualizada." : "Edición creada como borrador.");
    closeDialog();
  } catch (error) {
    saveError.value = apiError(error);
  }
}
async function remove(edition: AwardEditionSummary) {
  const result = await SwalService.confirm(
    `¿Eliminar la edición ${edition.year}?`,
    "Se eliminará su selección editorial. Los discos seguirán en el catálogo musical.",
    "Sí, eliminar",
    "Cancelar"
  );
  if (!result.isConfirmed) return;
  try {
    await operations.removeEdition.mutateAsync({ genreId: genreId.value, editionId: edition.id });
    toast.success("Edición eliminada.");
  } catch (error) {
    await SwalService.error(apiError(error));
  }
}
</script>

<template>
  <main class="min-h-screen bg-gray-50/50 p-4 text-left dark:bg-rv-darkBg sm:p-6">
    <div class="mx-auto max-w-6xl space-y-5">
      <RouterLink
        to="/awards"
        class="inline-flex min-h-9 items-center gap-2 rounded-lg text-sm font-semibold text-rv-purple hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:focus-visible:ring-rv-pink"
        ><i class="fa-solid fa-arrow-left" aria-hidden="true" />Premios</RouterLink
      >
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            class="text-2xl font-extrabold tracking-tight text-rv-navy dark:text-white sm:text-3xl"
          >
            {{ genreQuery.data.value?.title ?? "Ediciones" }}
          </h1>
          <p
            v-if="genreQuery.data.value?.description"
            class="mt-2 max-w-3xl whitespace-pre-line text-sm text-gray-600 dark:text-gray-300"
          >
            {{ genreQuery.data.value.description }}
          </p>
        </div>
        <button
          type="button"
          class="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 dark:bg-rv-pink dark:focus-visible:ring-offset-rv-darkBg"
          :disabled="genreQuery.isError.value"
          @click="openCreate"
        >
          <i class="fa-solid fa-plus" aria-hidden="true" />Crear edición
        </button>
      </header>
      <p
        v-if="genreQuery.isPending.value || editionsQuery.isPending.value"
        role="status"
        class="text-sm text-gray-600 dark:text-gray-300"
      >
        Cargando ediciones…
      </p>
      <div
        v-else-if="genreQuery.isError.value || editionsQuery.isError.value"
        role="alert"
        class="text-sm text-red-700 dark:text-red-300"
      >
        <span>{{ apiError(genreQuery.error.value ?? editionsQuery.error.value) }}</span
        ><button
          type="button"
          class="ml-2 underline"
          @click="
            genreQuery.refetch();
            editionsQuery.refetch();
          "
        >
          Reintentar
        </button>
      </div>
      <p
        v-else-if="editions.length === 0"
        role="status"
        class="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-700 dark:border-white/15 dark:bg-rv-darkCard dark:text-gray-200"
      >
        Todavía no hay ediciones para este género premio.
      </p>
      <div
        v-else
        class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/10 dark:bg-rv-darkCard"
      >
        <ul class="divide-y divide-gray-100 dark:divide-white/10">
          <li
            v-for="edition in editions"
            :key="edition.id"
            class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5"
          >
            <RouterLink
              :to="`/awards/${genreId}/editions/${edition.id}`"
              class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:focus-visible:ring-rv-pink"
            >
              <span
                class="min-w-20 text-xl font-extrabold tabular-nums text-rv-navy dark:text-white"
                >{{ edition.year }}</span
              >
              <span
                class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
                :class="
                  edition.isPublished
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'
                    : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-200'
                "
                >{{ edition.isPublished ? "Publicado" : "Borrador" }}</span
              >
              <span class="text-sm text-gray-700 dark:text-gray-200"
                >{{ edition.discCount }} / 10 discos seleccionados</span
              >
            </RouterLink>
            <div class="flex items-center gap-1">
              <RouterLink
                :to="`/awards/${genreId}/editions/${edition.id}`"
                class="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
                >Abrir edición</RouterLink
              >
              <button
                type="button"
                :aria-label="`Editar año ${edition.year}`"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
                @click="openEdit(edition)"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
              </button>
              <button
                type="button"
                :aria-label="`Eliminar edición ${edition.year}`"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 dark:text-red-300 dark:hover:bg-red-900/20"
                @click="remove(edition)"
              >
                <i class="fa-solid fa-trash-can" aria-hidden="true" />
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>
    <AwardEditionDialog
      v-if="dialogOpen"
      :edition="editing"
      :saving="saving"
      :error="saveError"
      @close="closeDialog"
      @save="save"
    />
  </main>
</template>
