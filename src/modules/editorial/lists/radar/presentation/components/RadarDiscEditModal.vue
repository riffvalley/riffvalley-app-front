<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        class="absolute inset-0 h-full w-full cursor-default"
        aria-label="Cerrar edición del disco"
        @click="emit('close')"
      ></button>

      <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -- dialog handles Escape and traps keyboard focus -->
      <section
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="radar-disc-edit-title"
        tabindex="-1"
        class="relative z-10 my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-rv-darkCard sm:p-6"
        @keydown="handleDialogKeydown"
      >
        <form @submit.prevent="submit">
          <header class="mb-5 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p
                class="text-xs font-semibold uppercase tracking-wide text-rv-purple dark:text-rv-pink"
              >
                {{ props.disc.artist.name }}
              </p>
              <h2
                id="radar-disc-edit-title"
                class="mt-1 text-lg font-bold text-rv-navy dark:text-white"
              >
                Editar disco
              </h2>
              <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Corrige los datos del catálogo que se muestran en este radar y en el calendario.
              </p>
            </div>
            <button
              type="button"
              class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:outline-pink-300"
              aria-label="Cerrar edición del disco"
              @click="emit('close')"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </header>

          <div class="grid gap-4">
            <label
              for="radar-disc-edit-name"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
            >
              Nombre del álbum
              <input
                id="radar-disc-edit-name"
                ref="nameInput"
                v-model="form.name"
                type="text"
                required
                maxlength="200"
                autocomplete="off"
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/30 dark:border-white/15 dark:bg-rv-darkSurface dark:text-white dark:focus-visible:border-rv-pink dark:focus-visible:ring-rv-pink/30"
              />
            </label>

            <div class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <span id="radar-disc-edit-genre-label">Género</span>
              <SearchableSelect
                :model-value="form.genreId"
                :options="genres"
                title="name"
                trackby="id"
                placeholder="Buscar género..."
                trigger-placeholder="Selecciona un género"
                all-label="Sin género"
                :max="200"
                :loading="genresLoading"
                aria-label="Género"
                class="w-full rounded-xl text-sm font-normal text-rv-navy dark:text-white"
                @update:model-value="setGenre"
              />
            </div>

            <label
              for="radar-disc-edit-date"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
            >
              Fecha de publicación
              <input
                id="radar-disc-edit-date"
                v-model="form.releaseDate"
                type="date"
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/30 dark:border-white/15 dark:bg-rv-darkSurface dark:text-white dark:focus-visible:border-rv-pink dark:focus-visible:ring-rv-pink/30"
              />
            </label>

            <label
              for="radar-disc-edit-image"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
            >
              URL de la portada
              <input
                id="radar-disc-edit-image"
                v-model="form.image"
                type="text"
                inputmode="url"
                autocomplete="url"
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/30 dark:border-white/15 dark:bg-rv-darkSurface dark:text-white dark:focus-visible:border-rv-pink dark:focus-visible:ring-rv-pink/30"
              />
            </label>

            <label
              for="radar-disc-edit-link"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
            >
              Enlace del álbum
              <input
                id="radar-disc-edit-link"
                v-model="form.link"
                type="text"
                inputmode="url"
                autocomplete="url"
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 outline-none focus-visible:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-500/30 dark:border-white/15 dark:bg-rv-darkSurface dark:text-white dark:focus-visible:border-rv-pink dark:focus-visible:ring-rv-pink/30"
              />
            </label>
          </div>

          <footer class="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
            <button
              type="button"
              class="min-h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5 dark:focus-visible:outline-pink-300"
              :disabled="saving"
              @click="emit('close')"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-rv-pink dark:hover:bg-pink-600 dark:focus-visible:outline-pink-300"
              :disabled="saving || !hasChanges"
            >
              <i v-if="saving" class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
              {{ saving ? "Guardando..." : "Guardar cambios" }}
            </button>
          </footer>
        </form>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import type { Genre } from "@services/genres/genres";
import SearchableSelect from "@components/SearchableSelect.vue";

export interface RadarDiscEditPayload {
  name?: string;
  genreId?: string;
  releaseDate?: string;
  image?: string;
  link?: string;
}

interface EditableDisc {
  name: string;
  image: string | null;
  releaseDate?: string;
  link?: string | null;
  genre?: { id?: string; name: string; color?: string | null } | null;
  artist: { name: string };
}

const props = defineProps<{
  disc: EditableDisc;
  genres: Genre[];
  genresLoading?: boolean;
  saving?: boolean;
}>();

const emit = defineEmits<{
  close: [];
  save: [payload: RadarDiscEditPayload];
}>();

const form = reactive({
  name: props.disc.name,
  genreId: props.disc.genre?.id ?? "",
  releaseDate: toDateInputValue(props.disc.releaseDate),
  image: props.disc.image ?? "",
  link: props.disc.link ?? "",
});
const dialogRef = ref<HTMLElement | null>(null);
const nameInput = ref<HTMLInputElement | null>(null);
const previousFocus =
  typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);

const hasChanges = computed(
  () =>
    form.name.trim() !== props.disc.name ||
    form.genreId !== (props.disc.genre?.id ?? "") ||
    form.releaseDate !== toDateInputValue(props.disc.releaseDate) ||
    form.image.trim() !== (props.disc.image ?? "") ||
    form.link.trim() !== (props.disc.link ?? "")
);

function toDateInputValue(value?: string): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setGenre(value: string | number): void {
  form.genreId = String(value ?? "");
}

function submit(): void {
  const payload: RadarDiscEditPayload = {};
  const name = form.name.trim();
  const image = form.image.trim();
  const link = form.link.trim();

  if (name !== props.disc.name) payload.name = name;
  if (form.genreId !== (props.disc.genre?.id ?? "")) payload.genreId = form.genreId;
  if (form.releaseDate !== toDateInputValue(props.disc.releaseDate)) {
    payload.releaseDate = form.releaseDate;
  }
  if (image !== (props.disc.image ?? "")) payload.image = image;
  if (link !== (props.disc.link ?? "")) payload.link = link;

  if (Object.keys(payload).length > 0) emit("save", payload);
}

function handleDialogKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
    return;
  }
  if (event.key !== "Tab") return;

  const focusable = dialogRef.value?.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (!focusable?.length) {
    event.preventDefault();
    dialogRef.value?.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(() => nameInput.value?.focus());
onBeforeUnmount(() => previousFocus?.focus());
</script>
