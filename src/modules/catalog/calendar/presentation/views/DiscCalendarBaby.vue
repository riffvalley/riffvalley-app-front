<template>
  <div class="max-w-7xl mx-auto mt-10 sm:px-6 lg:px-8">
  <!-- Sentinel scroll-to-top -->
  <div ref="scrollSentinel" class="h-px w-full"></div>
<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-rv-navy dark:text-white mb-2 text-center">
  <i class="fa-solid fa-calendar-days mr-3"></i>Calendario
</h1>
<p class="text-center text-sm text-gray-500 dark:text-gray-400 mb-8">Todos los lanzamientos ordenados por fecha.</p>

    <!-- Filtros: buscador + año arriba, país + género abajo -->
    <CalendarFilters v-model:searchQuery="searchQuery" v-model:year="selectedYear" :yearOptions="yearOptions"
      v-model:country="selectedCountry" :countries="countries" v-model:genre="selectedGenre" :genres="genres" />

    <!-- Móvil: los 12 meses a la vista en una cuadrícula de 3 columnas; desde sm, centrados en varias líneas -->
    <div role="group" aria-label="Mes" class="grid grid-cols-3 gap-2 mb-6 mt-6 sm:flex sm:flex-wrap sm:justify-center">
      <button v-for="(month, index) in months" :key="index" type="button" :aria-pressed="selectedMonth === index" @click="selectMonth(index)"
        class="px-2 py-2 sm:px-4 rounded-full text-sm font-semibold whitespace-nowrap shadow-md
               transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] active:translate-y-0
               focus:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink focus-visible:ring-offset-2"
        :class="selectedMonth === index
          ? 'bg-rv-navy dark:bg-gray-200 text-white dark:text-rv-navy hover:opacity-80 hover:shadow-lg'
          : 'bg-gray-200 dark:bg-rv-darkSurface text-rv-navy dark:text-white hover:bg-rv-navy hover:text-white dark:hover:bg-gray-200 dark:hover:text-rv-navy hover:shadow-lg'">
        {{ month }}
      </button>
    </div>

    <!-- Lista de discos agrupados (resto del template) -->
    <div v-for="(group, index) in filteredGroupedDiscs" :key="group.releaseDate" class="mb-8">
      <!-- ... (resto del contenido del v-for, incluyendo el encabezado del grupo, el botón de toggle, etc.) ... -->
      <div class="group flex justify-between items-center gap-2 px-4 py-3 sm:px-5 rounded-2xl cursor-pointer
                  transition-all duration-200 shadow-sm border border-gray-100 dark:border-white/10
                  hover:-translate-y-0.5 hover:shadow-md"
           :class="groupState[index]
             ? 'bg-rv-navy dark:bg-gray-200 shadow-md -translate-y-0.5'
             : 'bg-white dark:bg-rv-darkSurface hover:bg-rv-navy dark:hover:bg-gray-200'"
           @click="toggleGroup(index)">

        <!-- Fecha + conteo -->
        <div class="flex items-center gap-2 min-w-0 sm:gap-3">
          <h3 class="text-base sm:text-lg font-bold transition-colors duration-200 truncate"
              :class="groupState[index] ? 'text-white dark:text-rv-navy' : 'text-rv-navy dark:text-white group-hover:text-white dark:group-hover:text-rv-navy'">
            {{ formatDate(group.releaseDate) }}
          </h3>
          <span class="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors"
                :class="groupState[index]
                  ? 'bg-white/20 text-white dark:bg-rv-navy/10 dark:text-rv-navy'
                  : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400 group-hover:bg-white/20 group-hover:text-white dark:group-hover:bg-rv-navy/10 dark:group-hover:text-rv-navy'">
            {{ group.discs.length }} disco{{ group.discs.length !== 1 ? 's' : '' }}
          </span>
        </div>

        <button type="button" :aria-expanded="!!groupState[index]"
                       :aria-label="`${groupState[index] ? 'Ocultar' : 'Mostrar'} discos del ${formatDate(group.releaseDate)}`"
                       class="shrink-0 w-8 h-8 p-0 rounded-full flex items-center justify-center
                       bg-rv-pink text-white transition-all focus:outline-none focus:ring-0 focus-visible:ring-2 focus-visible:ring-rv-pink focus-visible:ring-offset-2">
          <i class="fas fa-chevron-down text-xs transition-transform duration-200" aria-hidden="true"
             :class="groupState[index] ? 'rotate-180' : ''"></i>
        </button>
      </div>

      <!-- Contenido del grupo desplegable -->
      <transition name="fade-slide" mode="out-in">
        <div v-if="groupState[index]" class="mt-4">
          <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <li v-for="disc in group.discs" :key="disc.id">
              <DiscComponent :disc="disc" :genres="genres" :artistCountry="disc.artist?.country"
                @disc-deleted="removeDisc" @date-changed="handleDateChange" />
            </li>
          </ul>
        </div>
      </transition>
    </div>
  </div>

  <!-- Cargar más -->
  <div ref="loadMore" class="flex flex-col items-center justify-center gap-3 py-6">
    <i v-if="loading" class="fa-solid fa-compact-disc animate-spin text-rv-pink text-3xl"></i>
    <span v-if="loading" class="text-sm font-medium text-rv-navy dark:text-white">Cargando discos...</span>
  </div>

  <!-- Botón scroll-to-top -->
  <Transition name="scroll-top-fade">
    <button
      v-if="showScrollTop"
      @click="scrollToTop"
      class="fixed bottom-6 right-6 z-50 w-11 h-11 rounded-full bg-rv-pink hover:opacity-80 text-white shadow-lg flex items-center justify-center"
      title="Volver arriba" aria-label="Volver arriba"
    >
      <i class="fa-solid fa-chevron-up text-sm" aria-hidden="true"></i>
    </button>
  </Transition>
