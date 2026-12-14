// @vitest-environment happy-dom
import { defineComponent, shallowRef } from "vue";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import type { AdministrativeTop } from "../types/top";
import { topsQueryKeys, useTopsQuery } from "./topsQueries";

const { getAdministrativeTops } = vi.hoisted(() => ({ getAdministrativeTops: vi.fn() }));
vi.mock("../api/topsApi", () => ({ getAdministrativeTops }));

function makeTop(id: string): AdministrativeTop {
  return {
    id,
    title: `Top ${id}`,
    date: "2026-12-31",
    editionYear: 2026,
    status: "scheduled",
    discId: `disc-${id}`,
    disc: { id: `disc-${id}`, name: `Disco ${id}`, artistName: "Artista", image: null },
    articleUrl: null,
    instagramUrl: null,
    reelCoverUrl: null,
    isPublished: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("Tops administrative query", () => {
  let queryClient: QueryClient;
  let pinia: ReturnType<typeof createPinia>;
  let query: ReturnType<typeof useTopsQuery>;
  let filters: ReturnType<typeof shallowRef<{ year: number }>>;
  let wrapper: ReturnType<typeof mount>;

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    useAuthStore().$patch({
      authStatus: "authenticated",
      userId: "admin-a",
      role: "riffvalley",
      token: "token-a",
    });
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    filters = shallowRef({ year: 2026 });
    getAdministrativeTops.mockReset().mockResolvedValue([makeTop("one")]);
  });

  function renderQuery() {
    wrapper = mount(
      defineComponent({
        setup() {
          query = useTopsQuery(filters);
          return () => null;
        },
      }),
      { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } }
    );
  }

  afterEach(() => {
    wrapper?.unmount();
    queryClient.clear();
  });

  it("sends only the selected year and updates the administrative request when it changes", async () => {
    renderQuery();
    await flushPromises();
    await vi.waitFor(() => expect(query.data.value?.[0]?.id).toBe("one"));
    expect(getAdministrativeTops).toHaveBeenLastCalledWith({ year: 2026 }, expect.any(AbortSignal));

    filters.value = { year: 2025 };
    await flushPromises();
    await vi.waitFor(() =>
      expect(getAdministrativeTops).toHaveBeenLastCalledWith(
        { year: 2025 },
        expect.any(AbortSignal)
      )
    );
  });

  it("isolates cached data by year and authenticated session", () => {
    const filtersForKey = { year: 2026 };
    const baseKey = topsQueryKeys.list(
      { userId: "admin-a", generation: 1, role: "riffvalley" },
      filtersForKey
    );

    expect(
      topsQueryKeys.list(
        { userId: "admin-a", generation: 1, role: "riffvalley" },
        { ...filtersForKey, year: 2025 }
      )
    ).not.toEqual(baseKey);
    expect(
      topsQueryKeys.list({ userId: "admin-b", generation: 1, role: "riffvalley" }, filtersForKey)
    ).not.toEqual(baseKey);
    expect(
      topsQueryKeys.list({ userId: "admin-a", generation: 2, role: "riffvalley" }, filtersForKey)
    ).not.toEqual(baseKey);
    expect(
      topsQueryKeys.list({ userId: "admin-a", generation: 1, role: "superadmin" }, filtersForKey)
    ).not.toEqual(baseKey);
  });

  it("does not start an administrative request for a role below Riff Valley", async () => {
    useAuthStore().role = "user";
    renderQuery();
    await flushPromises();
    expect(getAdministrativeTops).not.toHaveBeenCalled();
  });
});
