<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import SwalService from "@services/swal/SwalService";
import { roadmapErrorMessage } from "../../application/roadmapErrors";
import { useRoadmapOperations } from "../../application/roadmapOperations";
import { getAdjacentOrderIndex, getReorderedObjectiveIds } from "../../application/roadmapOrdering";
import { useRoadmapLabelsQuery, useRoadmapQuery } from "../../application/roadmapQueries";
import type {
  MoveRoadmapObjectiveInput,
  RoadmapLabel,
  RoadmapObjective,
  RoadmapVersion,
  RoadmapYear,
} from "../../types/roadmap";
import MoveObjectiveDialog from "../components/MoveObjectiveDialog.vue";
import RoadmapLabelDialog from "../components/RoadmapLabelDialog.vue";
import RoadmapLabelManager from "../components/RoadmapLabelManager.vue";
import RoadmapObjectiveDialog from "../components/RoadmapObjectiveDialog.vue";
import RoadmapObjectivesPanel from "../components/RoadmapObjectivesPanel.vue";
import RoadmapVersionDialog from "../components/RoadmapVersionDialog.vue";
import RoadmapVersionPanel from "../components/RoadmapVersionPanel.vue";
import RoadmapYearDialog from "../components/RoadmapYearDialog.vue";
import RoadmapYearPanel from "../components/RoadmapYearPanel.vue";

const roadmapQuery = useRoadmapQuery();
const labelsQuery = useRoadmapLabelsQuery();
const operations = useRoadmapOperations();

const years = computed(() => roadmapQuery.data.value ?? []);
const labels = computed(() => labelsQuery.data.value ?? []);
const selectedYearId = ref("");
const selectedVersionId = ref("");

watch(
  years,
  (nextYears) => {
    if (!nextYears.some((year) => year.id === selectedYearId.value)) {
      selectedYearId.value = nextYears[0]?.id ?? "";
    }
  },
  { immediate: true }
);

const selectedYear = computed(
  () => years.value.find((year) => year.id === selectedYearId.value) ?? years.value[0] ?? null
);

watch(
  selectedYear,
  (year) => {
    if (!year) {
      selectedVersionId.value = "";
      return;
    }
    if (!year.versions.some((version) => version.id === selectedVersionId.value)) {
      selectedVersionId.value = year.versions[0]?.id ?? "";
    }
  },
  { immediate: true }
);

const selectedVersion = computed(
  () =>
    selectedYear.value?.versions.find((version) => version.id === selectedVersionId.value) ??
    selectedYear.value?.versions[0] ??
    null
);

const initialLoading = computed(
  () =>
    (roadmapQuery.isPending.value && !roadmapQuery.data.value) ||
    (labelsQuery.isPending.value && !labelsQuery.data.value)
);
const loadError = computed(() => {
  if (roadmapQuery.isError.value && !roadmapQuery.data.value) {
    return roadmapErrorMessage(roadmapQuery.error.value, "load");
  }
  if (labelsQuery.isError.value && !labelsQuery.data.value) {
    return roadmapErrorMessage(labelsQuery.error.value, "load");
  }
  return "";
});
const updating = computed(
  () =>
    (roadmapQuery.isFetching.value && Boolean(roadmapQuery.data.value)) ||
    (labelsQuery.isFetching.value && Boolean(labelsQuery.data.value))
);
const hasYears = computed(() => years.value.length > 0);
const hasMoveTargets = computed(
  () =>
    Boolean(selectedVersion.value) &&
    years.value.some((year) =>
      year.versions.some((version) => version.id !== selectedVersion.value?.id)
    )
);

const isMutating = computed(
  () =>
    operations.createYear.isPending.value ||
    operations.updateYear.isPending.value ||
    operations.deleteYear.isPending.value ||
    operations.createVersion.isPending.value ||
    operations.updateVersion.isPending.value ||
    operations.deleteVersion.isPending.value ||
    operations.createObjective.isPending.value ||
    operations.updateObjective.isPending.value ||
    operations.deleteObjective.isPending.value ||
    operations.reorderObjectives.isPending.value ||
    operations.moveObjective.isPending.value ||
    operations.createLabel.isPending.value ||
    operations.updateLabel.isPending.value ||
    operations.deleteLabel.isPending.value
);
const savingYear = computed(
  () => operations.createYear.isPending.value || operations.updateYear.isPending.value
);
const savingVersion = computed(
  () => operations.createVersion.isPending.value || operations.updateVersion.isPending.value
);
const savingObjective = computed(
  () => operations.createObjective.isPending.value || operations.updateObjective.isPending.value
);
const savingMove = computed(() => operations.moveObjective.isPending.value);
const savingLabel = computed(
  () => operations.createLabel.isPending.value || operations.updateLabel.isPending.value
);

