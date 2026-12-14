<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import {
  getCurrentTopYear,
  getTopYearOptions,
  isSelectableTopYear,
} from "../../application/topYear";
import {
  isValidTopCalendarDate,
  validateTopCover,
  validateTopUrl,
} from "../../application/topValidation";
import type {
  AdministrativeTop,
  CreateTopInput,
  TopDiscProjection,
  UpdateTopInput,
} from "../../types/top";
import TopDiscPicker from "./TopDiscPicker.vue";

const props = withDefaults(
  defineProps<{
    mode: "create" | "edit";
    year: number;
    top?: AdministrativeTop | null;
    saving?: boolean;
    coverBusy?: boolean;
    coverError?: string;
    saveError?: string;
  }>(),
  { top: null, saving: false, coverBusy: false, coverError: "", saveError: "" }
);
const emit = defineEmits<{
  close: [];
  save: [input: CreateTopInput | UpdateTopInput];
  "upload-cover": [file: File];
  "remove-cover": [];
}>();
const form = reactive({
  title: props.top?.title ?? "",
  discId: props.top?.discId ?? "",
  editionYear: props.top?.editionYear ?? props.year,
  date: props.top?.date ?? "",
  articleUrl: props.top?.articleUrl ?? "",
  instagramUrl: props.top?.instagramUrl ?? "",
  isPublished: props.top?.isPublished ?? false,
});
const selectedDisc = ref<TopDiscProjection | null>(props.top?.disc ?? null);
const selectedFile = ref<File | null>(null);
const previewUrl = ref("");
const fileInput = ref<HTMLInputElement | null>(null);
const dialogRef = ref<HTMLElement | null>(null);
let previousFocus: HTMLElement | null = null;
const validation = reactive({ articleUrl: "", instagramUrl: "", general: "" });
const currentYear = computed(() => getCurrentTopYear());
const yearOptions = computed(() => getTopYearOptions());
const isEdit = computed(() => props.mode === "edit");
const publicStatusLabel = computed(() =>
  props.top?.status === "published" ? "Publicado" : "Programado"
);
const uploadError = computed(() => props.coverError || validation.general);
watch(
  () => props.top?.reelCoverUrl,
  (next, previous) => {
    if (next === previous) return;
    selectedFile.value = null;
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = "";
    if (fileInput.value) fileInput.value.value = "";
  }
);

function setDisc(id: string) {
  form.discId = id;
}
function setSelectedDisc(disc: TopDiscProjection) {
  selectedDisc.value = disc.id ? disc : null;
}
function onFileChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0] ?? null;
  selectedFile.value = null;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = "";
  validation.general = "";
  if (!file) return;
  const error = validateTopCover(file);
  if (error) {
    validation.general = error;
    return;
  }
  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
}
function uploadCover() {
  if (selectedFile.value && !props.coverBusy) emit("upload-cover", selectedFile.value);
}
function validateAndSave() {
  validation.articleUrl = validateTopUrl(form.articleUrl, "article") ?? "";
  validation.instagramUrl = validateTopUrl(form.instagramUrl, "instagram") ?? "";
  validation.general = "";
  if (!form.title.trim()) {
    validation.general = "Escribe el título del top.";
    return;
  }
  if (!form.discId) {
    validation.general = "Selecciona un disco.";
    return;
  }
  if (!isSelectableTopYear(form.editionYear)) {
    validation.general = `Selecciona un año de edición entre 2020 y ${currentYear.value}.`;
    return;
  }
  if (!isValidTopCalendarDate(form.date)) {
    validation.general = "Selecciona una fecha válida en formato día, mes y año.";
    return;
  }
  if (validation.articleUrl || validation.instagramUrl) return;

  if (props.mode === "create") {
    emit("save", {
      title: form.title.trim(),
      discId: form.discId,
      editionYear: form.editionYear,
      date: form.date,
    });
    return;
  }
  if (!props.top) return;
  const input: UpdateTopInput = {};
  if (form.title.trim() !== props.top.title) input.title = form.title.trim();
  if (form.discId !== props.top.discId) input.discId = form.discId;
  if (form.editionYear !== props.top.editionYear) input.editionYear = form.editionYear;
  if (form.date !== props.top.date) input.date = form.date;
  const article = form.articleUrl.trim() || null;
  const instagram = form.instagramUrl.trim() || null;
  if (article !== props.top.articleUrl) input.articleUrl = article;
  if (instagram !== props.top.instagramUrl) input.instagramUrl = instagram;
  if (form.isPublished !== props.top.isPublished) input.isPublished = form.isPublished;
  if (Object.keys(input).length) emit("save", input);
}

