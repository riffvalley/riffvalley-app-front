import type { TopDiscsPeriod } from "../../composables/useTopDiscsFilterCoordinator";

export interface TopDiscsShareFilters {
  period: TopDiscsPeriod;
  /** Texto de la opción elegida en el selector de rango («21-27 noviembre», «Noviembre (1-30)», «2026»…). */
  rangeLabel: string;
  year: number;
  countryName?: string;
  genreName?: string;
}

/** Describe en una línea los filtros activos, para la cabecera de la imagen compartida. */
export function topDiscsShareSubtitle(filters: TopDiscsShareFilters): string {
  const parts = [periodText(filters)];
  if (filters.countryName) parts.push(filters.countryName);
  if (filters.genreName) parts.push(filters.genreName);
  return parts.filter(Boolean).join(" · ");
}

function periodText({ period, rangeLabel, year }: TopDiscsShareFilters): string {
  if (period === "all") return "Todos los tiempos";
  if (period === "year") return `Año ${rangeLabel || year}`;
  if (period === "week") return rangeLabel ? `Semana ${rangeLabel} ${year}` : `Semana ${year}`;
  if (!rangeLabel) return `Mes ${year}`;
  if (rangeLabel === "30 días naturales") return "Últimos 30 días";
  // «Noviembre (1-30)» → «Noviembre 2026»
  return `${rangeLabel.replace(/\s*\(.*\)\s*$/, "")} ${year}`;
}
