<script setup lang="ts">
import { formatTopDate } from "../../application/topYear";
import type { AdministrativeTop } from "../../types/top";

defineProps<{ tops: AdministrativeTop[]; busy?: boolean }>();
const emit = defineEmits<{
  edit: [top: AdministrativeTop];
  remove: [top: AdministrativeTop];
  "toggle-confirmation": [top: AdministrativeTop];
}>();

function publicStatusLabel(status: AdministrativeTop["status"]): string {
  return status === "published" ? "Publicado" : "Programado";
}
</script>

<template>
  <div
    class="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-white/10 dark:bg-rv-darkCard"
    tabindex="0"
    aria-label="Tabla de Tops; desplázate horizontalmente para ver todas las columnas"
  >
    <table class="w-full min-w-[1024px] border-collapse text-left text-sm">
      <caption class="sr-only">
        Tops de la edición seleccionada, ordenados por fecha prevista de publicación.
      </caption>
      <thead
        class="bg-gray-50 text-xs uppercase tracking-wide text-gray-600 dark:bg-rv-darkSurface dark:text-gray-300"
      >
        <tr>
          <th scope="col" class="px-4 py-3 font-semibold">Top</th>
          <th scope="col" class="px-4 py-3 font-semibold">Disco y artista</th>
          <th scope="col" class="px-4 py-3 font-semibold">Fecha prevista</th>
          <th scope="col" class="px-4 py-3 font-semibold">Estado público</th>
          <th scope="col" class="px-4 py-3 font-semibold">Confirmación</th>
          <th scope="col" class="px-4 py-3 font-semibold">Acciones</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-gray-100 dark:divide-white/10">
        <tr v-for="top in tops" :key="top.id" class="align-middle">
          <td class="max-w-[18rem] px-4 py-3 font-semibold text-rv-navy dark:text-white">
            {{ top.title }}
          </td>
          <td class="px-4 py-3">
            <div class="flex min-w-56 items-center gap-3">
              <img
                v-if="top.disc.image"
                :src="top.disc.image"
                :alt="`Portada de ${top.disc.name}`"
                loading="lazy"
                class="h-12 w-12 shrink-0 rounded object-cover"
              />
              <span
                v-else
                role="img"
                :aria-label="`Sin portada para ${top.disc.name}`"
                class="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gray-100 text-gray-500 dark:bg-rv-darkSurface dark:text-gray-300"
              >
                <i class="fa-solid fa-compact-disc" aria-hidden="true"></i>
              </span>
              <span class="min-w-0">
                <span class="block truncate font-medium text-gray-900 dark:text-gray-100">{{
                  top.disc.name
                }}</span>
                <span class="block truncate text-xs text-gray-600 dark:text-gray-300">{{
                  top.disc.artistName
                }}</span>
              </span>
            </div>
          </td>
          <td class="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-200">
            {{ formatTopDate(top.date) }}
          </td>
          <td class="px-4 py-3">
            <span
              class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold"
              :class="
                top.status === 'published'
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'
                  : 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200'
              "
            >
              {{ publicStatusLabel(top.status) }}
            </span>
          </td>
          <td class="px-4 py-3">
            <button
              type="button"
              class="inline-flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:outline-rv-pink"
              :class="
                top.isPublished
                  ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/40 dark:text-green-300 dark:hover:bg-green-900/60'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/10 dark:text-gray-300 dark:hover:bg-white/20'
              "
              :aria-label="
                top.isPublished ? `Quitar confirmación de ${top.title}` : `Confirmar ${top.title}`
              "
              :aria-pressed="top.isPublished"
              :title="top.isPublished ? 'Quitar confirmación' : 'Marcar como confirmado'"
              :disabled="busy"
              @click="emit('toggle-confirmation', top)"
            >
              <i
                :class="top.isPublished ? 'fa-solid fa-check' : 'fa-solid fa-circle-question'"
                aria-hidden="true"
              ></i>
            </button>
          </td>
          <td class="whitespace-nowrap px-4 py-3">
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rv-purple hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple disabled:opacity-50 dark:text-rv-pink dark:hover:bg-white/10"
                :disabled="busy"
                :aria-label="`Editar ${top.title}`"
                :title="`Editar ${top.title}`"
                @click="emit('edit', top)"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-700 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/20"
                :disabled="busy"
                :aria-label="`Eliminar ${top.title}`"
                :title="`Eliminar ${top.title}`"
                @click="emit('remove', top)"
              >
                <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