</template>

<script lang="ts">
import { defineComponent, ref, onMounted, onUnmounted, reactive, computed, nextTick, watch } from "vue";
import { getDiscsDated } from "@services/discs/discs";
import DiscComponentBaby from "../components/DiscComponentBaby.vue";
import { useCatalogStore } from "@stores/catalog/catalog";
import { MONTHS, getYearOptions } from "@helpers/dateConstants";
import CalendarFilters from "../components/CalendarFilters.vue";
import SwalService from "@services/swal/SwalService";
import {
  appendDatedDiscGroups,
  loadRemainingPages,
  useCalendarPagination,
} from "../../application/calendarPagination";
import { useCalendarLoadMoreObserver } from "../composables/useCalendarLoadMoreObserver";
import {
  formatCalendarDate as formatDate,
  scrollCalendarToTop,
  toggleCalendarGroup,
} from "../utils/calendarViewUtils";

export default defineComponent({
  components: { DiscComponent: DiscComponentBaby, CalendarFilters },
  name: "DiscsList",
  setup() {
    const groupedDiscs = ref<any[]>([]);
    const groupState = reactive<Record<number, boolean>>({});

    const months = MONTHS;
    const yearOptions = getYearOptions();

    const selectedMonth = ref(new Date().getMonth());
    const selectedYear = ref(new Date().getFullYear());

    // --- Filtros ---
    const searchQuery = ref("");
    const selectedGenre = ref("");
    const selectedCountry = ref("");

    const filteredGroupedDiscs = computed(() => {
      return groupedDiscs.value
        .map((group) => ({
          ...group,
          discs: group.discs.filter((disc) => {
            const matchesSearch =
              disc.name
                .toLowerCase()
                .includes(searchQuery.value.toLowerCase()) ||
              disc.artist.name
                .toLowerCase()
                .includes(searchQuery.value.toLowerCase());
            const matchesGenre =
              !selectedGenre.value || disc.genre?.id === selectedGenre.value;
            return matchesSearch && matchesGenre;
          }),
        }))
        .filter((group) => group.discs.length > 0);
    });

    let fetchGen = 0;
    // Generación cuyo mes se está cargando entero: mientras, no se piden páginas sueltas.
    let fillingMonth = 0;

    const fetchAllPagesForMonth = async (gen: number) => {
      pauseLoadMoreObserver();

      fillingMonth = gen;
      await loadRemainingPages(
        () => hasMore.value,
        () => gen === fetchGen,
        () => fetchDiscs(gen)
      );
      if (gen !== fetchGen) return;
      fillingMonth = 0;

      resumeLoadMoreObserver();
    };

    const selectMonth = async (monthIndex: number) => {
      const gen = ++fetchGen;

      selectedMonth.value = monthIndex;
      const year = selectedYear.value;
      const startDate = new Date(Date.UTC(year, monthIndex, 1)).toISOString();
      const endDate = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999).toISOString();

      groupedDiscs.value = [];
      resetPaginationForMonth();

      await fetchDiscsByDateRange(startDate, endDate, gen);
      if (gen !== fetchGen) return;
      await fetchAllPagesForMonth(gen);
    };

    const fetchDiscsByDateRange = async (
      startDate: string,
      endDate: string,
      gen: number
    ) => {
      loading.value = true;

      try {
        const response = await getDiscsDated(limit.value, offset.value, [
          startDate,
          endDate,
        ], selectedCountry.value || undefined);

        if (gen !== fetchGen) return;

        response.data.forEach((group, index) => {
          groupState[index] = false;
        });

        groupedDiscs.value = response.data;
        recordPage(response.totalItems);
      } catch (error) {
        SwalService.error('Error al cargar los discos');
      } finally {
        if (gen === fetchGen) loading.value = false;
      }
    };

    const toggleGroup = (index: number) => toggleCalendarGroup(groupState, index);

    const limit = ref(200);
    const {
      offset,
      hasMore,
      loading,
      beginPageLoad,
      recordPage,
      resetForMonth: resetPaginationForMonth,
      finishPageLoad,
    } = useCalendarPagination(limit.value);

    const loadMore = ref<HTMLDivElement | null>(null);
    const { pause: pauseLoadMoreObserver, resume: resumeLoadMoreObserver } =
      useCalendarLoadMoreObserver(loadMore, () => fetchDiscs());

    const catalogStore = useCatalogStore();

    // Devuelve true si la página llegó bien; false si no se pudo pedir, falló o ya no vale.
    const fetchDiscs = async (gen = fetchGen): Promise<boolean> => {
      if (!beginPageLoad()) return false;

      try {

        const year = selectedYear.value;
        const startDate = new Date(
          Date.UTC(year, selectedMonth.value, 1)
        ).toISOString();
        const endDate = new Date(
          year,
          selectedMonth.value + 1,
          0,
          23,
          59,
          59,
          999
        ).toISOString();


        const response = await getDiscsDated(limit.value, offset.value, [
          startDate,
          endDate,
        ], selectedCountry.value || undefined);

        if (gen !== fetchGen) return false; // resultado obsoleto: descartar

        response.data.forEach((newGroup: any) => {
          newGroup.discs.forEach((disc: any) => {
            disc.genreId = disc.genre?.id || "";
          });
        });

        appendDatedDiscGroups(groupedDiscs.value, response.data);
        recordPage(response.totalItems);
        return true;
      } catch (error) {
        if (gen === fetchGen) SwalService.error('Error al cargar los discos');
        return false;
      } finally {
        if (gen === fetchGen) {
          finishPageLoad();
          await nextTick();
          checkIfNeedsMore();
        }
      }
    };

    const checkIfNeedsMore = () => {
      if (!hasMore.value || loading.value || !loadMore.value || fillingMonth === fetchGen) return;
      const rect = loadMore.value.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        fetchDiscs();
      }
    };


    watch(selectedYear, () => {
      selectMonth(0); // Cargar enero al cambiar el año
    });

    watch(selectedCountry, () => {
      selectMonth(selectedMonth.value);
    });

    // --- Scroll to top ---
    const showScrollTop = ref(false);
    const scrollSentinel = ref<HTMLElement | null>(null);
    let sentinelObserver: IntersectionObserver | null = null;

    const scrollToTop = () => {
      scrollCalendarToTop(scrollSentinel.value);
    };

    onMounted(() => {
      selectMonth(new Date().getMonth());

      sentinelObserver = new IntersectionObserver(
        ([entry]) => { showScrollTop.value = !entry.isIntersecting; },
        { threshold: 0 }
      );
      if (scrollSentinel.value) sentinelObserver.observe(scrollSentinel.value);
    });

    onUnmounted(() => { sentinelObserver?.disconnect(); });

    return {
      groupedDiscs,
      groupState,
      genres: computed(() => catalogStore.genres),
      loadMore,
      loading,
      hasMore,
      toggleGroup,
      months,
      selectedMonth,
      selectMonth,
      formatDate,
      searchQuery,
      selectedGenre,
      selectedCountry,
      countries: computed(() => catalogStore.countries),
      filteredGroupedDiscs,
      yearOptions,
      selectedYear,
      showScrollTop,
      scrollToTop,
      scrollSentinel,
    };
  },
});
</script>

<style scoped>
.scroll-top-fade-enter-active,
.scroll-top-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.scroll-top-fade-enter-from,
.scroll-top-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

img {
  border-radius: 4px;
  object-fit: cover;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-15px);
}

.fade-slide-enter-to,
.fade-slide-leave-from {
  opacity: 1;
  transform: translateY(0);
}
</style>
