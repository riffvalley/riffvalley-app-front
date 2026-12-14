<script setup lang="ts">
import { computed, ref } from "vue";
import { isAxiosError } from "axios";
import { toast } from "vue-sonner";
import { useTopOperations } from "../../application/topOperations";
import { useTopsQuery } from "../../application/topsQueries";
import { useTopYearFilter } from "../../application/useTopYearFilter";
import type { AdministrativeTop, CreateTopInput, UpdateTopInput } from "../../types/top";
import TopsEditorDialog from "../components/TopsEditorDialog.vue";
import TopsYearSelector from "../components/TopsYearSelector.vue";
import TopDeleteConfirmDialog from "../components/TopDeleteConfirmDialog.vue";
import TopsTable from "../components/TopsTable.vue";

const { selectedYear, availableYears } = useTopYearFilter();
const filters = computed(() => ({ year: selectedYear.value }));
const topsQuery = useTopsQuery(filters);
const editingId = ref("");
const createOpen = ref(false);
const deleteTarget = ref<AdministrativeTop | null>(null);
const saveError = ref("");
const deleteError = ref("");
const coverError = ref("");
const confirmationError = ref("");
const operations = useTopOperations(editingId);
const tops = computed(() => topsQuery.data.value ?? []);
const initialLoading = computed(
  () =>
    topsQuery.isPending.value && topsQuery.isFetching.value && topsQuery.failureCount.value === 0
);
const retrying = computed(() => topsQuery.isFetching.value && topsQuery.failureCount.value > 0);
const hasError = computed(() => topsQuery.isError.value && topsQuery.data.value === undefined);
const isEmpty = computed(() => topsQuery.isSuccess.value && tops.value.length === 0);
const hasResults = computed(() => tops.value.length > 0);
const isUpdating = computed(() => topsQuery.isFetching.value && topsQuery.data.value !== undefined);
const detail = operations.detail;
const showEditor = computed(() => createOpen.value || Boolean(editingId.value));
const deleting = operations.remove.isPending;
const coverBusy = computed(
  () => operations.uploadCover.isPending.value || operations.removeCover.isPending.value
);
const coverMutationError = computed(
  () =>
    coverError.value ||
    (operations.uploadCover.error.value
      ? apiError(operations.uploadCover.error.value)
      : operations.removeCover.error.value
        ? apiError(operations.removeCover.error.value)
        : "")
);

