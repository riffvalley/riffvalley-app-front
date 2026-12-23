<script setup lang="ts">
import { computed } from "vue";
import type { RoadmapLabel } from "../../types/roadmap";
import { roadmapColorSwatchStyle } from "../../application/roadmapColor";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  labels: RoadmapLabel[];
  busy: boolean;
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  close: [];
  create: [];
  edit: [label: RoadmapLabel];
  remove: [label: RoadmapLabel];
  retry: [];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.busy,
  () => emit("close")
);
const hasError = computed(() => Boolean(props.error));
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
        aria-labelledby="roadmap-labels-title"
        class="flex max-h-[88vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2
              id="roadmap-labels-title"
              class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
            >
              Etiquetas
            </h2>
            <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Reutilizables en todos los objetivos.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar gestión de etiquetas"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
            :disabled="busy"
            @click="emit('close')"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        <div class="mt-4 flex items-center justify-between gap-3">
          <p class="text-xs text-gray-600 dark:text-gray-300">
            Al eliminar una etiqueta, los objetivos asociados se conservarán sin etiqueta.
          </p>
          <button
            type="button"
            data-initial-focus
            class="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg bg-rv-purple px-3 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkCard"
            :disabled="busy"
            @click="emit('create')"
          >
            <i class="fa-solid fa-plus" aria-hidden="true" />Nueva etiqueta
          </button>
        </div>

        <div
          v-if="hasError"
          role="alert"
          class="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300"
        >
          {{ error }}
          <button type="button" class="ml-2 underline" @click="emit('retry')">Reintentar</button>
        </div>

        <p v-if="loading" role="status" class="mt-4 text-sm text-gray-600 dark:text-gray-300">
          Cargando etiquetas…
        </p>
        <ul v-else-if="labels.length" class="mt-4 space-y-2 overflow-y-auto pr-1">
          <li
            v-for="label in labels"
            :key="label.id"
            class="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-white/10"
          >
            <div class="flex min-w-0 items-center gap-3">
              <span
                class="h-5 w-5 shrink-0 rounded-full border border-black/10 dark:border-white/20"
                :style="roadmapColorSwatchStyle(label.color)"
                aria-hidden="true"
              />
              <div class="min-w-0">
                <span class="block truncate text-sm font-semibold text-rv-navy dark:text-white">
                  {{ label.name }}
                </span>
                <span class="block truncate text-xs text-gray-500 dark:text-gray-400">
                  {{ label.color }}
                </span>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <button
                type="button"
                :aria-label="`Editar etiqueta ${label.name}`"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
                :disabled="busy"
                @click="emit('edit', label)"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
              </button>
              <button
                type="button"
                :aria-label="`Eliminar etiqueta ${label.name}`"
                class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/20"
                :disabled="busy"
                @click="emit('remove', label)"
              >
                <i class="fa-solid fa-trash-can" aria-hidden="true" />
              </button>
            </div>
          </li>
        </ul>
        <p
          v-else
          class="mt-4 rounded-lg border border-dashed border-gray-300 px-3 py-6 text-center text-sm text-gray-600 dark:border-white/15 dark:text-gray-300"
        >
          Aún no hay etiquetas creadas.
        </p>
      </section>
    </div>
  </Teleport>
</template>
