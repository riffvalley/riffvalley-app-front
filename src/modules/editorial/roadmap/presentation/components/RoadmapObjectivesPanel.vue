<script setup lang="ts">
import type { RoadmapObjective, RoadmapVersion } from "../../types/roadmap";
import RoadmapLabelBadge from "./RoadmapLabelBadge.vue";

defineProps<{
  version: RoadmapVersion | null;
  busy: boolean;
  canMove: boolean;
}>();

const emit = defineEmits<{
  create: [];
  edit: [objective: RoadmapObjective];
  remove: [objective: RoadmapObjective];
  move: [objective: RoadmapObjective, direction: -1 | 1];
  "move-destination": [objective: RoadmapObjective];
}>();
</script>

<template>
  <section
    class="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-rv-darkCard"
    aria-labelledby="roadmap-objectives-title"
  >
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="roadmap-objectives-title" class="text-base font-bold text-rv-navy dark:text-white">
          Objetivos
        </h2>
        <p v-if="version" class="mt-1 text-xs text-gray-600 dark:text-gray-300">
          Versión {{ version.name }}
        </p>
      </div>
      <button
        type="button"
        class="inline-flex min-h-9 items-center gap-2 rounded-lg bg-rv-purple px-3 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkCard"
        :disabled="!version || busy"
        @click="emit('create')"
      >
        <i class="fa-solid fa-plus" aria-hidden="true" />Nuevo objetivo
      </button>
    </div>

    <p v-if="!version" class="mt-3 text-sm text-gray-600 dark:text-gray-300">
      Selecciona una versión para ver sus objetivos.
    </p>
    <ul v-else-if="version.objectives.length" class="mt-3 space-y-2">
      <li
        v-for="(objective, index) in version.objectives"
        :key="objective.id"
        class="rounded-lg border border-gray-200 p-3 dark:border-white/10"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gray-100 px-1.5 text-xs font-bold text-gray-700 dark:bg-rv-darkSurface dark:text-gray-200"
              >
                {{ objective.order + 1 }}
              </span>
              <h3 class="text-sm font-bold text-rv-navy dark:text-white">
                {{ objective.title }}
              </h3>
              <RoadmapLabelBadge v-if="objective.label" :label="objective.label" />
              <span v-else class="text-xs text-gray-500 dark:text-gray-400">Sin etiqueta</span>
              <span
                class="rounded-full px-2 py-0.5 text-xs font-semibold"
                :class="objective.completed
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                  : 'bg-gray-100 text-gray-700 dark:bg-rv-darkSurface dark:text-gray-300'"
              >
                {{ objective.completed ? "Cumplido" : "Pendiente" }}
              </span>
            </div>
            <p
              v-if="objective.description"
              class="mt-2 whitespace-pre-line text-sm text-gray-600 dark:text-gray-300"
            >
              {{ objective.description }}
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-1">
            <button
              type="button"
              :aria-label="`Subir objetivo ${objective.title}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-40 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy || index === 0"
              @click="emit('move', objective, -1)"
            >
              <i class="fa-solid fa-arrow-up" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Bajar objetivo ${objective.title}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-40 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy || index === version.objectives.length - 1"
              @click="emit('move', objective, 1)"
            >
              <i class="fa-solid fa-arrow-down" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Mover objetivo ${objective.title} a otra versión`"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-40 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy || !canMove"
              @click="emit('move-destination', objective)"
            >
              <i class="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" />Mover
            </button>
            <button
              type="button"
              :aria-label="`Editar objetivo ${objective.title}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy"
              @click="emit('edit', objective)"
            >
              <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Eliminar objetivo ${objective.title}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/20"
              :disabled="busy"
              @click="emit('remove', objective)"
            >
              <i class="fa-solid fa-trash-can" aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    </ul>
    <p
      v-else
      class="mt-3 rounded-lg border border-dashed border-gray-300 px-3 py-5 text-center text-sm text-gray-600 dark:border-white/15 dark:text-gray-300"
    >
      Esta versión aún no tiene objetivos.
    </p>
  </section>
</template>
