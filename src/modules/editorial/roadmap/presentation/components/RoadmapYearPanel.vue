<script setup lang="ts">
import type { RoadmapYear } from "../../types/roadmap";

defineProps<{
  years: RoadmapYear[];
  selectedYearId: string;
  busy: boolean;
}>();

const emit = defineEmits<{
  select: [yearId: string];
  create: [];
  edit: [year: RoadmapYear];
  remove: [year: RoadmapYear];
}>();
</script>

<template>
  <section
    class="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-rv-darkCard"
    aria-labelledby="roadmap-years-title"
  >
    <div class="flex items-center justify-between gap-2">
      <h2 id="roadmap-years-title" class="text-base font-bold text-rv-navy dark:text-white">
        Años
      </h2>
      <button
        type="button"
        aria-label="Crear año"
        class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
        :disabled="busy"
        @click="emit('create')"
      >
        <i class="fa-solid fa-plus" aria-hidden="true" />
      </button>
    </div>

    <ul v-if="years.length" class="mt-3 space-y-2">
      <li v-for="year in years" :key="year.id">
        <div
          class="flex items-stretch overflow-hidden rounded-lg border"
          :class="
            selectedYearId === year.id
              ? 'border-rv-purple bg-rv-purple/5 dark:border-rv-pink dark:bg-rv-pink/10'
              : 'border-gray-200 dark:border-white/10'
          "
        >
          <button
            type="button"
            class="min-w-0 flex-1 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rv-purple dark:focus-visible:ring-rv-pink"
            :aria-current="selectedYearId === year.id ? 'true' : undefined"
            @click="emit('select', year.id)"
          >
            <span class="block text-base font-bold text-rv-navy dark:text-white">
              {{ year.year }}
            </span>
            <span class="mt-0.5 block text-xs text-gray-600 dark:text-gray-300">
              {{ year.versions.length }}
              {{ year.versions.length === 1 ? "versión" : "versiones" }}
            </span>
          </button>
          <div class="flex shrink-0 items-center gap-0.5 pr-1">
            <button
              type="button"
              :aria-label="`Editar año ${year.year}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10 dark:focus-visible:ring-rv-pink"
              :disabled="busy"
              @click="emit('edit', year)"
            >
              <i class="fa-solid fa-pen-to-square" aria-hidden="true" />
            </button>
            <button
              type="button"
              :aria-label="`Eliminar año ${year.year}`"
              class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/20"
              :disabled="busy"
              @click="emit('remove', year)"
            >
              <i class="fa-solid fa-trash-can" aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    </ul>
    <p v-else class="mt-3 text-sm text-gray-600 dark:text-gray-300">Aún no hay años creados.</p>
  </section>
</template>
