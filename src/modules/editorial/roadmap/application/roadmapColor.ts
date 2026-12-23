const SAFE_HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FALLBACK_PICKER_COLOR = "#b0669f";

/** Returns a color only when it can be safely used as a CSS hex color. */
export function safeRoadmapColor(value: string): string | null {
  const trimmed = value.trim();
  return SAFE_HEX_COLOR.test(trimmed) ? trimmed : null;
}

export function roadmapColorSwatchStyle(value: string): Record<string, string> {
  const safe = safeRoadmapColor(value);
  return { backgroundColor: safe ?? "#9ca3af" };
}

/** Converts a stored color to the six-digit format required by input[type=color]. */
export function roadmapColorPickerValue(value: string): string {
  const safe = safeRoadmapColor(value);
  if (!safe) return FALLBACK_PICKER_COLOR;
  if (safe.length === 4 || safe.length === 5) {
    return `#${safe[1]}${safe[1]}${safe[2]}${safe[2]}${safe[3]}${safe[3]}`;
  }
  return safe.slice(0, 7);
}