const yearDialogOpen = ref(false);
const editingYear = ref<RoadmapYear | null>(null);
const yearError = ref("");
const versionDialogOpen = ref(false);
const editingVersion = ref<RoadmapVersion | null>(null);
const versionError = ref("");
const objectiveDialogOpen = ref(false);
const editingObjective = ref<RoadmapObjective | null>(null);
const objectiveError = ref("");
const moveDialogOpen = ref(false);
const movingObjective = ref<RoadmapObjective | null>(null);
const moveError = ref("");
const labelManagerOpen = ref(false);
const labelDialogOpen = ref(false);
const editingLabel = ref<RoadmapLabel | null>(null);
const labelError = ref("");
const labelManagerError = ref("");
const actionError = ref("");

function clearActionError() {
  actionError.value = "";
}

function retryLoad() {
  void Promise.all([roadmapQuery.refetch(), labelsQuery.refetch()]);
}

function selectYear(yearId: string) {
  selectedYearId.value = yearId;
  clearActionError();
}

function selectVersion(versionId: string) {
  selectedVersionId.value = versionId;
  clearActionError();
}

function openCreateYear() {
  editingYear.value = null;
  yearError.value = "";
  yearDialogOpen.value = true;
}

function openEditYear(year: RoadmapYear) {
  editingYear.value = year;
  yearError.value = "";
  yearDialogOpen.value = true;
}

function closeYearDialog() {
  if (savingYear.value) return;
  yearDialogOpen.value = false;
  editingYear.value = null;
  yearError.value = "";
}

async function saveYear(input: { year: number }) {
  if (savingYear.value) return;
  yearError.value = "";
  try {
    if (editingYear.value) {
      await operations.updateYear.mutateAsync({
        id: editingYear.value.id,
        input: { year: input.year },
      });
      toast.success("Año actualizado.");
    } else {
      const { result } = await operations.createYear.mutateAsync({ year: input.year });
      selectedYearId.value = result.id;
      selectedVersionId.value = "";
      toast.success("Año creado.");
    }
    closeYearDialog();
  } catch (error) {
    yearError.value = roadmapErrorMessage(error, "year");
  }
}

async function removeYear(year: RoadmapYear) {
  if (isMutating.value) return;
  const confirmation = await SwalService.confirm(
    `¿Eliminar el año ${year.year}?`,
    "También se eliminarán todas sus versiones y objetivos. Esta acción no se puede deshacer.",
    "Sí, eliminar",
    "Cancelar"
  );
  if (!confirmation.isConfirmed) return;

  clearActionError();
  try {
    await operations.deleteYear.mutateAsync(year.id);
    toast.success("Año eliminado.");
  } catch (error) {
    actionError.value = roadmapErrorMessage(error, "year");
  }
}

function openCreateVersion() {
  if (!selectedYear.value) return;
  editingVersion.value = null;
  versionError.value = "";
  versionDialogOpen.value = true;
}

function openEditVersion(version: RoadmapVersion) {
  editingVersion.value = version;
  versionError.value = "";
  versionDialogOpen.value = true;
}

function closeVersionDialog() {
  if (savingVersion.value) return;
  versionDialogOpen.value = false;
  editingVersion.value = null;
  versionError.value = "";
}

