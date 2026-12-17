import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "@services/api/api";
import {
  createAwardEdition,
  createAwardGenre,
  deleteAwardEdition,
  deleteAwardGenre,
  getAwardEditions,
  getAwardEdition,
  getAwardGenre,
  getAwardGenres,
  replaceAwardEditionDiscs,
  updateAwardEdition,
  updateAwardGenre,
} from "./awardsApi";

vi.mock("@services/api/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe("Awards API", () => {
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
      .mockResolvedValue({ data: {} } as never);
    vi.mocked(api.delete)
      .mockReset()
      .mockResolvedValue({} as never);
  });

  it("uses the authenticated admin endpoints and supports cancellation", async () => {
    const signal = new AbortController().signal;
    await getAwardGenres(signal);
    expect(api.get).toHaveBeenLastCalledWith("/award-genres", { signal });
    await getAwardGenre("genre/1");
    expect(api.get).toHaveBeenLastCalledWith("/award-genres/genre%2F1", { signal: undefined });
    await getAwardEditions("genre-1");
    expect(api.get).toHaveBeenLastCalledWith("/award-genres/genre-1/editions", {
      signal: undefined,
    });
    await getAwardEdition("genre-1", "edition-1");
    expect(api.get).toHaveBeenLastCalledWith("/award-genres/genre-1/editions/edition-1", {
      signal: undefined,
    });
  });

  it("maps genre and edition writes to their contract endpoints", async () => {
    await createAwardGenre({ title: "Premio", description: "" });
    expect(api.post).toHaveBeenCalledWith("/award-genres", { title: "Premio", description: "" });
    await updateAwardGenre("genre-1", { title: "Actualizado", description: "Texto" });
    expect(api.patch).toHaveBeenCalledWith("/award-genres/genre-1", {
      title: "Actualizado",
      description: "Texto",
    });
    await createAwardEdition("genre-1", { year: 2026 });
    expect(api.post).toHaveBeenLastCalledWith("/award-genres/genre-1/editions", { year: 2026 });
    await updateAwardEdition("genre-1", "edition-1", { year: 2025 });
    expect(api.patch).toHaveBeenLastCalledWith("/award-genres/genre-1/editions/edition-1", {
      year: 2025,
    });
    await updateAwardEdition("genre-1", "edition-1", { isPublished: true });
    expect(api.patch).toHaveBeenLastCalledWith("/award-genres/genre-1/editions/edition-1", {
      isPublished: true,
    });
    await replaceAwardEditionDiscs("genre-1", "edition-1", ["disc-1", "disc-2"]);
    expect(api.put).toHaveBeenCalledWith("/award-genres/genre-1/editions/edition-1/discs", {
      discIds: ["disc-1", "disc-2"],
    });
    await deleteAwardGenre("genre-1");
    expect(api.delete).toHaveBeenLastCalledWith("/award-genres/genre-1");
    await deleteAwardEdition("genre-1", "edition-1");
    expect(api.delete).toHaveBeenLastCalledWith("/award-genres/genre-1/editions/edition-1");
  });
});
