import { getCurrentTopYear, isSelectableTopYear } from "./topYear";

export const MAX_TOP_IMAGE_BYTES = 2 * 1024 * 1024;
export const TOP_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function isValidTopCalendarDate(
  date: string,
  selectedYear: number,
  now = new Date()
): boolean {
  if (!isSelectableTopYear(selectedYear, now) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  return (
    value.getUTCFullYear() === year &&
    value.getUTCMonth() === month - 1 &&
    value.getUTCDate() === day &&
    year === selectedYear
  );
}

export function validateTopUrl(value: string, kind: "article" | "instagram"): string | null {
  const normalized = value.trim();
  if (!normalized) return null;
  if (normalized.length > 500) return "El enlace no puede superar los 500 caracteres.";
  let url: URL;
  try {
    url = new URL(normalized);
  } catch {
    return "Introduce una URL válida.";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:")
    return "El enlace debe usar HTTP o HTTPS.";
  if (url.username || url.password) return "El enlace no puede incluir credenciales.";
  const domain = kind === "article" ? "riffvalley.es" : "instagram.com";
  const hostname = url.hostname.toLowerCase();
  if (hostname !== domain && !hostname.endsWith(`.${domain}`)) {
    return kind === "article"
      ? "El enlace debe pertenecer a riffvalley.es."
      : "El enlace debe pertenecer a instagram.com.";
  }
  return null;
}

export function validateTopCover(file: File): string | null {
  if (!(TOP_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "El archivo debe ser JPEG, PNG o WebP.";
  }
  if (file.size > MAX_TOP_IMAGE_BYTES) return "La imagen no puede superar los 2 MiB.";
  return null;
}

export function topYearFallback(now = new Date()): number {
  return getCurrentTopYear(now);
}
