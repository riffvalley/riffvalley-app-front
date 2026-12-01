import { describe, expect, it } from "vitest";
import { topDiscsShareSubtitle } from "./topDiscsShareSubtitle";

describe("topDiscsShareSubtitle", () => {
  it("names the selected week with its year and the active catalog filters", () => {
    expect(
      topDiscsShareSubtitle({
        period: "week",
        rangeLabel: "21-27 noviembre",
        year: 2026,
        countryName: "España",
        genreName: "Death metal",
      })
    ).toBe("Semana 21-27 noviembre 2026 · España · Death metal");
  });

  it("drops the day range of a calendar month", () => {
    expect(topDiscsShareSubtitle({ period: "month", rangeLabel: "Noviembre (1-30)", year: 2026 })).toBe(
      "Noviembre 2026"
    );
  });

  it("describes the rolling month, the year and all time", () => {
    expect(topDiscsShareSubtitle({ period: "month", rangeLabel: "30 días naturales", year: 2026 })).toBe(
      "Últimos 30 días"
    );
    expect(topDiscsShareSubtitle({ period: "year", rangeLabel: "2025", year: 2026 })).toBe("Año 2025");
    expect(topDiscsShareSubtitle({ period: "all", rangeLabel: "", year: 2026, genreName: "Thrash" })).toBe(
      "Todos los tiempos · Thrash"
    );
  });
});
