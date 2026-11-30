import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPublicProfile } from "./publicProfileApi";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@services/api/api", () => ({ default: { get } }));

describe("public profile API", () => {
  beforeEach(() => get.mockReset());

  it("requests the consolidated current-year contract and sends the cancellation signal", async () => {
    const signal = new AbortController().signal;
    const profile = { user: { id: "profile-1" }, period: new Date().getUTCFullYear() };
    get.mockResolvedValue({ data: profile });

    await expect(getPublicProfile("profile-1", profile.period, signal)).resolves.toBe(profile);
    expect(get).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledWith("/users/profile-1/public-profile", {
      params: { period: new Date().getUTCFullYear(), albumLimit: 5, genreLimit: 6 },
      signal,
    });
  });

  it("supports earlier years and all time through the same endpoint", async () => {
    get.mockResolvedValue({ data: {} });

    await getPublicProfile("profile-1", 2025);
    expect(get).toHaveBeenLastCalledWith("/users/profile-1/public-profile", {
      params: { period: 2025, albumLimit: 5, genreLimit: 6 },
      signal: undefined,
    });
    await getPublicProfile("profile-1", "all");
    expect(get).toHaveBeenLastCalledWith("/users/profile-1/public-profile", {
      params: { period: "all", albumLimit: 5, genreLimit: 6 },
      signal: undefined,
    });
  });

  it("rejects unsupported periods before making an HTTP request", async () => {
    await expect(getPublicProfile("profile-1", 2024)).rejects.toThrow(RangeError);
    await expect(getPublicProfile("profile-1", new Date().getUTCFullYear() + 1)).rejects.toThrow(
      RangeError
    );
    expect(get).not.toHaveBeenCalled();
  });
});
