<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { RoadmapLabel } from "../../types/roadmap";
import { roadmapColorPickerValue, roadmapColorSwatchStyle } from "../../application/roadmapColor";
import { useRoadmapDialogFocus } from "../composables/useRoadmapDialogFocus";

const props = defineProps<{
  label?: RoadmapLabel | null;
  saving: boolean;
  error: string;
}>();
const emit = defineEmits<{
  close: [];
  save: [input: { name: string; color: string }];
}>();

const { dialog, onKeydown } = useRoadmapDialogFocus(
  () => props.saving,
  () => emit("close")
);
const name = ref("");
const color = ref("");
const validation = ref("");
const pickerValue = computed(() => roadmapColorPickerValue(color.value));
const swatchStyle = computed(() => roadmapColorSwatchStyle(color.value));

watch(
  () => props.label,
  (label) => {
    name.value = label?.name ?? "";
    color.value = label?.color ?? "";
    validation.value = "";
  },
  { immediate: true }
);

function onPickerInput(event: Event) {
  const target = event.target as HTMLInputElement | null;
  if (target?.value) color.value = target.value;
}

function submit() {
  validation.value = "";
  const cleanName = name.value.trim();
  const cleanColor = color.value.trim();
  if (!cleanName) {
    validation.value = "El nombre de la etiqueta es obligatorio.";
    return;
  }
  if (cleanName.length > 100) {
    validation.value = "El nombre no puede superar los 100 caracteres.";
    return;
  }
  if (!cleanColor) {
    validation.value = "El color de la etiqueta es obligatorio.";
    return;
  }
  if (cleanColor.length > 50) {
    validation.value = "El color no puede superar los 50 caracteres.";
    return;
  }
  emit("save", { name: cleanName, color: cleanColor });
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[1200] flex items-center justify-center bg-black/60 p-4">
      <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -- the dialog traps keyboard focus and handles Escape -->
      <section
        ref="dialog"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roadmap-label-dialog-title"
        class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
        @keydown="onKeydown"
      >
        <h2
          id="roadmap-label-dialog-title"
          class="text-lg font-extrabold tracking-tight text-rv-navy dark:text-white"
        >
          {{ label ? "Editar etiqueta" : "Nueva etiqueta" }}
        </h2>
        <form class="mt-5 grid gap-4" @submit.prevent="submit">
          <label
            for="roadmap-label-name"
            class="grid gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
          >
            Nombre <span class="sr-only">obligatorio</span>
            <input
              id="roadmap-label-name"
              v-model="name"
              data-initial-focus
              maxlength="100"
              class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            />
          </label>
          <div class="grid gap-1.5">
            <span
              id="roadmap-label-color-label"
              class="text-sm font-semibold text-gray-800 dark:text-gray-100"
            >
              Color <span class="sr-only">obligatorio</span>
            </span>
            <div class="flex items-center gap-3">
              <span
                class="h-8 w-8 shrink-0 rounded-full border border-black/10 dark:border-white/20"
                :style="swatchStyle"
                aria-hidden="true"
              />
              <input
                v-model="color"
                id="roadmap-label-color"
                aria-labelledby="roadmap-label-color-label"
                maxlength="50"
                placeholder="#b0669f"
                class="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
              />
              <input
                type="color"
                :value="pickerValue"
                :disabled="saving"
                aria-label="Selector de color"
                class="h-11 w-12 shrink-0 cursor-pointer rounded-lg border border-gray-300 bg-white p-1 dark:border-white/15 dark:bg-rv-darkSurface"
                @input="onPickerInput"
              />
            </div>
            <span class="text-xs font-normal text-gray-600 dark:text-gray-300">
              Puedes escribir un color CSS o elegirlo con el selector.
            </span>
          </div>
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
