<script setup lang="ts">
defineProps<{ availableYears: number[] }>();
const selectedYear = defineModel<number>("year", { required: true });
</script>

<template>
  <div
    class="flex justify-end rounded-lg border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-rv-darkCard"
  >
    <label
      for="tops-year"
      class="flex items-center gap-3 text-sm font-semibold text-gray-700 dark:text-gray-200"
    >
      Año de edición
      <select
        id="tops-year"
        v-model.number="selectedYear"
        class="min-h-11 w-32 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
      >
        <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
      </select>
    </label>
  </div>
</template>