onBeforeUnmount(() => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
onMounted(async () => {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  await nextTick();
  dialogRef.value?.addEventListener("keydown", onDialogKeydown);
  dialogRef.value?.querySelector<HTMLElement>("[data-initial-focus]")?.focus();
});
onBeforeUnmount(() => {
  dialogRef.value?.removeEventListener("keydown", onDialogKeydown);
  previousFocus?.focus();
});
function onDialogKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    if (!props.saving && !props.coverBusy) emit("close");
    return;
  }
  if (event.key !== "Tab" || !dialogRef.value) return;
  const items = Array.from(
    dialogRef.value.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  );
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) {
    event.preventDefault();
    dialogRef.value.focus();
  } else if (
    event.shiftKey &&
    (document.activeElement === first || !dialogRef.value.contains(document.activeElement))
  ) {
    event.preventDefault();
    last.focus();
  } else if (
    !event.shiftKey &&
    (document.activeElement === last || !dialogRef.value.contains(document.activeElement))
  ) {
    event.preventDefault();
    first.focus();
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        class="absolute inset-0 h-full w-full cursor-default"
        :aria-label="`Cerrar ${isEdit ? 'edición' : 'creación'} de top`"
        @click="!saving && !coverBusy && emit('close')"
      ></button>
      <section
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="top-editor-title"
        tabindex="-1"
        class="relative z-10 my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-rv-darkCard sm:p-6"
      >
        <form class="grid gap-5" @submit.prevent="validateAndSave">
          <header class="flex items-start justify-between gap-3">
            <div>
              <h2 id="top-editor-title" class="text-xl font-extrabold text-rv-navy dark:text-white">
                {{ isEdit ? "Editar top" : "Crear top" }}
              </h2>
              <p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {{
                  isEdit
                    ? "Actualiza la información editorial del top."
                    : "Completa los datos principales de la edición."
                }}
              </p>
            </div>
            <button
              type="button"
              class="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-300 dark:hover:bg-white/10"
              :disabled="saving || coverBusy"
              aria-label="Cerrar"
              @click="emit('close')"
            >
              <i class="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </header>

          <fieldset class="grid gap-4" :disabled="saving">
            <legend class="text-sm font-bold text-gray-900 dark:text-white">
              Información principal
            </legend>
            <label
              for="top-title"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >Título<input
                id="top-title"
                v-model="form.title"
                data-initial-focus
                required
                autocomplete="off"
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
            /></label>
            <div class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200">
              <span>Disco asociado</span
              ><TopDiscPicker
                :model-value="form.discId"
                :selected-disc="selectedDisc"
                @update:model-value="setDisc"
                @select="setSelectedDisc"
              />
            </div>
            <label
              for="top-edition-year"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >Año de edición<select
                id="top-edition-year"
                v-model.number="form.editionYear"
                required
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
              >
                <option v-for="option in yearOptions" :key="option" :value="option">
                  {{ option }}
                </option></select
              ><span class="text-xs font-normal text-gray-600 dark:text-gray-300"
                >Año al que pertenece esta edición.</span
              ></label
            >
            <label
              for="top-date"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >Fecha prevista<input
                id="top-date"
                v-model="form.date"
                type="date"
                required
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
              /><span class="text-xs font-normal text-gray-600 dark:text-gray-300"
                >Fecha prevista o real de publicación; puede ser de otro año que la edición.</span
              ></label
            >
          </fieldset>

          <fieldset v-if="isEdit" class="grid gap-4" :disabled="saving || coverBusy">
            <legend class="text-sm font-bold text-gray-900 dark:text-white">
              Enlaces externos
            </legend>
            <label
              for="top-article-url"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >URL del artículo<input
                id="top-article-url"
                v-model="form.articleUrl"
                type="text"
                inputmode="url"
                maxlength="500"
                placeholder="https://riffvalley.es/..."
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
              /><span
                v-if="validation.articleUrl"
                role="alert"
                class="text-xs font-normal text-red-700 dark:text-red-300"
                >{{ validation.articleUrl }}</span
              ></label
            >
            <label
              for="top-instagram-url"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >URL de Instagram<input
                id="top-instagram-url"
                v-model="form.instagramUrl"
                type="text"
                inputmode="url"
                maxlength="500"
                placeholder="https://instagram.com/..."
                class="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm font-normal text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white"
              /><span
                v-if="validation.instagramUrl"
                role="alert"
                class="text-xs font-normal text-red-700 dark:text-red-300"
                >{{ validation.instagramUrl }}</span
              ></label
            >
          </fieldset>

          <fieldset v-if="isEdit && top" class="grid gap-3" :disabled="saving || coverBusy">
            <legend class="text-sm font-bold text-gray-900 dark:text-white">
              Portada del reel
            </legend>
            <p class="text-xs text-gray-600 dark:text-gray-300">
              Imagen independiente de la portada del disco. JPEG, PNG o WebP hasta 2 MiB. Se
              recomienda una proporción 9:16.
            </p>
            <div class="flex flex-wrap items-start gap-4">
              <div v-if="top.reelCoverUrl" class="grid gap-1">
                <span class="text-xs font-semibold text-gray-700 dark:text-gray-200"
                  >Portada actual</span
                ><img
                  :src="top.reelCoverUrl"
                  alt="Portada actual del reel"
                  class="max-h-56 w-auto max-w-36 rounded-lg border border-gray-200 object-contain dark:border-white/15"
                />
              </div>
              <div v-if="previewUrl" class="grid gap-1">
                <span class="text-xs font-semibold text-gray-700 dark:text-gray-200"
                  >Previsualización</span
                ><img
                  :src="previewUrl"
                  alt="Previsualización de la nueva portada del reel"
                  class="max-h-56 w-auto max-w-36 rounded-lg border border-gray-200 object-contain dark:border-white/15"
                />
              </div>
            </div>
            <label
              for="top-cover-file"
              class="grid gap-1.5 text-sm font-semibold text-gray-700 dark:text-gray-200"
              >Seleccionar imagen<input
                id="top-cover-file"
                ref="fileInput"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="block w-full text-sm font-normal text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:font-semibold dark:text-gray-200 dark:file:bg-rv-darkSurface"
                @change="onFileChange"
            /></label>
            <p v-if="uploadError" role="alert" class="text-sm text-red-700 dark:text-red-300">
              {{ uploadError }}
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                class="min-h-10 rounded-lg bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600"
                :disabled="!selectedFile || coverBusy || saving"
                @click="uploadCover"
              >
                {{
                  coverBusy ? "Subiendo…" : top.reelCoverUrl ? "Sustituir portada" : "Subir portada"
                }}
              </button>
              <button
                v-if="top.reelCoverUrl"
                type="button"
                class="min-h-10 rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-400/40 dark:text-red-300 dark:hover:bg-red-900/20"
                :disabled="coverBusy || saving"
                @click="emit('remove-cover')"
              >
                {{ coverBusy ? "Actualizando…" : "Eliminar portada" }}
              </button>
            </div>
          </fieldset>

          <fieldset v-if="isEdit && top" class="grid gap-3" :disabled="saving || coverBusy">
            <legend class="text-sm font-bold text-gray-900 dark:text-white">Publicación</legend>
            <label
              for="top-internal-confirmation"
              class="flex items-start gap-3 rounded-xl border border-gray-200 p-3 text-sm dark:border-white/15"
              ><input
                id="top-internal-confirmation"
                v-model="form.isPublished"
                type="checkbox"
                class="mt-1 h-4 w-4 accent-rv-purple"
              /><span
                ><span class="block font-semibold text-gray-900 dark:text-white"
                  >Confirmación interna</span
                ><span class="block text-xs font-normal text-gray-600 dark:text-gray-300"
                  >La confirmación interna no modifica la fecha de publicación automática.</span
                ><span
                  class="mt-2 inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                  >Estado público: {{ publicStatusLabel }}</span
                ></span
              ></label
            >
          </fieldset>

          <p
            v-if="validation.general || saveError"
            role="alert"
            class="text-sm text-red-700 dark:text-red-300"
          >
            {{ validation.general || saveError }}
          </p>
          <footer
            class="flex flex-col-reverse justify-end gap-2 border-t border-gray-200 pt-4 dark:border-white/10 sm:flex-row"
          >
            <button
              type="button"
              class="min-h-11 rounded-xl border border-gray-300 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-white/15 dark:text-gray-200 dark:hover:bg-white/5"
              :disabled="saving || coverBusy"
              @click="emit('close')"
            >
              Cerrar</button
            ><button
              type="submit"
              class="min-h-11 rounded-xl bg-rv-purple px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rv-pink dark:hover:bg-pink-600"
              :disabled="saving || coverBusy"
            >
              {{ saving ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear top" }}
            </button>
          </footer>
        </form>
      </section>
    </div>
  </Teleport>
</template>