async function saveVersion(input: { name: string; targetDate: string | null }) {
  if (savingVersion.value || !selectedYear.value) return;
  versionError.value = "";
  try {
    if (editingVersion.value) {
      await operations.updateVersion.mutateAsync({
        id: editingVersion.value.id,
        input: { name: input.name, targetDate: input.targetDate },
      });
      toast.success("Versión actualizada.");
    } else {
      const { result } = await operations.createVersion.mutateAsync({
        yearId: selectedYear.value.id,
        input: { name: input.name, targetDate: input.targetDate },
      });
      selectedVersionId.value = result.id;
      toast.success("Versión creada.");
    }
    closeVersionDialog();
  } catch (error) {
    versionError.value = roadmapErrorMessage(error, "version");
  }
}

async function moveVersion(version: RoadmapVersion, direction: -1 | 1) {
  if (isMutating.value || !selectedYear.value) return;
  const currentIndex = selectedYear.value.versions.findIndex((item) => item.id === version.id);
  const targetOrder = getAdjacentOrderIndex(
    currentIndex,
    direction,
    selectedYear.value.versions.length
  );
  if (targetOrder === null) return;

  clearActionError();
  try {
    await operations.updateVersion.mutateAsync({
      id: version.id,
      input: { order: targetOrder },
    });
    toast.success("Orden de versiones actualizado.");
  } catch (error) {
    actionError.value = roadmapErrorMessage(error, "reorder");
    void roadmapQuery.refetch();
  }
}

async function removeVersion(version: RoadmapVersion) {
  if (isMutating.value) return;
  const count = version.objectives.length;
  const confirmation = await SwalService.confirm(
    `¿Eliminar la versión «${version.name}»?`,
    `También se eliminarán sus ${count} ${count === 1 ? "objetivo" : "objetivos"}. Esta acción no se puede deshacer.`,
    "Sí, eliminar",
    "Cancelar"
  );
  if (!confirmation.isConfirmed) return;

  clearActionError();
  try {
    await operations.deleteVersion.mutateAsync(version.id);
    toast.success("Versión eliminada.");
  } catch (error) {
    actionError.value = roadmapErrorMessage(error, "version");
  }
}

function openCreateObjective() {
  if (!selectedVersion.value) return;
  editingObjective.value = null;
  objectiveError.value = "";
  objectiveDialogOpen.value = true;
}

function openEditObjective(objective: RoadmapObjective) {
  editingObjective.value = objective;
  objectiveError.value = "";
  objectiveDialogOpen.value = true;
}

function closeObjectiveDialog() {
  if (savingObjective.value) return;
  objectiveDialogOpen.value = false;
  editingObjective.value = null;
  objectiveError.value = "";
}

async function saveObjective(input: {
  title: string;
  description: string;
  labelId: string | null;
  completed: boolean;
}) {
  if (savingObjective.value) return;
  if (!editingObjective.value && !selectedVersion.value) return;
  objectiveError.value = "";
  try {
    if (editingObjective.value) {
      await operations.updateObjective.mutateAsync({
        id: editingObjective.value.id,
        input,
      });
      toast.success("Objetivo actualizado.");
    } else if (selectedVersion.value) {
      await operations.createObjective.mutateAsync({
        versionId: selectedVersion.value.id,
        input,
      });
      toast.success("Objetivo creado.");
    }
    closeObjectiveDialog();
  } catch (error) {
    objectiveError.value = roadmapErrorMessage(error, "objective");
  }
}

async function moveObjectiveWithinVersion(objective: RoadmapObjective, direction: -1 | 1) {
  if (isMutating.value || !selectedVersion.value) return;
  const objectives = selectedVersion.value.objectives;
  const currentIndex = objectives.findIndex((item) => item.id === objective.id);
  const targetIndex = getAdjacentOrderIndex(currentIndex, direction, objectives.length);
  if (targetIndex === null) return;
  const objectiveIds = getReorderedObjectiveIds(objectives, currentIndex, targetIndex);
  if (!objectiveIds) return;

  clearActionError();
  try {
    await operations.reorderObjectives.mutateAsync({
      versionId: selectedVersion.value.id,
      objectiveIds,
    });
    toast.success("Orden de objetivos actualizado.");
  } catch (error) {
    actionError.value = roadmapErrorMessage(error, "reorder");
    void roadmapQuery.refetch();
  }
}

function openMoveObjective(objective: RoadmapObjective) {
  if (!hasMoveTargets.value) return;
  movingObjective.value = objective;
  moveError.value = "";
  moveDialogOpen.value = true;
}