function apiError(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const message = (error.response?.data as { message?: unknown } | undefined)?.message;
    if (status === 401) return "La sesión ha caducado. Inicia sesión de nuevo.";
    if (status === 403) return "Tu cuenta no tiene permiso para gestionar Tops.";
    if (status === 404) return "No se encontró el top o el disco asociado.";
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

function closeEditor() {
  if (operations.create.isPending.value || operations.update.isPending.value || coverBusy.value)
    return;
  createOpen.value = false;
  editingId.value = "";
  saveError.value = "";
  coverError.value = "";
  operations.uploadCover.reset();
  operations.removeCover.reset();
}

function openCreate() {
  saveError.value = "";
  createOpen.value = true;
}
function openEdit(top: AdministrativeTop) {
  saveError.value = "";
  editingId.value = top.id;
}
function openDelete(top: AdministrativeTop) {
  deleteTarget.value = top;
  deleteError.value = "";
}
function retry() {
  void topsQuery.refetch();
}

async function save(input: CreateTopInput | UpdateTopInput) {
  if (operations.create.isPending.value || operations.update.isPending.value) return;
  saveError.value = "";
  try {
    if (createOpen.value) {
      await operations.create.mutateAsync({
        input: input as CreateTopInput,
        requested: { ...operations.session.value },
      });
      toast.success("Top creado correctamente.");
    } else {
      if (!editingId.value || Object.keys(input).length === 0) {
        closeEditor();
        return;
      }
      await operations.update.mutateAsync({
        topId: editingId.value,
        input: input as UpdateTopInput,
        requested: { ...operations.session.value },
      });
      toast.success("Cambios guardados correctamente.");
    }
    closeEditor();
  } catch (error) {
    saveError.value = apiError(error);
  }
}

async function toggleConfirmation(top: AdministrativeTop) {
  if (operations.update.isPending.value) return;
  confirmationError.value = "";
  try {
    await operations.update.mutateAsync({
      topId: top.id,
      input: { isPublished: !top.isPublished },
      requested: { ...operations.session.value },
    });
    toast.success(
      top.isPublished ? "Confirmación interna retirada." : "Top confirmado internamente."
    );
  } catch (error) {
    confirmationError.value = apiError(error);
  }
}

async function uploadCover(file: File) {
  if (!editingId.value || coverBusy.value) return;
  operations.uploadCover.reset();
  operations.removeCover.reset();
  coverError.value = "";
  try {
    await operations.uploadCover.mutateAsync({
      topId: editingId.value,
      file,
      requested: { ...operations.session.value },
    });
    toast.success("Portada del reel actualizada.");
  } catch (error) {
    coverError.value = apiError(error);
  }
}

async function removeCover() {
  if (!editingId.value || coverBusy.value) return;
  operations.removeCover.reset();
  operations.uploadCover.reset();
  coverError.value = "";
  try {
    await operations.removeCover.mutateAsync({
      topId: editingId.value,
      requested: { ...operations.session.value },
    });
    toast.success("Portada del reel eliminada.");
  } catch (error) {
    coverError.value = apiError(error);
  }
}

async function confirmDelete() {
  if (!deleteTarget.value || deleting.value) return;
  deleteError.value = "";
  try {
    await operations.remove.mutateAsync({
      topId: deleteTarget.value.id,
      requested: { ...operations.session.value },
    });
    toast.success("Top eliminado correctamente.");
    deleteTarget.value = null;
  } catch (error) {
    deleteError.value = apiError(error);
  }
}
</script>

<template>
  <main class="min-h-screen bg-gray-50/50 p-4 text-left dark:bg-rv-darkBg sm:p-6">
    <div class="mx-auto max-w-7xl space-y-5">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1
            class="text-2xl font-extrabold tracking-tight text-rv-navy dark:text-white sm:text-3xl"
          >
            Tops
          </h1>
        </div>
        <button
          type="button"
          class="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkBg"
          @click="openCreate"
        >
          <i class="fa-solid fa-plus" aria-hidden="true" />Crear top
        </button>
      </header>

      <TopsYearSelector v-model:year="selectedYear" :available-years="availableYears" />

      <p v-if="initialLoading" role="status" class="text-sm text-gray-600 dark:text-gray-300">
        Cargando Tops…
      </p>
      <p v-else-if="retrying" role="status" class="text-sm text-gray-600 dark:text-gray-300">
        Reintentando consulta…
      </p>
      <div v-else-if="hasError" role="alert" class="text-sm text-red-700 dark:text-red-300">
        <span>No se pudieron cargar los Tops.</span
        ><button
          type="button"
          class="ml-2 rounded underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
          @click="retry"
        >
          Reintentar
        </button>
      </div>
      <div v-if="isUpdating" role="status" class="text-sm text-gray-600 dark:text-gray-300">
        Actualizando resultados…
      </div>

      <TopsTable
        v-if="hasResults"
        :tops="tops"
        :busy="deleting || operations.update.isPending.value"
        @edit="openEdit"
        @remove="openDelete"
        @toggle-confirmation="toggleConfirmation"
      />
      <p v-if="confirmationError" role="alert" class="text-sm text-red-700 dark:text-red-300">
        No se pudo actualizar la confirmación interna. {{ confirmationError }}
      </p>
      <p
        v-else-if="isEmpty"
        role="status"
        class="rounded-lg border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-700 dark:border-white/15 dark:bg-rv-darkCard dark:text-gray-200"
      >
        Todavía no hay Tops para {{ selectedYear }}.
      </p>
    </div>

    <Teleport to="body">
      <div
        v-if="
          showEditor && editingId && detail.data.value?.id !== editingId && detail.isPending.value
        "
        class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4"
      >
        <p
          role="status"
          class="rounded-xl bg-white px-5 py-4 text-sm font-semibold text-gray-800 dark:bg-rv-darkCard dark:text-white"
        >
          Cargando detalle del top…
        </p>
      </div>
      <div
        v-else-if="
          showEditor && editingId && detail.data.value?.id !== editingId && detail.isError.value
        "
        class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4"
      >
        <div
          role="alert"
          class="rounded-xl bg-white p-6 text-sm text-red-700 dark:bg-rv-darkCard dark:text-red-300"
        >
          <p>{{ apiError(detail.error.value) }}</p>
          <button type="button" class="mt-3 underline" @click="detail.refetch()">Reintentar</button
          ><button type="button" class="ml-4 underline" @click="closeEditor">Cerrar</button>
        </div>
      </div>
    </Teleport>
    <TopsEditorDialog
      v-if="createOpen || (editingId && detail.data.value?.id === editingId)"
      :key="editingId || 'create'"
      :mode="createOpen ? 'create' : 'edit'"
      :year="selectedYear"
      :top="createOpen ? null : detail.data.value"
      :saving="operations.create.isPending.value || operations.update.isPending.value"
      :cover-busy="coverBusy"
      :cover-error="coverMutationError"
      :save-error="saveError"
      @close="closeEditor"
      @save="save"
      @upload-cover="uploadCover"
      @remove-cover="removeCover"
    />
    <TopDeleteConfirmDialog
      :show="Boolean(deleteTarget)"
      :title="deleteTarget?.title ?? ''"
      :pending="deleting"
      :error="deleteError"
      @cancel="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </main>
</template>
