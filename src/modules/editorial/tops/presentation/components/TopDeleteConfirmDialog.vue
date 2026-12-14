<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";

const props = withDefaults(
  defineProps<{ show: boolean; title: string; pending?: boolean; error?: string }>(),
  { pending: false, error: "" }
);
const emit = defineEmits<{ cancel: []; confirm: [] }>();
const dialog = ref<HTMLElement | null>(null);
let previousFocus: HTMLElement | null = null;
watch(
  () => props.show,
  (show) => {
    if (show) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      requestAnimationFrame(() =>
        dialog.value?.querySelector<HTMLElement>("[data-initial-focus]")?.focus()
      );
    } else {
      previousFocus?.focus();
      previousFocus = null;
    }
  }
);
onBeforeUnmount(() => previousFocus?.focus());
function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape" && !props.pending) {
    event.preventDefault();
    emit("cancel");
    return;
  }
  if (event.key !== "Tab" || !dialog.value) return;
  const items = Array.from(
    dialog.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) {
    event.preventDefault();
    dialog.value.focus();
  } else if (
    event.shiftKey &&
    (document.activeElement === first || !dialog.value.contains(document.activeElement))
  ) {
    event.preventDefault();
    last.focus();
  } else if (
    !event.shiftKey &&
    (document.activeElement === last || !dialog.value.contains(document.activeElement))
  ) {
    event.preventDefault();
    first.focus();
  }
}
</script>

<template>
  <div v-if="show" class="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 p-4">
    <!-- eslint-disable vuejs-accessibility/no-static-element-interactions -- dialog handles Escape and traps keyboard focus -->
    <section
      ref="dialog"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="top-delete-title"
      aria-describedby="top-delete-description"
      tabindex="-1"
      class="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-rv-darkCard"
      @keydown="onKeydown"
    >
      <h2 id="top-delete-title" class="text-lg font-extrabold text-gray-900 dark:text-white">
        ¿Eliminar este top?
      </h2>
      <p id="top-delete-description" class="mt-2 text-sm text-gray-700 dark:text-gray-300">
        Se eliminará «{{ title }}» de la gestión. Esta acción no se puede deshacer.
      </p>
      <p v-if="error" role="alert" class="mt-3 text-sm text-red-700 dark:text-red-300">
        {{ error }}
      </p>
      <div class="mt-6 flex justify-end gap-3">
        <button
          type="button"
          data-initial-focus
          class="min-h-10 rounded-lg bg-gray-100 px-4 text-sm font-semibold text-gray-800 disabled:opacity-50 dark:bg-rv-darkSurface dark:text-gray-200"
          :disabled="pending"
          @click="emit('cancel')"
        >
          Cancelar</button
        ><button
          type="button"
          class="min-h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          :disabled="pending"
          @click="emit('confirm')"
        >
          {{ pending ? "Eliminando…" : "Eliminar top" }}
        </button>
      </div>
    </section>
  </div>
</template>