function closeMoveDialog() {
  if (savingMove.value) return;
  moveDialogOpen.value = false;
  movingObjective.value = null;
  moveError.value = "";
}

async function moveObjective(input: MoveRoadmapObjectiveInput) {
  if (savingMove.value || !movingObjective.value) return;
  moveError.value = "";
  try {
    await operations.moveObjective.mutateAsync({
      id: movingObjective.value.id,
      input,
    });
    toast.success("Objetivo movido.");
    closeMoveDialog();
  } catch (error) {
    moveError.value = roadmapErrorMessage(error, "move");
  }
}

async function removeObjective(objective: RoadmapObjective) {
  if (isMutating.value) return;
  const confirmation = await SwalService.confirm(
    `¿Eliminar el objetivo «${objective.title}»?`,
    "Esta acción no se puede deshacer.",
    "Sí, eliminar",
    "Cancelar"
  );
  if (!confirmation.isConfirmed) return;

  clearActionError();
  try {
    await operations.deleteObjective.mutateAsync(objective.id);
    toast.success("Objetivo eliminado.");
  } catch (error) {
    actionError.value = roadmapErrorMessage(error, "objective");
  }
}

function openLabelManager() {
  labelManagerError.value = "";
  labelManagerOpen.value = true;
}

function closeLabelManager() {
  if (labelDialogOpen.value || savingLabel.value || operations.deleteLabel.isPending.value) {
    return;
  }
  labelManagerOpen.value = false;
  labelManagerError.value = "";
}

function retryLabels() {
  labelManagerError.value = "";
  void labelsQuery.refetch();
}

function openCreateLabel() {
  editingLabel.value = null;
  labelError.value = "";
  labelDialogOpen.value = true;
}

function openEditLabel(label: RoadmapLabel) {
  editingLabel.value = label;
  labelError.value = "";
  labelDialogOpen.value = true;
}

function closeLabelDialog() {
  if (savingLabel.value) return;
  labelDialogOpen.value = false;
  editingLabel.value = null;
  labelError.value = "";
}

async function saveLabel(input: { name: string; color: string }) {
  if (savingLabel.value) return;
  labelError.value = "";
  try {
    if (editingLabel.value) {
      await operations.updateLabel.mutateAsync({
        id: editingLabel.value.id,
        input,
      });
      toast.success("Etiqueta actualizada.");
    } else {
      await operations.createLabel.mutateAsync(input);
      toast.success("Etiqueta creada.");
    }
    closeLabelDialog();
  } catch (error) {
    labelError.value = roadmapErrorMessage(error, "label");
  }
}

