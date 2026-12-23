<script setup lang="ts">
import { computed } from "vue";
import type { RoadmapVersion, RoadmapYear } from "../../types/roadmap";

const props = defineProps<{
  year: RoadmapYear | null;
  selectedVersionId: string;
  busy: boolean;
}>();

const emit = defineEmits<{
  select: [versionId: string];
  create: [];
  edit: [version: RoadmapVersion];
  remove: [version: RoadmapVersion];
  move: [version: RoadmapVersion, direction: -1 | 1];
}>();

const versions = computed(() => props.year?.versions ?? []);
</script>

<template>
  <section
    class="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-rv-darkCard"
    aria-labelledby="roadmap-versions-title"
  >
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id="roadmap-versions-title" class="text-base font-bold text-rv-navy dark:text-white">
          Versiones
        </h2>
        <p v-if="year" class="mt-1 text-xs text-gray-600 dark:text-gray-300">Año {{ year.year }}</p>
      </div>
      <button
        type="button"
        class="inline-flex min-h-9 items-center gap-2 rounded-lg bg-rv-purple px-3 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:ring-offset-rv-darkCard"
        :disabled="!year || busy"
        @click="emit('create')"
      >
        <i class="fa-solid fa-plus" aria-hidden="true" />Nueva versión
      </button>
    </div>

    <p v-if="!year" class="mt-3 text-sm text-gray-600 dark:text-gray-300">
      Selecciona un año para ver sus versiones.
    </p>
    <ul v-else-if="versions.length" class="mt-3 space-y-2">
      <li v-for="(version, index) in versions" :key="version.id">
        <div
          class="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
          :class="
            selectedVersionId === version.id
              ? 'border-rv-purple bg-rv-purple/5 dark:border-rv-pink dark:bg-rv-pink/10'
              : 'border-gray-200 dark:border-white/10'
          "
        >
          <button
            type="button"
            class="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:focus-visible:ring-rv-pink"
            :aria-current="selectedVersionId === version.id ? 'true' : undefined"
            @click="emit('select', version.id)"
          >
            <span class="block font-bold text-rv-navy dark:text-white">
              {{ version.name }}
              <span
                v-if="version.targetDate"
                class="ml-2 text-sm font-medium text-gray-600 dark:text-gray-300"
              >
                · {{ version.targetDate }}
              </span>
            </span>
            <span class="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">
              {{ version.objectives.length }}
              {{ version.objectives.length === 1 ? "objetivo" : "objetivos" }}
            </span>
          </button>
          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              :aria-label="`Subir ${version.name}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-40 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy || index === 0"
              @click="emit('move', version, -1)"
            >
              <i class="fa-solid fa-arrow-up" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Bajar ${version.name}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-40 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy || index === versions.length - 1"
              @click="emit('move', version, 1)"
            >
              <i class="fa-solid fa-arrow-down" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Editar versión ${version.name}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy"
              @click="emit('edit', version)"
            >
              <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Eliminar versión ${version.name}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/20"
              :disabled="busy"
              @click="emit('remove', version)"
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
      Este año aún no tiene versiones.
    </p>
  </section>
</template>
