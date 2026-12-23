<script setup lang="ts">
import { ref, watch } from "vue";
import type { RoadmapLabel, RoadmapObjective } from "../../types/roadmap";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  objective?: RoadmapObjective | null;
  labels: RoadmapLabel[];
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{
  close: [];
  save: [
    input: {
      title: string;
      description: string;
      labelId: string | null;
      completed: boolean;
    },
  ];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.saving,
  () => emit("close")
);
const title = ref("");
const description = ref("");
const labelId = ref("");
const completed = ref(false);
const validation = ref("");

watch(
  () => props.objective,
  (objective) => {
    title.value = objective?.title ?? "";
    description.value = objective?.description ?? "";
    labelId.value = objective?.labelId ?? "";
    completed.value = objective?.completed ?? false;
    validation.value = "";
  },
  { immediate: true }
);

function submit() {
  validation.value = "";
  const cleanTitle = title.value.trim();
  if (!cleanTitle) {
    validation.value = "El título del objetivo es obligatorio.";
    return;
  }
  if (cleanTitle.length > 255) {
    validation.value = "El título no puede superar los 255 caracteres.";
    return;
  }
  emit("save", {
    title: cleanTitle,
    description: description.value,
    labelId: labelId.value || null,
    completed: completed.value,
  });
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
        aria-labelledby="roadmap-objective-dialog-title"
        class="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <h2
          id="roadmap-objective-dialog-title"
          class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
        >
          {{ objective ? "Editar objetivo" : "Nuevo objetivo" }}
        </h2>
        <form class="mt-5 grid gap-4 overflow-y-auto pr-1" @submit.prevent="submit">
          <label
            for="roadmap-objective-title"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Título <span class="sr-only">obligatorio</span>
            <input
              id="roadmap-objective-title"
              v-model="title"
              data-initial-focus
              maxlength="255"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
          </label>
          <label
            for="roadmap-objective-description"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Descripción
            <textarea
              id="roadmap-objective-description"
              v-model="description"
              rows="4"
              class="rounded-xl border border-gray-300 bg-white px-3 py-2 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
          </label>
          <label
            for="roadmap-objective-label"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Etiqueta
            <select
              id="roadmap-objective-label"
              v-model="labelId"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            >
              <option value="">Sin etiqueta</option>
              <option v-for="label in labels" :key="label.id" :value="label.id">
                {{ label.name }}
              </option>
            </select>
          </label>
          <label
            for="roadmap-objective-completed"
            class="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            <input
              id="roadmap-objective-completed"
              v-model="completed"
              type="checkbox"
              class="h-4 w-4 rounded border-gray-300 accent-rv-purple dark:border-white/15 dark:accent-rv-pink"
            />
            Cumplido
          </label>
          <p v-if="validation" role="alert" class="text-sm text-red-700 dark:text-red-300">
            {{ validation }}
          </p>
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
              :disabled="saving"
            >
              {{ saving ? "Guardando…" : "Guardar" }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </Teleport>
</template>