async function removeLabel(label: RoadmapLabel) {
  if (isMutating.value) return;
  const confirmation = await SwalService.confirm(
    `¿Eliminar la etiqueta «${label.name}»?`,
    "Los objetivos que la usen se conservarán sin etiqueta. Esta acción no se puede deshacer.",
    "Sí, eliminar",
    "Cancelar"
  );
  if (!confirmation.isConfirmed) return;

  labelManagerError.value = "";
  try {
    await operations.deleteLabel.mutateAsync(label.id);
    toast.success("Etiqueta eliminada.");
  } catch (error) {
    labelManagerError.value = roadmapErrorMessage(error, "label");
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
            Roadmap
          </h1>
          <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
            Planifica las versiones de Riff Valley y sus objetivos por año.
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:border-white/15 dark:bg-rv-darkSurface dark:text-gray-100 dark:hover:bg-white/10 dark:focus-visible:ring-offset-rv-darkBg"
            :disabled="initialLoading || Boolean(loadError) || isMutating"
            @click="openLabelManager"
          >
            <i class="fa-solid fa-tags" aria-hidden="true" />Etiquetas
          </button>
          <button
            type="button"
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkBg"
            :disabled="initialLoading || Boolean(loadError) || isMutating"
            @click="openCreateYear"
          >
            <i class="fa-solid fa-plus" aria-hidden="true" />Nuevo año
          </button>
        </div>
      </header>

      <div
        v-if="actionError"
        role="alert"
        class="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300"
      >
        <span>{{ actionError }}</span>
        <button
          type="button"
          class="rounded px-1 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          @click="clearActionError"
        >
          Cerrar
        </button>
      </div>

      <p v-if="initialLoading" role="status" class="text-sm text-gray-600 dark:text-gray-300">
        Cargando Roadmap…
      </p>
      <div v-else-if="loadError" role="alert" class="text-sm text-red-700 dark:text-red-300">
        <span>{{ loadError }}</span
        ><button type="button" class="ml-2 underline underline-offset-2" @click="retryLoad">
          Reintentar
        </button>
      </div>
      <p v-if="updating" role="status" class="text-sm text-gray-600 dark:text-gray-300">
        Actualizando Roadmap…
      </p>

      <section
        v-if="!initialLoading && !loadError && !hasYears"
        class="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-12 text-center dark:border-white/15 dark:bg-rv-darkCard"
      >
        <i class="fa-solid fa-map text-3xl text-rv-purple dark:text-rv-pink" aria-hidden="true" />
        <h2 class="mt-4 text-lg font-bold text-rv-navy dark:text-white">Aún no hay años</h2>
        <p class="mx-auto mt-2 max-w-lg text-sm text-gray-600 dark:text-gray-300">
          Crea el primer año para empezar a organizar versiones y objetivos.
        </p>
        <button
          type="button"
          class="mt-5 min-h-11 rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-rv-pink dark:focus-visible:ring-offset-rv-darkCard"
          :disabled="isMutating"
          @click="openCreateYear"
        >
          Crear primer año
        </button>
      </section>

      <div
        v-else-if="!initialLoading && !loadError && hasYears"
        class="grid gap-4 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]"
      >
        <RoadmapYearPanel
          :years="years"
          :selected-year-id="selectedYear?.id ?? ''"
          :busy="isMutating"
          @select="selectYear"
          @create="openCreateYear"
          @edit="openEditYear"
          @remove="removeYear"
        />
        <div class="space-y-4">
          <RoadmapVersionPanel
            :year="selectedYear"
            :selected-version-id="selectedVersion?.id ?? ''"
            :busy="isMutating"
            @select="selectVersion"
            @create="openCreateVersion"
            @edit="openEditVersion"
            @remove="removeVersion"
            @move="moveVersion"
          />
          <RoadmapObjectivesPanel
            :version="selectedVersion"
            :busy="isMutating"
            :can-move="hasMoveTargets"
            @create="openCreateObjective"
            @edit="openEditObjective"
            @remove="removeObjective"
            @move="moveObjectiveWithinVersion"
            @move-destination="openMoveObjective"
          />
        </div>
      </div>
    </div>

    <RoadmapYearDialog
      v-if="yearDialogOpen"
      :year="editingYear?.year ?? null"
      :saving="savingYear"
      :error="yearError"
      @close="closeYearDialog"
      @save="saveYear"
    />
    <RoadmapVersionDialog
      v-if="versionDialogOpen"
      :version="editingVersion"
      :saving="savingVersion"
      :error="versionError"
      @close="closeVersionDialog"
      @save="saveVersion"
    />
    <RoadmapObjectiveDialog
      v-if="objectiveDialogOpen"
      :objective="editingObjective"
      :labels="labels"
      :saving="savingObjective"
      :error="objectiveError"
      @close="closeObjectiveDialog"
      @save="saveObjective"
    />
    <MoveObjectiveDialog
      v-if="moveDialogOpen && movingObjective"
      :objective="movingObjective"
      :years="years"
      :saving="savingMove"
      :error="moveError"
      @close="closeMoveDialog"
      @move="moveObjective"
    />
    <RoadmapLabelManager
      v-if="labelManagerOpen"
      :labels="labels"
      :busy="savingLabel || operations.deleteLabel.isPending.value"
      :loading="labelsQuery.isPending.value && !labelsQuery.data.value"
      :error="labelManagerError"
      @close="closeLabelManager"
      @create="openCreateLabel"
      @edit="openEditLabel"
      @remove="removeLabel"
      @retry="retryLabels"
    />
    <RoadmapLabelDialog
      v-if="labelDialogOpen"
      :label="editingLabel"
      :saving="savingLabel"
      :error="labelError"
      @close="closeLabelDialog"
      @save="saveLabel"
    />
  </main>
</template>
