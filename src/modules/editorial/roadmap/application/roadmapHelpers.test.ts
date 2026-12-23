import { describe, expect, it } from "vitest";
import type { RoadmapObjective } from "../types/roadmap";
import {
  getAdjacentOrderIndex,
  getReorderedObjectiveIds,
  moveOrderedItem,
} from "./roadmapOrdering";
import { roadmapColorPickerValue, roadmapColorSwatchStyle, safeRoadmapColor } from "./roadmapColor";
import { roadmapErrorMessage } from "./roadmapErrors";

function objective(id: string, order: number): RoadmapObjective {
  return {
    id,
    versionId: "version-1",
    title: id,
    description: "",
    labelId: null,
    order,
    label: null,
  };
}

describe("Roadmap ordering helpers", () => {
  it("computes adjacent positions without crossing list boundaries", () => {
    expect(getAdjacentOrderIndex(0, -1, 3)).toBeNull();
    expect(getAdjacentOrderIndex(0, 1, 3)).toBe(1);
    expect(getAdjacentOrderIndex(2, 1, 3)).toBeNull();
    expect(getAdjacentOrderIndex(2, -1, 3)).toBe(1);
  });

  it("moves items and preserves all IDs", () => {
    expect(moveOrderedItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveOrderedItem(["a", "b"], 5, 0)).toEqual(["a", "b"]);
    expect(getReorderedObjectiveIds([objective("a", 0), objective("b", 1)], 0, 1)).toEqual([
      "b",
      "a",
    ]);
    expect(getReorderedObjectiveIds([objective("a", 0)], 0, 1)).toBeNull();
  });
});

describe("Roadmap color helpers", () => {
  it("accepts only safe hex values for CSS rendering", () => {
    expect(safeRoadmapColor("#abc")).toBe("#abc");
    expect(safeRoadmapColor(" #AABBCCDD ")).toBe("#AABBCCDD");
    expect(safeRoadmapColor("pink")).toBeNull();
    expect(safeRoadmapColor("url(javascript:alert(1))")).toBeNull();
    expect(roadmapColorSwatchStyle("not-a-color")).toEqual({ backgroundColor: "#9ca3af" });
  });

  it("converts safe values to the color input format", () => {
    expect(roadmapColorPickerValue("#abc")).toBe("#aabbcc");
    expect(roadmapColorPickerValue("#aabbccdd")).toBe("#aabbcc");
    expect(roadmapColorPickerValue("invalid")).toBe("#b0669f");
  });
});

describe("Roadmap error messages", () => {
  it("maps HTTP and network failures to recoverable Spanish messages", () => {
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 401, data: {} } })
    ).toContain("sesión ha caducado");
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 403, data: {} } })
    ).toContain("no tiene permiso");
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 404, data: {} } })
    ).toContain("ya no existe");
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 409, data: {} } }, "year")
    ).toBe("Ya existe un año con ese valor.");
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 409, data: {} } }, "version")
    ).toContain("versión con ese nombre");
    expect(
      roadmapErrorMessage({ isAxiosError: true, response: { status: 409, data: {} } }, "label")
    ).toContain("etiqueta con ese nombre");
    expect(roadmapErrorMessage({ isAxiosError: true })).toContain("No se pudo conectar");
    expect(
      roadmapErrorMessage({
        isAxiosError: true,
        response: { status: 400, data: { message: ["Año inválido", "Fuera de rango"] } },
      })
    ).toBe("Año inválido Fuera de rango");
  });
});
