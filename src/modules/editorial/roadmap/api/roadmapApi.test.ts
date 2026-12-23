import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "@services/api/api";
import {
  createRoadmapLabel,
  createRoadmapObjective,
  createRoadmapVersion,
  createRoadmapYear,
  deleteRoadmapLabel,
  deleteRoadmapObjective,
  deleteRoadmapVersion,
  deleteRoadmapYear,
  getRoadmap,
  getRoadmapLabel,
  getRoadmapLabels,
  getRoadmapObjective,
  getRoadmapObjectivesByVersion,
  getRoadmapVersion,
  getRoadmapVersionsByYear,
  getRoadmapYear,
  getRoadmapYears,
  moveRoadmapObjective,
  reorderRoadmapObjectives,
  updateRoadmapLabel,
  updateRoadmapObjective,
  updateRoadmapVersion,
  updateRoadmapYear,
} from "./roadmapApi";

vi.mock("@services/api/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe("Roadmap API", () => {
  beforeEach(() => {
    vi.mocked(api.get)
      .mockReset()
      .mockResolvedValue({ data: [] } as never);
    vi.mocked(api.post)
      .mockReset()
      .mockResolvedValue({ data: {} } as never);
    vi.mocked(api.patch)
      .mockReset()
      .mockResolvedValue({ data: {} } as never);
    vi.mocked(api.put)
      .mockReset()
      .mockResolvedValue({ data: [] } as never);
    vi.mocked(api.delete)
      .mockReset()
      .mockResolvedValue({} as never);
  });

  it("uses relative Roadmap reads and supports cancellation", async () => {
    const signal = new AbortController().signal;
    await getRoadmap(signal);
    expect(api.get).toHaveBeenLastCalledWith("/roadmap", { signal });
    await getRoadmapYears(signal);
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/years", { signal });
    await getRoadmapYear("year/1", signal);
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/years/year%2F1", { signal });
    await getRoadmapVersionsByYear("year-1");
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/years/year-1/versions", {
      signal: undefined,
    });
    await getRoadmapVersion("version-1");
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/versions/version-1", {
      signal: undefined,
    });
    await getRoadmapObjectivesByVersion("version-1");
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/versions/version-1/objectives", {
      signal: undefined,
    });
    await getRoadmapObjective("objective-1");
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/objectives/objective-1", {
      signal: undefined,
    });
    await getRoadmapLabels(signal);
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/labels", { signal });
    await getRoadmapLabel("label-1");
    expect(api.get).toHaveBeenLastCalledWith("/roadmap/labels/label-1", {
      signal: undefined,
    });
  });

  it("maps year, version and objective mutations to the backend contract", async () => {
    await createRoadmapYear({ year: 2026 });
    expect(api.post).toHaveBeenLastCalledWith("/roadmap/years", { year: 2026 });
    await updateRoadmapYear("year-1", { year: 2027 });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/years/year-1", { year: 2027 });
    await deleteRoadmapYear("year-1");
    expect(api.delete).toHaveBeenLastCalledWith("/roadmap/years/year-1");

    await createRoadmapVersion("year-1", { name: "v1.0", targetDate: "2027-03-15" });
    expect(api.post).toHaveBeenLastCalledWith("/roadmap/years/year-1/versions", {
      name: "v1.0",
      targetDate: "2027-03-15",
    });
    await updateRoadmapVersion("version-1", { targetDate: null });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/versions/version-1", { targetDate: null });
    await deleteRoadmapVersion("version-1");
    expect(api.delete).toHaveBeenLastCalledWith("/roadmap/versions/version-1");

    await createRoadmapObjective("version-1", {
      title: "Publicar",
      description: "Salida pública",
      labelId: null,
      completed: true,
    });
    expect(api.post).toHaveBeenLastCalledWith("/roadmap/versions/version-1/objectives", {
      title: "Publicar",
      description: "Salida pública",
      labelId: null,
      completed: true,
    });
    await updateRoadmapObjective("objective-1", { completed: false });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/objectives/objective-1", {
      completed: false,
    });
    await deleteRoadmapObjective("objective-1");
    expect(api.delete).toHaveBeenLastCalledWith("/roadmap/objectives/objective-1");
    await reorderRoadmapObjectives("version-1", { objectiveIds: ["objective-2", "objective-1"] });
    expect(api.put).toHaveBeenLastCalledWith("/roadmap/versions/version-1/objectives/reorder", {
      objectiveIds: ["objective-2", "objective-1"],
    });
    await moveRoadmapObjective("objective-1", { versionId: "version-2" });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/objectives/objective-1/move", {
      versionId: "version-2",
    });
    await moveRoadmapObjective("objective-1", { versionId: "version-2", order: 0 });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/objectives/objective-1/move", {
      versionId: "version-2",
      order: 0,
    });
  });

  it("maps label CRUD and returns response data", async () => {
    const label = { id: "label-1", name: "Plataforma", color: "#b0669f" };
    vi.mocked(api.post).mockResolvedValueOnce({ data: label } as never);
    await expect(createRoadmapLabel({ name: "Plataforma", color: "#b0669f" })).resolves.toEqual(
      label
    );
    expect(api.post).toHaveBeenLastCalledWith("/roadmap/labels", {
      name: "Plataforma",
      color: "#b0669f",
    });
    await updateRoadmapLabel("label-1", { name: "Producto", color: "#123456" });
    expect(api.patch).toHaveBeenLastCalledWith("/roadmap/labels/label-1", {
      name: "Producto",
      color: "#123456",
    });
    await deleteRoadmapLabel("label-1");
    expect(api.delete).toHaveBeenLastCalledWith("/roadmap/labels/label-1");
  });
});
