<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  year?: number | null;
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{
  close: [];
  save: [input: { year: number }];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.saving,
  () => emit("close")
);
const yearText = ref("");
const validation = ref("");

watch(
  () => props.year,
  (year) => {
    yearText.value = year == null ? "" : String(year);
    validation.value = "";
  },
  { immediate: true }
);

function submit() {
  validation.value = "";
  const trimmed = yearText.value.trim();
  if (!/^\d+$/.test(trimmed)) {
    validation.value = "Introduce un año entero entre 1 y 9999.";
    return;
  }
  const year = Number(trimmed);
  if (!Number.isInteger(year) || year < 1 || year > 9999) {
    validation.value = "El año debe estar entre 1 y 9999.";
    return;
  }
  emit("save", { year });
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
        aria-labelledby="roadmap-year-dialog-title"
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <h2
          id="roadmap-year-dialog-title"
          class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
        >
          {{ year == null ? "Nuevo año" : "Editar año" }}
        </h2>
        <form class="mt-5 grid gap-4" @submit.prevent="submit">
          <label
            for="roadmap-year-input"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Año <span class="sr-only">obligatorio</span>
            <input
              id="roadmap-year-input"
              v-model="yearText"
              data-initial-focus
              type="text"
              inputmode="numeric"
              maxlength="4"
              placeholder="2026"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
            <span class="text-xs font-normal text-gray-600 dark:text-gray-300">
              Valor entero entre 1 y 9999.
            </span>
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
