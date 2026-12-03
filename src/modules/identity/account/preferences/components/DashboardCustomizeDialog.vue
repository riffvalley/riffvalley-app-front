<script setup lang="ts">
import { nextTick, onUnmounted, ref, toRef, watch } from "vue";
import { usePageScrollLock } from "@/composables/usePageScrollLock";
import DashboardBuilder from "./DashboardBuilder.vue";

// Modal «Personalizar dashboard». Lo usan Ajustes y el propio Dashboard.
// Atrapa el foco dentro, se cierra con Escape o el fondo y devuelve el foco a quien lo abrió.
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ "update:open": [value: boolean] }>();

const dialog = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
let opener: HTMLElement | null = null;

usePageScrollLock(toRef(props, "open"));

function close(): void {
  emit("update:open", false);
}

function keepFocusInside(event: FocusEvent): void {
  if (dialog.value && !dialog.value.contains(event.target as Node)) closeButton.value?.focus();
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    close();
    return;
  }
  if (event.key !== "Tab" || !dialog.value) return;

  const focusable = dialog.value.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const first = focusable.item(0);
  const last = focusable.item(focusable.length - 1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
}

function stopListening(): void {
  document.removeEventListener("keydown", handleKeydown);
  document.removeEventListener("focusin", keepFocusInside);
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      document.addEventListener("keydown", handleKeydown);
      document.addEventListener("focusin", keepFocusInside);
      void nextTick(() => closeButton.value?.focus());
    } else {
      stopListening();
      opener?.focus();
      opener = null;
    }
  },
  { immediate: true }
);
onUnmounted(stopListening);
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
        <!-- Fondo -->
        <div
          role="presentation"
          aria-hidden="true"
          class="absolute inset-0 bg-black/50 backdrop-blur-sm"
          @click="close"
        ></div>

        <!-- Panel -->
        <div
          ref="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-dialog-title"
          tabindex="-1"
          class="relative z-10 w-full sm:max-w-5xl bg-white dark:bg-rv-darkCard rounded-2xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        >
          <!-- Cabecera -->
          <div
            class="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-white/10 shrink-0"
          >
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-sliders text-rv-pink" aria-hidden="true"></i>
              <h2
                id="dashboard-dialog-title"
                class="text-lg font-extrabold tracking-tight text-gray-900 dark:text-white"
              >
                Personalizar dashboard
              </h2>
            </div>
            <button
              ref="closeButton"
              type="button"
              aria-label="Cerrar personalizar dashboard"
              data-test="dashboard-dialog-close"
              class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-0 p-0 bg-gray-100 text-gray-600 hover:bg-rv-pink hover:text-white dark:bg-white/10 dark:text-gray-200 dark:hover:bg-rv-pink dark:hover:text-white transition-colors duration-150 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-pink"
              @click="close"
            >
              <i class="fa-solid fa-xmark text-sm" aria-hidden="true"></i>
            </button>
          </div>

          <!-- Contenido con scroll -->
          <div class="overflow-y-auto overflow-x-hidden flex-1 p-5">
            <DashboardBuilder />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-active .relative,
.modal-leave-active .relative {
  transition:
    transform 0.25s ease,
    opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .relative,
.modal-leave-to .relative {
  transform: translateY(20px);
  opacity: 0;
}
</style>
