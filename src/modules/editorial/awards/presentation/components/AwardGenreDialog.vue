<script setup lang="ts">
import { ref, watch } from "vue";
import { useAwardDialogFocus } from "../composables/useAwardDialogFocus";
import type { AwardGenre } from "../../types/award";

const props = defineProps<{ genre?: AwardGenre | null; saving: boolean; error: string }>();
const emit = defineEmits<{ close: []; save: [input: { title: string; description: string }] }>();
const { dialog, onKeydown } = useAwardDialogFocus(
  () => props.saving,
  () => emit("close")
);
const title = ref("");
const description = ref("");
const validation = ref("");
watch(
  () => props.genre,
  (genre) => {
    title.value = genre?.title ?? "";
    description.value = genre?.description ?? "";
    validation.value = "";
  },
  { immediate: true }
);
function submit() {
  const cleanTitle = title.value.trim();
  if (!cleanTitle) {
    validation.value = "El título es obligatorio.";
    return;
  }
  emit("save", { title: cleanTitle, description: description.value.trim() });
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
      aria-labelledby="award-genre-dialog-title"
      class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
      @keydown="onKeydown"
    >
      <h2 id="award-genre-dialog-title" class="text-xl font-extrabold text-rv-navy dark:text-white">
        {{ genre ? "Editar género premio" : "Crear género premio" }}
      </h2>
      <form class="mt-5 grid gap-4" @submit.prevent="submit">
        <label
          for="award-genre-title"
          class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
        >
          Título <span class="sr-only">obligatorio</span>
          <input
            id="award-genre-title"
            v-model="title"
            data-initial-focus
            required
            class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
          />
        </label>
        <label
          for="award-genre-description"
          class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
        >
          Descripción
          <textarea
            id="award-genre-description"
            v-model="description"
            rows="4"
            class="rounded-xl border border-gray-300 bg-white px-3 py-2 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
          />
        </label>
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
