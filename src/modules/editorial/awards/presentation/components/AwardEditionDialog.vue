<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useAwardDialogFocus } from "../composables/useAwardDialogFocus";
import type { AwardEditionSummary } from "../../types/award";

const props = defineProps<{
  edition?: AwardEditionSummary | null;
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{ close: []; save: [year: number] }>();
const { dialog, onKeydown } = useAwardDialogFocus(
  () => props.saving,
  () => emit("close")
);
const year = ref("");
const validation = ref("");
const title = computed(() => (props.edition ? "Editar edición" : "Crear edición"));
watch(
  () => props.edition,
  (edition) => {
    year.value = edition ? String(edition.year) : String(new Date().getFullYear());
    validation.value = "";
  },
  { immediate: true }
);
function submit() {
  const value = Number(year.value);
  if (!Number.isInteger(value) || value < 1 || value > 9999) {
    validation.value = "Indica un año entre 1 y 9999.";
    return;
  }
  emit("save", value);
}
</script>

<template>
  <div class="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 p-4">
    <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -- the dialog traps keyboard focus and handles Escape -->
    <section
      ref="dialog"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="award-edition-dialog-title"
      class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
      @keydown="onKeydown"
    >
      <h2
        id="award-edition-dialog-title"
        class="text-xl font-extrabold text-rv-navy dark:text-white"
      >
        {{ title }}
      </h2>
      <form class="mt-5 grid gap-4" @submit.prevent="submit">
        <label
          for="award-edition-year"
          class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >Año
          <input
            id="award-edition-year"
            v-model="year"
            data-initial-focus
            type="number"
            min="1"
            max="9999"
            step="1"
            required
            class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
          />
        </label>
        <p v-if="edition" class="text-xs text-gray-600 dark:text-gray-300">
          Una edición publicada no puede cambiar de año si el contrato del servidor lo impide.
        </p>
        <p v-if="validation" role="alert" class="text-sm text-red-700 dark:text-red-300">
          {{ validation }}
        </p>
        <p v-if="error" role="alert" class="text-sm text-red-700 dark:text-red-300">{{ error }}</p>
        <div class="mt-2 flex justify-end gap-3">
          <button
            type="button"
            class="min-h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 dark:bg-rv-darkSurface dark:text-gray-200"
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
</template>
