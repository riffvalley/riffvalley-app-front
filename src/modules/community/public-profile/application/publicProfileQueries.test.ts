// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { defineComponent, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";

const { getPublicProfile } = vi.hoisted(() => ({ getPublicProfile: vi.fn() }));
vi.mock("../api/publicProfileApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api/publicProfileApi")>()),
  getPublicProfile,
}));

import { useAuthStore } from "@/modules/identity/auth";
import { publicProfileQueryKeyForSession, usePublicProfileQueries } from "./publicProfileQueries";
import { publicProfileFixture } from "../test/fixtures/publicProfile";

const currentYear = new Date().getUTCFullYear();

describe("public profile queries", () => {
  let queryClient: QueryClient;
  let wrapper: ReturnType<typeof mount> | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
    queryClient = new QueryClient({
      defaultOptions: { queries: { retryDelay: 0, retry: false, gcTime: Infinity } },
    });
    useAuthStore().$patch({
      authStatus: "authenticated",
      token: "session-token",
      userId: "viewer-a",
      role: "user",
      authSessionGeneration: 4,
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    queryClient.clear();
  });

  function mountQueries<T>(create: () => T): T {
    let result!: T;
    wrapper = mount(
      defineComponent({
        setup() {
          result = create();
          return () => null;
        },
      }),
      { global: { plugins: [[VueQueryPlugin, { queryClient }]] } }
    );
    return result;
  }

  function responseFor(profileId: string, period: number | "all") {
    return {
      ...publicProfileFixture,
      user: { ...publicProfileFixture.user, id: profileId },
      period,
      summary: { ...publicProfileFixture.summary, ratedDiscCount: period === "all" ? 126 : 42 },
    };
  }

  it("isolates the consolidated cache by profile, period, viewer and session", () => {
    const key = publicProfileQueryKeyForSession("profile-a", currentYear, "viewer-a", 4);
    expect(key).not.toEqual(
      publicProfileQueryKeyForSession("profile-b", currentYear, "viewer-a", 4)
    );
    expect(key).not.toEqual(publicProfileQueryKeyForSession("profile-a", 2025, "viewer-a", 4));
    expect(key).not.toEqual(
      publicProfileQueryKeyForSession("profile-a", currentYear, "viewer-b", 4)
    );
    expect(key).not.toEqual(
      publicProfileQueryKeyForSession("profile-a", currentYear, "viewer-a", 5)
    );
  });

  it("defaults to the UTC current year and makes one consolidated request", async () => {
    getPublicProfile.mockImplementation(async (_id: string, period: number | "all") =>
      responseFor("profile-a", period)
    );
    const queries = mountQueries(() => usePublicProfileQueries("profile-a", currentYear));

    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe(currentYear));
    expect(getPublicProfile).toHaveBeenCalledOnce();
    expect(getPublicProfile).toHaveBeenCalledWith(
      "profile-a",
      currentYear,
      expect.any(AbortSignal)
    );
  });

  it("loads previous years and all time from one query per uncached period", async () => {
    getPublicProfile.mockImplementation(async (_id: string, period: number | "all") =>
      responseFor("profile-a", period)
    );
    const period = ref<number | "all">(currentYear);
    const queries = mountQueries(() => usePublicProfileQueries("profile-a", period));
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe(currentYear));

    period.value = 2025;
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe(2025));
    period.value = "all";
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe("all"));
    expect(getPublicProfile.mock.calls.map((call) => call[1])).toEqual([currentYear, 2025, "all"]);
    expect(queries.profileQuery.data.value?.summary.ratedDiscCount).toBe(126);

    period.value = 2025;
    await flushPromises();
    expect(getPublicProfile).toHaveBeenCalledTimes(3);
  });

  it("does not expose a response for a previous period during rapid changes", async () => {
    let previousSignal: AbortSignal | undefined;
    getPublicProfile.mockImplementation(
      (profileId: string, selectedPeriod: number | "all", signal: AbortSignal) => {
        if (selectedPeriod === 2025) {
          previousSignal = signal;
          return new Promise((_resolve, reject) => {
            signal.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              {
                once: true,
              }
            );
          });
        }
        return Promise.resolve(responseFor(profileId, selectedPeriod));
      }
    );
    const period = ref<number | "all">(currentYear);
    const queries = mountQueries(() => usePublicProfileQueries("profile-a", period));
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe(currentYear));

    period.value = 2025;
    await vi.waitFor(() => expect(getPublicProfile).toHaveBeenCalledTimes(2));
    period.value = "all";
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.period).toBe("all"));
    expect(previousSignal?.aborted).toBe(true);
    expect(queries.profileQuery.data.value?.summary.ratedDiscCount).toBe(126);
  });

  it("isolates results when the public profile user changes", async () => {
    let firstSignal: AbortSignal | undefined;
    getPublicProfile.mockImplementation(
      (profileId: string, period: number | "all", signal: AbortSignal) => {
        if (profileId === "profile-a") {
          firstSignal = signal;
          return new Promise((_resolve, reject) => {
            signal.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              {
                once: true,
              }
            );
          });
        }
        return Promise.resolve(responseFor(profileId, period));
      }
    );
    const profileId = ref("profile-a");
    const queries = mountQueries(() => usePublicProfileQueries(profileId, currentYear));
    await vi.waitFor(() => expect(getPublicProfile).toHaveBeenCalledOnce());

    profileId.value = "profile-b";
    await vi.waitFor(() => expect(queries.profileQuery.data.value?.user.id).toBe("profile-b"));
    expect(firstSignal?.aborted).toBe(true);
    expect(getPublicProfile).toHaveBeenCalledTimes(2);
  });

  it("rejects mismatched periods, maps 401 and 404, and reports network errors", async () => {
    getPublicProfile.mockResolvedValue(responseFor("profile-a", 2025));
    const mismatch = mountQueries(() => usePublicProfileQueries("profile-a", currentYear));
    await vi.waitFor(() => expect(mismatch.profileError.value).toContain("conexión"));
    expect(mismatch.profileQuery.data.value).toBeUndefined();
    wrapper?.unmount();
    wrapper = undefined;
    queryClient.clear();

    getPublicProfile.mockReset();
    getPublicProfile.mockRejectedValueOnce({ response: { status: 404 } });
    const missing = mountQueries(() => usePublicProfileQueries("missing", currentYear));
    await vi.waitFor(() => expect(missing.profileError.value).toContain("no existe"));
    expect(getPublicProfile).toHaveBeenCalledOnce();

    wrapper?.unmount();
    wrapper = undefined;
    queryClient.clear();

    getPublicProfile.mockReset();
    getPublicProfile.mockRejectedValueOnce({ response: { status: 401 } });
    const unauthorized = mountQueries(() => usePublicProfileQueries("profile-a", currentYear));
    await vi.waitFor(() => expect(unauthorized.profileError.value).toContain("sesión"));
    expect(getPublicProfile).toHaveBeenCalledOnce();

    wrapper?.unmount();
    wrapper = undefined;
    queryClient.clear();

    getPublicProfile.mockReset();
    getPublicProfile.mockRejectedValue(new Error("offline"));
    const offline = mountQueries(() => usePublicProfileQueries("profile-a", currentYear));
    await vi.waitFor(() => expect(offline.profileError.value).toContain("Comprueba la conexión"));
    expect(getPublicProfile).toHaveBeenCalledTimes(2);
  });
});
