import { describe, expect, it } from "vitest";
import {
  MAX_TOP_IMAGE_BYTES,
  TOP_IMAGE_MIME_TYPES,
  isValidTopCalendarDate,
  validateTopCover,
  validateTopUrl,
} from "./topValidation";

describe("Tops form validation", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  it("accepts real calendar dates within the selected allowed year, including historical dates", () => {
    expect(isValidTopCalendarDate("2026-01-01", 2026, now)).toBe(true);
    expect(isValidTopCalendarDate("2026-12-31", 2026, now)).toBe(true);
    expect(isValidTopCalendarDate("2025-12-31", 2026, now)).toBe(false);
    expect(isValidTopCalendarDate("2026-02-31", 2026, now)).toBe(false);
    expect(isValidTopCalendarDate("2020-02-29", 2020, now)).toBe(true);
    expect(isValidTopCalendarDate("2019-12-31", 2019, now)).toBe(false);
    expect(isValidTopCalendarDate("2027-01-01", 2027, now)).toBe(false);
  });

  it.each([
    ["https://riffvalley.es/noticia", "article", null],
    ["http://www.riffvalley.es/noticia", "article", null],
    ["https://blog.riffvalley.es/noticia", "article", null],
    ["https://instagram.com/p/abc", "instagram", null],
    ["https://www.instagram.com/p/abc", "instagram", null],
    ["https://evilriffvalley.es/article", "article", "El enlace debe pertenecer a riffvalley.es."],
    [
      "https://editor:secret@riffvalley.es/article",
      "article",
      "El enlace no puede incluir credenciales.",
    ],
    ["ftp://riffvalley.es/a", "article", "El enlace debe usar HTTP o HTTPS."],
    ["https://example.com", "instagram", "El enlace debe pertenecer a instagram.com."],
    ["not a url", "article", "Introduce una URL válida."],
    ["", "article", null],
  ] as const)("validates %s for %s", (url, kind, expected) => {
    expect(validateTopUrl(url, kind)).toBe(expected);
  });

  it("enforces the real image MIME and size contract", () => {
    expect(TOP_IMAGE_MIME_TYPES).toEqual(["image/jpeg", "image/png", "image/webp"]);
    expect(validateTopCover(new File(["ok"], "cover.jpg", { type: "image/jpeg" }))).toBeNull();
    expect(validateTopCover(new File(["ok"], "cover.gif", { type: "image/gif" }))).toContain(
      "JPEG"
    );
    expect(
      validateTopCover(
        new File([new Uint8Array(MAX_TOP_IMAGE_BYTES + 1)], "big.png", { type: "image/png" })
      )
    ).toContain("2 MiB");
    expect(
      validateTopCover(
        new File([new Uint8Array(MAX_TOP_IMAGE_BYTES)], "max.webp", { type: "image/webp" })
      )
    ).toBeNull();
  });
});
