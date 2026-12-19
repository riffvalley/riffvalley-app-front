<template>
  <div class="p-4 md:p-6 max-w-5xl mx-auto min-h-screen dark:bg-rv-darkBg">

    <!-- Cabecera -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3">
      <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-rv-navy dark:text-white"><i class="fa-solid fa-flag mr-2"></i>Lanzamientos Nacionales</h1>
      <div class="flex items-center gap-2 flex-wrap">
        <span class="text-sm text-gray-400 dark:text-gray-500">{{ releases.length }} registros</span>
        <button
          @click="openBulk"
          class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors bg-white dark:bg-rv-darkCard text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/20 hover:border-rv-pink hover:text-rv-pink"
        >
          <i class="fas fa-upload text-xs"></i>
          Carga masiva
        </button>
        <button
          v-if="releases.length > 0"
          @click="copyFormatted"
          :class="copied
            ? 'bg-green-500 text-white'
            : 'bg-white dark:bg-rv-darkCard text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-white/20 hover:border-rv-blue hover:text-rv-blue'"
          class="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors"
        >
          <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" class="text-xs"></i>
          {{ copied ? 'Copiado' : 'Copiar lista' }}
        </button>
      </div>
    </div>

    <!-- Meses pendientes -->
    <div v-if="pendingMonths.length > 0" class="flex flex-wrap gap-2 mb-4">
      <span class="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide self-center">Pendientes:</span>
      <button
        v-for="m in pendingMonths"
        :key="m"
        @click="openPendingModal(m)"
        class="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors"
      >
        <i class="fas fa-clock text-[10px]"></i>
        {{ MONTHS.find(mo => mo.value === m)?.label }}
      </button>
    </div>

    <!-- Filtros -->
    <div class="flex flex-wrap gap-3 mb-6">
      <div>
        <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Mes</label>
        <select
          v-model="filters.month"
          @change="fetchReleases"
          class="border border-gray-200 dark:border-white/20 dark:bg-rv-darkCard dark:text-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-rv-blue"
        >
          <option :value="undefined">Todos</option>
          <option v-for="m in MONTHS" :key="m.value" :value="m.value">{{ m.label }}</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Año</label>
        <select
          v-model="filters.year"
          @change="fetchReleases"
          class="border border-gray-200 dark:border-white/20 dark:bg-rv-darkCard dark:text-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-rv-blue"
        >
          <option :value="undefined">Todos</option>
          <option v-for="y in YEARS" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-center py-12 text-gray-400">Cargando...</div>

    <!-- Vacío -->
    <div v-else-if="releases.length === 0"
      class="text-center py-12 text-gray-400 dark:text-gray-500 bg-white dark:bg-rv-darkCard rounded-2xl shadow-rv dark:shadow-none dark:border dark:border-white/10">
      <i class="fas fa-inbox text-3xl mb-3 block text-gray-300 dark:text-gray-600"></i>
      No hay lanzamientos para los filtros seleccionados.
    </div>

    <!-- Secciones por día -->
    <div v-else class="space-y-5">
      <div v-for="group in byDay" :key="group.day">
        <p class="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">{{ group.label }}</p>
        <ul class="space-y-1.5">
          <li
            v-for="release in group.releases"
            :key="release.id"
            class="bg-white dark:bg-rv-darkCard rounded-xl shadow-rv dark:shadow-none dark:border dark:border-white/10 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2 flex-wrap">
                <span class="text-gray-400 dark:text-gray-500 font-normal">[{{ release.genre }}]</span>
                <span class="truncate">{{ release.artistName }} — {{ release.discName }}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0" :class="discTypeClass(release.discType)">
                  {{ discTypeLabel(release.discType) }}
                </span>
              </p>
              <div class="flex items-center gap-3 mt-0.5">
                <span class="text-xs text-gray-400 dark:text-gray-500"><i class="far fa-calendar mr-1"></i>{{ formatDate(release.releaseDay) }}</span>
                <span v-if="release.publishAt" class="text-xs text-yellow-600 dark:text-yellow-500 font-medium">
                  <i class="fas fa-clock mr-1"></i>Publica el {{ formatDate(release.publishAt) }}
                </span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap sm:flex-nowrap sm:flex-shrink-0">
              <!-- Enlace -->
              <a v-if="release.link" :href="release.link" target="_blank" :title="release.link"
                class="w-7 h-7 flex items-center justify-center rounded-full transition-colors"
                :class="linkClass(release.link)">
                <i :class="linkIcon(release.link)" class="text-sm"></i>
              </a>
              <!-- Vincular disco (solo album/ep) -->
              <button
                v-if="release.discType !== 'single'"
                @click="openLinkDisc(release)"
                :title="release.disc ? 'Disco vinculado — click para cambiar' : (release.suggestedDisc ? 'Hay una sugerencia disponible' : 'Vincular disco')"
                :class="release.disc
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40'
                  : release.suggestedDisc
                    ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-500 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40'
                    : 'bg-gray-50 dark:bg-rv-darkSurface text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-rv-darkBg'"
                class="w-7 h-7 flex items-center justify-center rounded-full transition-colors"
              >
                <i class="fas fa-link text-xs"></i>
              </button>
              <!-- Toggle aprobado -->
              <button
                @click="toggleApproved(release)"
                :title="release.approved ? 'Aprobado — click para desaprobar' : 'No aprobado — click para aprobar'"
                :class="release.approved
                  ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/40'
                  : 'bg-gray-100 dark:bg-rv-darkSurface text-gray-400 dark:text-gray-500 hover:bg-gray-200 dark:hover:bg-rv-darkBg'"
                class="flex items-center gap-1.5 px-2.5 h-7 rounded-full text-xs font-semibold transition-colors"
              >
                <i :class="release.approved ? 'fas fa-check-circle' : 'fas fa-circle'" class="text-xs"></i>
                {{ release.approved ? 'Aprobado' : 'Pendiente' }}
              </button>
              <button @click="openEdit(release)" title="Editar"
                class="w-7 h-7 flex items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors">
                <i class="fas fa-pen text-xs"></i>
              </button>
              <button @click="handleDelete(release)" title="Eliminar"
                class="w-7 h-7 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                <i class="fas fa-trash text-xs"></i>
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Modal editar -->
    <div
      v-if="editingRelease"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      @click.self="editingRelease = null"
    >
      <div class="bg-white dark:bg-rv-darkCard rounded-2xl shadow-xl w-full max-w-lg p-6">
        <h2 class="text-xl font-bold mb-5 dark:text-white">Editar lanzamiento</h2>
        <div class="space-y-4">

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Artista</label>
              <input v-model="editForm.artistName" type="text"
                class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Disco</label>
              <input v-model="editForm.discName" type="text"
                class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Tipo</label>
            <div class="flex gap-2">
              <button
                v-for="type in DISC_TYPES"
                :key="type.value"
                type="button"
                @click="editForm.discType = type.value"
                :class="editForm.discType === type.value
                  ? 'bg-rv-navy text-white border-rv-navy'
                  : 'bg-white dark:bg-rv-darkSurface text-gray-500 dark:text-gray-400 border-gray-200 dark:border-white/20 hover:border-rv-navy dark:hover:border-white/40'"
                class="flex-1 py-2 rounded-xl border text-sm font-medium transition-colors"
              >
                {{ type.label }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Género</label>
            <input v-model="editForm.genre" type="text"
              class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Fecha de lanzamiento</label>
            <input v-model="editForm.releaseDay" type="date" min="2026-01-01"
              class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink dark:[color-scheme:dark]" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
              Fecha en la que lo podemos publicar
            </label>
            <p class="text-xs text-gray-400 dark:text-gray-500 mb-2">Dejalo en blanco si es posible publicarlo ya.</p>
            <input v-model="editForm.publishAt" type="date"
              class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink dark:[color-scheme:dark]" />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Enlace</label>
            <input v-model="editForm.link" type="url" placeholder="https://..."
              class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink" />
          </div>

          <div>
            <label for="national-release-image" class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Imagen (URL)</label>
            <input id="national-release-image" v-model="editForm.image" type="url" placeholder="https://..."
              class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rv-pink" />
            <p class="text-xs text-gray-400 dark:text-gray-500 mt-1">Dejalo en blanco para quitar la imagen.</p>
            <img v-if="editForm.image.trim()" :src="editForm.image" alt="Vista previa de la imagen del lanzamiento"
              class="mt-2 h-20 w-20 rounded-lg border border-gray-200 dark:border-white/10 object-cover"
              @error="editForm.image = ''" />
          </div>

        </div>

        <div class="flex justify-end gap-2 mt-6">
          <button
            @click="editingRelease = null"
            class="px-4 py-2 rounded-xl text-sm font-medium bg-white dark:bg-transparent text-gray-700 dark:text-gray-400 border border-gray-300 dark:border-white/20 hover:bg-gray-50 dark:hover:bg-rv-darkSurface transition-colors"
          >
            Cancelar
          </button>
          <button
            @click="handleSaveEdit"
            :disabled="saving"
            class="px-5 py-2 rounded-xl text-sm font-bold bg-rv-navy text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <span v-if="saving">Guardando...</span>
            <span v-else>Guardar</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal pendientes por mes -->
    <div
      v-if="pendingModal.show"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      @click.self="pendingModal.show = false"
    >
      <div class="bg-white dark:bg-rv-darkCard rounded-2xl shadow-xl w-full max-w-2xl p-6 flex flex-col max-h-[80vh]">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-bold dark:text-white">
            Pendientes — {{ MONTHS.find(m => m.value === pendingModal.month)?.label }}
          </h2>
          <button @click="pendingModal.show = false" class="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <div v-if="pendingModal.loading" class="text-center py-8 text-gray-400">Cargando...</div>
        <div v-else-if="pendingModal.releases.length === 0" class="text-center py-8 text-gray-400 dark:text-gray-500">
          No hay lanzamientos pendientes.
        </div>
        <div v-else class="space-y-5 overflow-y-auto flex-1">
          <div v-for="group in pendingByDay" :key="group.day">
            <p class="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">{{ group.label }}</p>
            <ul class="space-y-1.5">
              <li
                v-for="release in group.releases"
                :key="release.id"
                class="bg-white dark:bg-rv-darkSurface rounded-xl shadow-rv dark:shadow-none dark:border dark:border-white/10 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
              >
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2 flex-wrap">
                    <span class="text-gray-400 dark:text-gray-500 font-normal">[{{ release.genre }}]</span>
                    <span class="truncate">{{ release.artistName }} — {{ release.discName }}</span>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0" :class="discTypeClass(release.discType)">
                      {{ discTypeLabel(release.discType) }}
                    </span>
                  </p>
                  <div class="flex items-center gap-3 mt-0.5">
                    <span class="text-xs text-gray-400 dark:text-gray-500"><i class="far fa-calendar mr-1"></i>{{ formatDate(release.releaseDay) }}</span>
                    <span v-if="release.publishAt" class="text-xs text-yellow-600 dark:text-yellow-500 font-medium">
                      <i class="fas fa-clock mr-1"></i>Publica el {{ formatDate(release.publishAt) }}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap sm:flex-nowrap sm:flex-shrink-0">
                  <a v-if="release.link" :href="release.link" target="_blank" :title="release.link"
                    class="w-7 h-7 flex items-center justify-center rounded-full transition-colors"
                    :class="linkClass(release.link)">
                    <i :class="linkIcon(release.link)" class="text-sm"></i>
                  </a>
                  <button
                    @click="toggleApproved(release)"
                    :title="release.approved ? 'Aprobado — click para desaprobar' : 'No aprobado — click para aprobar'"
                    :class="release.approved
                      ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/40'
                      : 'bg-gray-100 dark:bg-rv-darkCard text-gray-400 dark:text-gray-500 hover:bg-gray-200 dark:hover:bg-rv-darkBg'"
                    class="flex items-center gap-1.5 px-2.5 h-7 rounded-full text-xs font-semibold transition-colors"
                  >
                    <i :class="release.approved ? 'fas fa-check-circle' : 'fas fa-circle'" class="text-xs"></i>
                    {{ release.approved ? 'Aprobado' : 'Pendiente' }}
                  </button>
                  <button @click="openEdit(release)" title="Editar"
                    class="w-7 h-7 flex items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors">
                    <i class="fas fa-pen text-xs"></i>
                  </button>
                  <button @click="handleDelete(release)" title="Eliminar"
                    class="w-7 h-7 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                    <i class="fas fa-trash text-xs"></i>
                  </button>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal carga masiva -->
    <div
      v-if="showBulk"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      @click.self="showBulk = false"
    >
      <div class="bg-white dark:bg-rv-darkCard rounded-2xl shadow-xl w-full max-w-2xl p-6 flex flex-col max-h-[90vh]">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-lg font-bold dark:text-white">Carga masiva</h2>
          <button @click="showBulk = false" class="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
            <i class="fas fa-xmark"></i>
          </button>
        </div>

        <p class="text-xs text-gray-400 dark:text-gray-500 mb-2 font-mono bg-gray-50 dark:bg-rv-darkSurface rounded-lg px-3 py-2 leading-relaxed">
          Fecha [género] banda - título (single/ep/disco) enlace<br/>
          <span class="text-gray-300 dark:text-gray-600">Ej: 2026-03-10 [Rock nacional] Babasónicos - Tema A (single) https://...</span>
        </p>

        <textarea
          v-model="bulkText"
          rows="12"
          placeholder="2026-03-10 [Rock nacional] Babasónicos - Tema A (single)&#10;2026-03-15 [Metal] Metallica - Black Album (disco) https://spotify.com/..."
          class="w-full border border-gray-200 dark:border-white/20 dark:bg-rv-darkSurface dark:text-gray-200 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-rv-pink resize-none flex-1"
          spellcheck="false"
        ></textarea>

        <!-- Preview parseado -->
        <div v-if="bulkParsed.length > 0" class="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
          <i class="fas fa-check-circle text-green-500"></i>
          {{ bulkParsed.length }} línea{{ bulkParsed.length !== 1 ? 's' : '' }} válida{{ bulkParsed.length !== 1 ? 's' : '' }}
          <span v-if="bulkParseErrors.length > 0" class="text-yellow-500 ml-2">
            · {{ bulkParseErrors.length }} con error
          </span>
        </div>
        <ul v-if="bulkParseErrors.length > 0" class="mt-1 space-y-0.5 max-h-20 overflow-auto">
          <li v-for="e in bulkParseErrors" :key="e" class="text-xs text-red-400 font-mono">{{ e }}</li>
        </ul>

        <div class="mt-3 flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-white/10">
          <p v-if="bulkError" class="text-red-500 text-xs flex-1">{{ bulkError }}</p>
          <button @click="showBulk = false"
            class="px-4 py-2 rounded-xl text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-rv-darkSurface transition-colors">
            Cancelar
          </button>
          <button @click="handleBulkSubmit" :disabled="bulkSaving || bulkParsed.length === 0"
            class="px-5 py-2 rounded-xl text-sm font-bold bg-rv-navy text-white hover:opacity-90 disabled:opacity-50 transition-opacity">
            <span v-if="bulkSaving">Enviando...</span>
            <span v-else>Enviar {{ bulkParsed.length }} {{ bulkParsed.length === 1 ? 'lanzamiento' : 'lanzamientos' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal vincular disco -->
    <LinkDiscModal
      v-if="linkingRelease"
      :release="linkingRelease"
      @close="linkingRelease = null"
      @linked="onLinked"
    />

  </div>
</template>

<script lang="ts">
import { defineComponent, ref, reactive, computed, onMounted } from 'vue';
import {
  getNationalReleases,
  updateNationalRelease,
  deleteNationalRelease,
  createNationalReleaseBulk,
  type NationalRelease,
  type UpdateNationalReleaseDto,
  type DiscType,
} from '@services/national-releases/nationalReleases';
import SwalService from '@services/swal/SwalService';
import LinkDiscModal from './components/LinkDiscModal.vue';

const DISC_TYPES: { value: DiscType; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'ep', label: 'EP' },
  { value: 'album', label: 'Álbum' },
];

const MONTHS = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const YEARS = [2025, 2026, 2027];

export default defineComponent({
  name: 'NationalReleasesAdmin',
  components: { LinkDiscModal },
  setup() {
    const releases = ref<NationalRelease[]>([]);
    const loading = ref(false);
    const copied = ref(false);

    const sections = [
      { title: 'Discos', type: 'album' as DiscType },
      { title: 'EPs', type: 'ep' as DiscType },
      { title: 'Singles', type: 'single' as DiscType },
    ];

    const byType = (type: DiscType) => releases.value.filter(r => r.discType === type);

    function groupByDay(list: NationalRelease[]) {
      const sorted = [...list].sort((a, b) => a.releaseDay.localeCompare(b.releaseDay));
      const groups: { day: string; label: string; releases: NationalRelease[] }[] = [];
      for (const release of sorted) {
        const existing = groups.find(g => g.day === release.releaseDay);
        if (existing) {
          existing.releases.push(release);
        } else {
          const label = new Date(release.releaseDay + 'T12:00:00').toLocaleDateString('es-ES', {
            weekday: 'long', day: 'numeric', month: 'long',
          });
          groups.push({ day: release.releaseDay, label, releases: [release] });
        }
      }
      return groups;
    }

    const byDay = computed(() => groupByDay(releases.value));
    const pendingByDay = computed(() => groupByDay(pendingModal.releases));

    const copyFormatted = async () => {
      const byType = (type: DiscType) =>
        releases.value
          .filter(r => r.discType === type)
          .map(r => `[${r.genre}] ${r.artistName} - ${r.discName}`)
          .join('\n');

      const sections = [
        { title: 'DISCOS', type: 'album' as DiscType },
        { title: 'EPS', type: 'ep' as DiscType },
        { title: 'SINGLES', type: 'single' as DiscType },
      ];

      const text = sections
        .map(s => `${s.title}\n${byType(s.type)}`)
        .join('\n\n');

      await navigator.clipboard.writeText(text);
      copied.value = true;
      setTimeout(() => { copied.value = false; }, 2000);
    };

    const now = new Date();
    const filters = reactive<{ month?: number; year?: number }>({
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    });

    const pendingMonths = ref<number[]>([]);

    const fetchReleases = async () => {
      loading.value = true;
      try {
        const params: { month?: number; year?: number } = {};
        if (filters.month !== undefined) params.month = filters.month;
        if (filters.year !== undefined) params.year = filters.year;
        const result = await getNationalReleases(params);
        releases.value = result.data;
        if (result.pendingMonths) pendingMonths.value = result.pendingMonths;
      } catch {
        SwalService.error('No se pudieron cargar los lanzamientos');
      } finally {
        loading.value = false;
      }
    };

    // --- Modal pendientes ---
    const pendingModal = reactive<{ show: boolean; month: number; loading: boolean; releases: NationalRelease[] }>({
      show: false, month: 0, loading: false, releases: [],
    });

    const openPendingModal = async (month: number) => {
      pendingModal.month = month;
      pendingModal.releases = [];
      pendingModal.loading = true;
      pendingModal.show = true;
      try {
        const result = await getNationalReleases({ month, year: filters.year, approved: false });
        pendingModal.releases = result.data;
      } catch {
        SwalService.error('No se pudieron cargar los pendientes');
      } finally {
        pendingModal.loading = false;
      }
    };

    // --- Editar ---
    const editingRelease = ref<NationalRelease | null>(null);
    const saving = ref(false);
    const editForm = reactive({
      artistName: '',
      discName: '',
      discType: 'album' as DiscType,
      genre: '',
      releaseDay: '',
      publishAt: '',
      link: '',
      image: '',
    });

    const openEdit = (release: NationalRelease) => {
      editingRelease.value = release;
      editForm.artistName = release.artistName;
      editForm.discName = release.discName;
      editForm.discType = release.discType;
      editForm.genre = release.genre;
      editForm.releaseDay = release.releaseDay;
      editForm.publishAt = release.publishAt ?? '';
      editForm.link = release.link ?? '';
      editForm.image = release.image ?? release.disc?.image ?? '';
    };

    const handleSaveEdit = async () => {
      if (!editingRelease.value) return;
      saving.value = true;
      try {
        const dto: UpdateNationalReleaseDto = {};
        if (editForm.artistName !== editingRelease.value.artistName) dto.artistName = editForm.artistName;
        if (editForm.discName !== editingRelease.value.discName) dto.discName = editForm.discName;
        if (editForm.discType !== editingRelease.value.discType) dto.discType = editForm.discType;
        if (editForm.genre !== editingRelease.value.genre) dto.genre = editForm.genre;
        if (editForm.releaseDay !== editingRelease.value.releaseDay) dto.releaseDay = editForm.releaseDay;
        const currentPublishAt = editingRelease.value.publishAt ?? '';
        if (editForm.publishAt !== currentPublishAt) dto.publishAt = editForm.publishAt || null;
        const currentLink = editingRelease.value.link ?? '';
        if (editForm.link !== currentLink) dto.link = editForm.link || null;
        const currentImage = editingRelease.value.image ?? editingRelease.value.disc?.image ?? '';
        const image = editForm.image.trim();
        if (image !== currentImage) dto.image = image || null;

        const updated = await updateNationalRelease(editingRelease.value.id, dto);
        const idx = releases.value.findIndex(r => r.id === updated.id);
        if (idx !== -1) releases.value[idx] = updated;
        editingRelease.value = null;
        SwalService.success('Lanzamiento actualizado');
      } catch (error: any) {
        SwalService.error(error.response?.data?.message || 'Error al guardar');
      } finally {
        saving.value = false;
      }
    };

    // --- Carga masiva ---
    const showBulk = ref(false);
    const bulkSaving = ref(false);
    const bulkError = ref('');
    const bulkText = ref('');

    const TYPE_MAP: Record<string, DiscType> = {
      single: 'single', ep: 'ep', disco: 'album', album: 'album',
    };

    const MONTH_MAP: Record<string, string> = {
      enero: '01', febrero: '02', marzo: '03', abril: '04',
      mayo: '05', junio: '06', julio: '07', agosto: '08',
      septiembre: '09', octubre: '10', noviembre: '11', diciembre: '12',
    };

    function parseDate(raw: string): string | null {
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
      const m = raw.match(/^(\d{1,2})\s+de\s+(\w+)$/i);
      if (m) {
        const month = MONTH_MAP[m[2].toLowerCase()];
        if (!month) return null;
        const year = new Date().getFullYear();
        return `${year}-${month}-${m[1].padStart(2, '0')}`;
      }
      return null;
    }

    const LINE_RE = /^(.+?)\s+\[([^\]]+)\]\s+(.+?)\s+[—–-]\s+(.+?)\s+\((single|ep|disco|album)\)(?:\s+(https?:\/\/\S+))?$/i;

    function parseLine(line: string) {
      const m = line.match(LINE_RE);
      if (!m) return null;
      const [, dateRaw, genre, artistName, discName, typeRaw, link] = m;
      const releaseDay = parseDate(dateRaw.trim());
      if (!releaseDay) return null;
      return {
        releaseDay,
        genre: genre.trim(),
        artistName: artistName.trim(),
        discName: discName.trim(),
        discType: TYPE_MAP[typeRaw.toLowerCase()],
        ...(link ? { link } : {}),
      };
    }

    const bulkParsed = computed(() =>
      bulkText.value.split('\n').map(l => l.trim()).filter(l => l.length > 0).flatMap(l => {
        const r = parseLine(l);
        return r ? [r] : [];
      })
    );

    const bulkParseErrors = computed(() =>
      bulkText.value.split('\n').map(l => l.trim()).filter(l => l.length > 0).filter(l => !parseLine(l))
    );

    const openBulk = () => {
      bulkText.value = '';
      bulkError.value = '';
      showBulk.value = true;
    };

    const handleBulkSubmit = async () => {
      bulkError.value = '';
      if (bulkParsed.value.length === 0) return;
      bulkSaving.value = true;
      try {
        const created = await createNationalReleaseBulk(bulkParsed.value as any);
        releases.value.push(...created);
        showBulk.value = false;
        SwalService.success(`${created.length} lanzamiento${created.length !== 1 ? 's' : ''} añadido${created.length !== 1 ? 's' : ''}`);
      } catch (error: any) {
        bulkError.value = error.response?.data?.message || 'Error al enviar';
      } finally {
        bulkSaving.value = false;
      }
    };

    // --- Aprobar ---
    const toggleApproved = async (release: NationalRelease) => {
      const newValue = !release.approved;
      release.approved = newValue;
      try {
        await updateNationalRelease(release.id, { approved: newValue });
        if (pendingModal.show && pendingModal.releases.every(r => r.approved)) {
          pendingMonths.value = pendingMonths.value.filter(m => m !== pendingModal.month);
          pendingModal.show = false;
        }
      } catch (error: any) {
        release.approved = !newValue;
        SwalService.error(error.response?.data?.message || 'Error al actualizar');
      }
    };

    // --- Vincular disco ---
    const linkingRelease = ref<NationalRelease | null>(null);

    const openLinkDisc = (release: NationalRelease) => {
      linkingRelease.value = release;
    };

    const onLinked = (updated: NationalRelease) => {
      const idx = releases.value.findIndex(r => r.id === updated.id);
      if (idx !== -1) releases.value[idx] = updated;
      linkingRelease.value = null;
    };

    // --- Eliminar ---
    const handleDelete = async (release: NationalRelease) => {
      const result = await SwalService.confirm(
        `¿Eliminar "${release.artistName} — ${release.discName}"?`,
        'Esta acción no se puede deshacer.',
        'Sí, eliminar',
        'Cancelar'
      );
      if (!result.isConfirmed) return;
      try {
        await deleteNationalRelease(release.id);
        releases.value = releases.value.filter(r => r.id !== release.id);
        SwalService.success('Lanzamiento eliminado');
      } catch (error: any) {
        SwalService.error(error.response?.data?.message || 'Error al eliminar');
      }
    };

    // --- Utilidades ---
    const formatDate = (dateStr: string) =>
      new Date(dateStr).toLocaleDateString('es-ES', {
        day: '2-digit', month: '2-digit', year: 'numeric',
      });

    const linkIcon = (url: string) => {
      if (url.includes('spotify.com')) return 'fa-brands fa-spotify';
      if (url.includes('youtube.com') || url.includes('youtu.be')) return 'fa-brands fa-youtube';
      if (url.includes('bandcamp.com')) return 'fa-brands fa-bandcamp';
      return 'fa-solid fa-link';
    };

    const linkClass = (url: string) => {
      if (url.includes('spotify.com')) return 'bg-green-50 dark:bg-green-900/20 text-[#1DB954] hover:bg-green-100 dark:hover:bg-green-900/40';
      if (url.includes('youtube.com') || url.includes('youtu.be')) return 'bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40';
      if (url.includes('bandcamp.com')) return 'bg-sky-50 dark:bg-sky-900/20 text-sky-500 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/40';
      return 'bg-gray-50 dark:bg-rv-darkSurface text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-rv-darkBg';
    };

    const discTypeLabel = (type: DiscType) =>
      ({ single: 'Single', ep: 'EP', album: 'Álbum' })[type];

    const discTypeClass = (type: DiscType) =>
      ({
        single: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
        ep: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
        album: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
      })[type];

    onMounted(() => {
      fetchReleases();
    });

    return {
      releases,
      loading,
      copied,
      copyFormatted,
      sections,
      byType,
      byDay,
      pendingByDay,
      filters,
      MONTHS,
      YEARS,
      DISC_TYPES,
      fetchReleases,
      pendingMonths,
      pendingModal,
      openPendingModal,
      editingRelease,
      editForm,
      saving,
      openEdit,
      handleSaveEdit,
      handleDelete,
      toggleApproved,
      showBulk,
      bulkText,
      bulkParsed,
      bulkParseErrors,
      bulkSaving,
      bulkError,
      openBulk,
      handleBulkSubmit,
      formatDate,
      linkIcon,
      linkClass,
      discTypeLabel,
      discTypeClass,
      linkingRelease,
      openLinkDisc,
      onLinked,
    };
  },
});
</script>
