import { beforeEach, describe, expect, it, vi } from "vitest";
import api from "@services/api/api";
import {
  createAdministrativeTop,
  deleteAdministrativeTop,
  deleteTopReelCover,
  getAdministrativeTop,
  getAdministrativeTops,
  updateAdministrativeTop,
  uploadTopReelCover,
} from "./topsApi";

vi.mock("@services/api/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

describe("administrative Tops API", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("requests the administrative collection with only the selected year", async () => {
    const records = [{ id: "top-1" }];
    vi.mocked(api.get).mockResolvedValue({ data: records });
    const signal = new AbortController().signal;

    await expect(getAdministrativeTops({ year: 2026 }, signal)).resolves.toBe(records);
    expect(api.get).toHaveBeenCalledWith("/tops", {
      params: { year: 2026 },
      signal,
    });
  });

  it("does not add unsupported optional query parameters", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });

    await getAdministrativeTops({ year: 2020 });

    expect(api.get).toHaveBeenCalledWith("/tops", {
      params: { year: 2020 },
      signal: undefined,
    });
  });

  it("uses the administrative detail, create, update and delete contracts", async () => {
    const top = { id: "top/id" };
    vi.mocked(api.get).mockResolvedValue({ data: top });
    vi.mocked(api.post).mockResolvedValue({ data: top });
    vi.mocked(api.patch).mockResolvedValue({ data: top });
    vi.mocked(api.delete).mockResolvedValue({ data: undefined });
    const signal = new AbortController().signal;

    await expect(getAdministrativeTop("top/id", signal)).resolves.toBe(top);
    expect(api.get).toHaveBeenLastCalledWith("/tops/top%2Fid", { signal });
    await createAdministrativeTop({
      title: "Top",
      discId: "disc-1",
      editionYear: 2025,
      date: "2026-12-01",
    });
    expect(api.post).toHaveBeenCalledWith("/tops", {
      title: "Top",
      discId: "disc-1",
      editionYear: 2025,
      date: "2026-12-01",
    });
    await updateAdministrativeTop("top/id", {
      editionYear: 2025,
      date: "2026-12-01",
      articleUrl: null,
      isPublished: true,
    });
    expect(api.patch).toHaveBeenCalledWith("/tops/top%2Fid", {
      editionYear: 2025,
      date: "2026-12-01",
      articleUrl: null,
      isPublished: true,
    });
    await deleteAdministrativeTop("top/id");
    expect(api.delete).toHaveBeenCalledWith("/tops/top%2Fid");
  });

  it("uploads a reel cover as multipart file and deletes it with the dedicated route", async () => {
    const top = { id: "top-1" };
    vi.mocked(api.put).mockResolvedValue({ data: top });
    vi.mocked(api.delete).mockResolvedValue({ data: top });
    const file = new File(["image"], "cover.webp", { type: "image/webp" });

    await expect(uploadTopReelCover("top-1", file)).resolves.toBe(top);
    const [, formData, config] = vi.mocked(api.put).mock.calls[0]!;
    expect(vi.mocked(api.put).mock.calls[0]?.[0]).toBe("/tops/top-1/cover");
    expect(formData).toBeInstanceOf(FormData);
    expect((formData as FormData).get("file")).toBe(file);
    expect(config).toEqual({ headers: { "Content-Type": "multipart/form-data" } });
    await expect(deleteTopReelCover("top-1")).resolves.toBe(top);
    expect(api.delete).toHaveBeenCalledWith("/tops/top-1/cover");
  });
});
