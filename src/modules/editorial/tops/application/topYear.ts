export const TOPS_FIRST_YEAR = 2020;
export const TOPS_TIME_ZONE = "Europe/Madrid";

export function getCurrentTopYear(now = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en", {
      year: "numeric",
      timeZone: TOPS_TIME_ZONE,
    }).format(now)
  );
}

export function getTopYearOptions(now = new Date()): number[] {
  return getTopYearOptionsForYear(getCurrentTopYear(now));
}

export function getTopYearOptionsForYear(currentYear: number): number[] {
  return Array.from(
    { length: currentYear - TOPS_FIRST_YEAR + 1 },
    (_, offset) => currentYear - offset
  );
}

export function isSelectableTopYear(year: number, now = new Date()): boolean {
  return Number.isInteger(year) && year >= TOPS_FIRST_YEAR && year <= getCurrentTopYear(now);
}

export function formatTopDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;

  const [, year, month, day] = match;
  const calendarDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    calendarDate.getUTCFullYear() !== Number(year) ||
    calendarDate.getUTCMonth() !== Number(month) - 1 ||
    calendarDate.getUTCDate() !== Number(day)
  ) {
    return date;
  }

  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(calendarDate);
}
