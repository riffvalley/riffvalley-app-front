<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { MoveRoadmapObjectiveInput, RoadmapObjective, RoadmapYear } from "../../types/roadmap";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  objective: RoadmapObjective;
  years: RoadmapYear[];
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{
  close: [];
  move: [input: MoveRoadmapObjectiveInput];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.saving,
  () => emit("close")
);

const targetYears = computed(() =>
  props.years
    .map((year) => ({
      ...year,
      versions: year.versions.filter((version) => version.id !== props.objective.versionId),
    }))
    .filter((year) => year.versions.length > 0)
);
const selectedYearId = ref("");
const selectedVersionId = ref("");
const position = ref("append");

watch(
  targetYears,
  (years) => {
    if (!years.some((year) => year.id === selectedYearId.value)) {
      selectedYearId.value = years[0]?.id ?? "";
    }
  },
  { immediate: true }
);

const targetVersions = computed(
  () => targetYears.value.find((year) => year.id === selectedYearId.value)?.versions ?? []
);

watch(
  targetVersions,
  (versions) => {
    if (!versions.some((version) => version.id === selectedVersionId.value)) {
      selectedVersionId.value = versions[0]?.id ?? "";
    }
  },
  { immediate: true }
);

watch(selectedVersionId, () => {
  position.value = "append";
});

const targetVersion = computed(
  () => targetVersions.value.find((version) => version.id === selectedVersionId.value) ?? null
);
const positionOptions = computed(() => [
  { value: "append", label: "Al final" },
  ...(targetVersion.value?.objectives ?? []).map((objective, index) => ({
    value: String(index),
    label: `Antes de «${objective.title}»`,
  })),
]);

function submit() {
  const version = targetVersion.value;
  if (!version) return;
  const input: MoveRoadmapObjectiveInput = { versionId: version.id };
  if (position.value !== "append") input.order = Number(position.value);
  emit("move", input);
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 p-4">
      <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -- the dialog traps keyboard focus and handles Escape -->
      <section
        ref="dialog"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roadmap-move-dialog-title"
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <h2
          id="roadmap-move-dialog-title"
          class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
        >
          Mover objetivo
        </h2>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-300">«{{ objective.title }}»</p>

        <p
          v-if="targetYears.length === 0"
          role="status"
          class="mt-5 rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-700 dark:border-white/15 dark:text-gray-200"
        >
          No hay otra versión de destino disponible.
        </p>

        <form v-else class="mt-5 grid gap-4" @submit.prevent="submit">
          <label
            for="roadmap-move-year"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Año destino
            <select
              id="roadmap-move-year"
              v-model="selectedYearId"
              data-initial-focus
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            >
              <option v-for="year in targetYears" :key="year.id" :value="year.id">
                {{ year.year }}
              </option>
            </select>
          </label>
          <label
            for="roadmap-move-version"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Versión destino
            <select
              id="roadmap-move-version"
              v-model="selectedVersionId"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            >
              <option v-for="version in targetVersions" :key="version.id" :value="version.id">
                {{ version.name }}
              </option>
            </select>
          </label>
          <label
            for="roadmap-move-position"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Posición
            <select
              id="roadmap-move-position"
              v-model="position"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            >
              <option v-for="option in positionOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>
          <p v-if="error" role="alert" class="text-sm text-red-700 dark:text-red-300">
            {{ error }}
          </p>
          <div class="mt-2 flex justify-end gap-3">
            <button
              type="button"
              class="min-h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 disabled:opacity-50 dark:bg-rv-darkSurface dark:text-gray-200"
              :disabled="saving"
              @click="emit('close')"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="min-h-10 rounded-lg bg-rv-purple px-4 text-sm font-semibold text-white disabled:opacity-50 dark:bg-rv-pink"
              :disabled="saving || !targetVersion"
            >
              {{ saving ? "Moviendo…" : "Mover" }}
            </button>
          </div>
        </form>

        <div v-if="targetYears.length === 0" class="mt-5 flex justify-end">
          <button
            type="button"
            class="min-h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 dark:bg-rv-darkSurface dark:text-gray-200"
            @click="emit('close')"
          >
            Cerrar
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
