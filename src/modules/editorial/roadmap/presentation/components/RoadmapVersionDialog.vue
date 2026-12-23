<script setup lang="ts">
import { ref, watch } from "vue";
import type { RoadmapVersion } from "../../types/roadmap";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  version?: RoadmapVersion | null;
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{
  close: [];
  save: [input: { name: string; targetDate: string | null }];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.saving,
  () => emit("close")
);
const name = ref("");
const targetDate = ref("");
const validation = ref("");

watch(
  () => props.version,
  (version) => {
    name.value = version?.name ?? "";
    targetDate.value = version?.targetDate ?? "";
    validation.value = "";
  },
  { immediate: true }
);

function submit() {
  validation.value = "";
  const cleanName = name.value.trim();
  if (!cleanName) {
    validation.value = "El nombre de la versión es obligatorio.";
    return;
  }
  if (cleanName.length > 100) {
    validation.value = "El nombre no puede superar los 100 caracteres.";
    return;
  }
  emit("save", { name: cleanName, targetDate: targetDate.value || null });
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
        aria-labelledby="roadmap-version-dialog-title"
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <h2
          id="roadmap-version-dialog-title"
          class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
        >
          {{ version ? "Editar versión" : "Nueva versión" }}
        </h2>
        <form class="mt-5 grid gap-4" @submit.prevent="submit">
          <label
            for="roadmap-version-name"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Nombre <span class="sr-only">obligatorio</span>
            <input
              id="roadmap-version-name"
              v-model="name"
              data-initial-focus
              maxlength="100"
              placeholder="v1.0"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
          </label>
          <label
            for="roadmap-version-target-date"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Fecha orientativa
            <span class="font-normal text-gray-500 dark:text-gray-400">(opcional)</span>
            <input
              id="roadmap-version-target-date"
              v-model="targetDate"
              type="date"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
          </label>
          <button
            v-if="targetDate"
            type="button"
            class="justify-self-start text-sm font-semibold text-rv-purple underline underline-offset-2 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:text-rv-pink dark:hover:text-pink-400"
            @click="targetDate = ''"
          >
            Quitar fecha
          </button>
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
