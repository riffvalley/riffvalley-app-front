import { computed, onMounted, onUnmounted, shallowRef } from "vue";
import { getCurrentTopYear, getTopYearOptionsForYear } from "./topYear";

const YEAR_REFRESH_INTERVAL_MS = 60_000;

export function useTopYearFilter(now: () => Date = () => new Date()) {
  const currentYear = shallowRef(getCurrentTopYear(now()));
  const selectedYear = shallowRef(currentYear.value);
  const availableYears = computed(() => getTopYearOptionsForYear(currentYear.value));

  let intervalId: number | undefined;

  onMounted(() => {
    intervalId = window.setInterval(() => {
      const nextYear = getCurrentTopYear(now());
      if (nextYear === currentYear.value) return;

      const wasFollowingCurrentYear = selectedYear.value === currentYear.value;
      currentYear.value = nextYear;
      if (wasFollowingCurrentYear) selectedYear.value = nextYear;
    }, YEAR_REFRESH_INTERVAL_MS);
  });

  onUnmounted(() => {
    if (intervalId !== undefined) window.clearInterval(intervalId);
  });

  return { currentYear, selectedYear, availableYears };
}
