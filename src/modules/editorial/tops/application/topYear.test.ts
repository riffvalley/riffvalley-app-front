import { describe, expect, it } from "vitest";
import {
  TOPS_FIRST_YEAR,
  formatTopDate,
  getCurrentTopYear,
  getTopYearOptions,
  isSelectableTopYear,
} from "./topYear";

describe("Tops year selection", () => {
  it.each([
    ["2026-06-15T12:00:00.000Z", 2026],
    ["2026-12-31T22:59:00.000Z", 2026],
    ["2026-12-31T23:00:00.000Z", 2027],
  ])("uses the Europe/Madrid year for %s", (instant, expectedYear) => {
    expect(getCurrentTopYear(new Date(instant))).toBe(expectedYear);
  });

  it.each([
    ["2026-01-01T12:00:00.000Z", [2026, 2025, 2024, 2023, 2022, 2021, 2020]],
    ["2027-01-01T12:00:00.000Z", [2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020]],
    ["2028-01-01T12:00:00.000Z", [2028, 2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020]],
  ])("generates descending options through the current year for %s", (instant, expected) => {
    expect(getTopYearOptions(new Date(instant))).toEqual(expected);
  });

  it("keeps the first year inclusive and rejects years outside the allowed range", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    expect(TOPS_FIRST_YEAR).toBe(2020);
    expect(isSelectableTopYear(2020, now)).toBe(true);
    expect(isSelectableTopYear(2019, now)).toBe(false);
    expect(isSelectableTopYear(2027, now)).toBe(false);
    expect(isSelectableTopYear(2026, now)).toBe(true);
    expect(isSelectableTopYear(2026.5, now)).toBe(false);
  });
});

describe("Top calendar dates", () => {
  it("formats a calendar date without converting it through the browser timezone", () => {
    expect(formatTopDate("2026-01-01")).toBe("1 de enero de 2026");
    expect(formatTopDate("2026-12-31")).toBe("31 de diciembre de 2026");
  });

  it("leaves malformed dates visible without shifting them", () => {
    expect(formatTopDate("2026-02-31")).toBe("2026-02-31");
    expect(formatTopDate("fecha inválida")).toBe("fecha inválida");
  });
});
