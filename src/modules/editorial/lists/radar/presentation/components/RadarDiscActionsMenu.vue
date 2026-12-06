<template>
  <div ref="root" class="radar-disc-actions">
    <button
      ref="trigger"
      type="button"
      class="radar-disc-actions__trigger inline-flex h-11 w-11 flex-none items-center justify-center rounded-[0.6rem] border border-gray-200 bg-gray-50 text-gray-600 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:border-white/10 dark:bg-white/5 dark:text-gray-200 dark:hover:border-rv-pink/50 dark:hover:bg-rv-pink/10 dark:hover:text-pink-300 dark:focus-visible:outline-pink-300"
      :aria-label="`Más acciones para ${artistName} - ${discName}`"
      :aria-expanded="isOpen"
      title="Más acciones"
      @click="toggleMenu"
      @dragstart.stop.prevent
      @focusout="handleFocusout"
      @keydown.esc.stop.prevent="handleKeydown"
    >
      <i class="fa-solid fa-ellipsis-vertical" aria-hidden="true"></i>
    </button>

    <div
      v-if="isOpen"
      class="absolute bottom-[calc(100%_+_0.4rem)] right-0 z-30 grid w-max min-w-[13rem] gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-rv-darkSurface"
      role="group"
      aria-label="Acciones del disco"
    >
      <button
        type="button"
        class="flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-800 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 dark:text-gray-100 dark:hover:bg-white/10 dark:hover:text-pink-300 dark:focus-visible:outline-pink-300"
        @click="copyArtistAndDisc"
        @dragstart.stop.prevent
        @focusout="handleFocusout"
        @keydown.esc.stop.prevent="handleKeydown"
      >
        <i class="fa-regular fa-copy" aria-hidden="true"></i>
        <span>Copiar artista - álbum</span>
      </button>
      <button
        type="button"
        class="flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-gray-800 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-100 dark:hover:bg-white/10 dark:hover:text-pink-300 dark:focus-visible:outline-pink-300"
        :disabled="!imageUrl"
        :title="imageUrl ? 'Descargar imagen' : 'Este disco no tiene imagen'"
        @click="downloadImage"
        @dragstart.stop.prevent
        @focusout="handleFocusout"
        @keydown.esc.stop.prevent="handleKeydown"
      >
        <i class="fa-solid fa-download" aria-hidden="true"></i>
        <span>Descargar imagen</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import SwalService from "@services/swal/SwalService";

const props = defineProps<{
  artistName: string;
  discName: string;
  imageUrl?: string | null;
}>();

const root = ref<HTMLDivElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const isOpen = ref(false);

function closeMenu(restoreFocus = false): void {
  isOpen.value = false;
  if (restoreFocus) trigger.value?.focus();
}

function toggleMenu(): void {
  isOpen.value = !isOpen.value;
}

function handleOutsidePointerDown(event: PointerEvent): void {
  if (event.target instanceof Node && !root.value?.contains(event.target)) closeMenu();
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape" || !isOpen.value) return;
  closeMenu(true);
}

function handleFocusout(event: FocusEvent): void {
  const nextTarget = event.relatedTarget;
  if (!(nextTarget instanceof Node) || !root.value?.contains(nextTarget)) closeMenu();
}

async function copyArtistAndDisc(): Promise<void> {
  closeMenu(true);

  try {
    await navigator.clipboard.writeText(`${props.artistName} - ${props.discName}`);
    void SwalService.success("Artista y álbum copiados");
  } catch {
    void SwalService.error("No se pudo copiar el nombre del disco");
  }
}

function imageFilename(contentType: string): string {
  const extensionByType: Record<string, string> = {
    "image/avif": "avif",
    "image/gif": "gif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/svg+xml": "svg",
    "image/webp": "webp",
  };
  const extension = extensionByType[contentType.split(";")[0]?.trim().toLowerCase() ?? ""] ?? "jpg";
  const basename = `${props.artistName} - ${props.discName}`
    .normalize("NFKC")
    .replace(/[<>:"/\\|?*]/g, "")
    .trim();

  return `${basename || "portada"}.${extension}`;
}

async function downloadImage(): Promise<void> {
  if (!props.imageUrl) return;
  closeMenu(true);

  try {
    const response = await fetch(props.imageUrl);
    if (!response.ok) throw new Error("Image request failed");

    const image = await response.blob();
    if (!image.type.startsWith("image/")) throw new Error("Response is not an image");

    const objectUrl = URL.createObjectURL(image);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = imageFilename(image.type);
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    void SwalService.success("Descarga iniciada");
  } catch {
    void SwalService.error("No se pudo descargar esta imagen desde su servidor de origen");
  }
}

onMounted(() => {
  document.addEventListener("pointerdown", handleOutsidePointerDown);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", handleOutsidePointerDown);
});
</script>

<style scoped>
.radar-disc-actions {
  position: relative;
  z-index: 20;
  width: 44px;
  min-width: 44px;
  height: 44px;
  flex: 0 0 44px;
}

@media (max-width: 359px) {
  .radar-disc-actions {
    width: 36px;
    min-width: 36px;
    height: 36px;
    flex-basis: 36px;
  }

  .radar-disc-actions__trigger {
    width: 36px;
    height: 36px;
    min-height: 36px;
    border-radius: 0.5rem;
  }
}
</style>
