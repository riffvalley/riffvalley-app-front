<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useDiscListSuggestions } from "@/modules/catalog/discs";
import type { TopDiscProjection } from "../../types/top";

const props = defineProps<{ modelValue: string; selectedDisc?: TopDiscProjection | null }>();
const emit = defineEmits<{
  "update:modelValue": [id: string];
  select: [disc: TopDiscProjection];
}>();
const query = ref("");
const open = ref(false);
const activeIndex = ref(-1);
const root = ref<HTMLElement | null>(null);
const selected = ref<TopDiscProjection | null>(props.selectedDisc ?? null);
const { suggestions, isFetching, isDebouncing, error, retry } = useDiscListSuggestions(query, open);
const options = computed(() => suggestions.value?.discs ?? []);
watch(
  () => props.selectedDisc,
  (disc) => {
    selected.value = disc ?? null;
  }
);
watch(options, () => {
  activeIndex.value = -1;
});

function moveActive(offset: number) {
  if (!options.value.length) return;
  open.value = true;
  activeIndex.value =
    activeIndex.value < 0
      ? offset > 0
        ? 0
        : options.value.length - 1
      : (activeIndex.value + offset + options.value.length) % options.value.length;
}
function chooseActive() {
  const option = options.value[activeIndex.value];
  if (open.value && option) choose(option);
}
function optionId(id: string) {
  return `top-disc-option-${id}`;
}
function closeWhenOutside(event: Event) {
  if (root.value && event.target instanceof Node && !root.value.contains(event.target)) {
    open.value = false;
  }
}
onMounted(() => {
  document.addEventListener("pointerdown", closeWhenOutside);
  document.addEventListener("focusin", closeWhenOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", closeWhenOutside);
  document.removeEventListener("focusin", closeWhenOutside);
});

function choose(disc: (typeof options.value)[number]) {
  selected.value = {
    id: disc.id,
    name: disc.title,
    artistName: disc.artistName,
    image: disc.image,
  };
  emit("update:modelValue", disc.id);
  emit("select", selected.value);
  query.value = "";
  open.value = false;
}

function clear() {
  selected.value = null;
  emit("update:modelValue", "");
  emit("select", { id: "", name: "", artistName: "", image: null });
}
</script>

<template>
  <div ref="root" class="grid gap-2">
    <div
      v-if="selected && selected.id"
      class="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-white/15"
    >
      <img
        v-if="selected.image"
        :src="selected.image"
        :alt="`Portada de ${selected.name}`"
        class="h-12 w-12 rounded object-cover"
      />
      <span
        v-else
        class="flex h-12 w-12 items-center justify-center rounded bg-gray-100 text-gray-500 dark:bg-rv-darkSurface"
        aria-hidden="true"
        ><i class="fa-solid fa-compact-disc"
      /></span>
      <span class="min-w-0 flex-1"
        ><span class="block truncate text-sm font-semibold text-gray-900 dark:text-white">{{
          selected.name
        }}</span
        ><span class="block truncate text-xs text-gray-600 dark:text-gray-300">{{
          selected.artistName
        }}</span></span
      >
      <button
        type="button"
        class="rounded-lg px-3 py-2 text-sm font-semibold text-rv-purple hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:text-rv-pink dark:hover:bg-white/10"
        @click="clear"
      >
        Cambiar
      </button>
    </div>
    <div v-else class="relative">
      <label for="top-disc-search" class="grid gap-1.5"
        ><span class="sr-only">Buscar disco por título o artista</span
        ><input
          id="top-disc-search"
          v-model="query"
          type="search"
          autocomplete="off"
          role="combobox"
          aria-autocomplete="list"
          :aria-expanded="open"
          aria-controls="top-disc-options"
          :aria-activedescendant="
            open && activeIndex >= 0 && options[activeIndex]
              ? optionId(options[activeIndex].id)
              : undefined
          "
          placeholder="Busca por título o artista (2 caracteres mínimo)"
          class="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:border-white/15 dark:bg-rv-darkSurface dark:text-white dark:placeholder:text-gray-400"
          @focus="open = true"
          @input="open = true"
          @keydown.esc="open = false"
          @keydown.down.prevent="moveActive(1)"
          @keydown.up.prevent="moveActive(-1)"
          @keydown.enter.prevent.stop="chooseActive"
      /></label>
      <div
        v-if="open"
        class="absolute z-40 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl dark:border-white/15 dark:bg-rv-darkCard"
      >
        <p
          v-if="isDebouncing || isFetching"
          role="status"
          class="px-3 py-2 text-sm text-gray-600 dark:text-gray-300"
        >
          Buscando discos…
        </p>
        <div
          v-else-if="error"
          class="px-3 py-2 text-sm text-red-700 dark:text-red-300"
          role="alert"
        >
          <span>No se pudieron buscar discos.</span
          ><button type="button" class="ml-2 underline" @click="retry">Reintentar</button>
        </div>
        <p
          v-else-if="query.trim().length < 2"
          class="px-3 py-2 text-sm text-gray-600 dark:text-gray-300"
        >
          Escribe al menos dos caracteres.
        </p>
        <p
          v-else-if="options.length === 0"
          role="status"
          class="px-3 py-2 text-sm text-gray-600 dark:text-gray-300"
        >
          No se encontraron discos.
        </p>
        <ul
          v-else
          id="top-disc-options"
          role="listbox"
          aria-label="Discos encontrados"
          class="grid gap-1"
        >
          <li v-for="disc in options" :key="disc.id">
            <button
              type="button"
              role="option"
              :id="optionId(disc.id)"
              :aria-selected="disc.id === modelValue"
              :class="activeIndex === options.indexOf(disc) ? 'bg-gray-100 dark:bg-white/10' : ''"
              class="flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-purple dark:hover:bg-white/10"
              @click="choose(disc)"
            >
              <img
                v-if="disc.image"
                :src="disc.image"
                :alt="`Portada de ${disc.title}`"
                class="h-10 w-10 shrink-0 rounded object-cover"
              />
              <span
                v-else
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-gray-100 text-gray-500 dark:bg-rv-darkSurface"
                aria-hidden="true"
                ><i class="fa-solid fa-compact-disc"
              /></span>
              <span class="min-w-0"
                ><span class="block truncate text-sm font-semibold text-gray-900 dark:text-white">{{
                  disc.title
                }}</span
                ><span class="block truncate text-xs text-gray-600 dark:text-gray-300">{{
                  disc.artistName
                }}</span></span
              >
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
