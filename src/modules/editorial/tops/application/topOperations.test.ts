// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import type { AdministrativeTop } from "../types/top";
import { topsQueryKeys } from "./topsQueries";
import { topDetailQueryKey, useTopOperations } from "./topOperations";

const apiMocks = vi.hoisted(() => ({
  getAdministrativeTop: vi.fn(),
  createAdministrativeTop: vi.fn(),
  updateAdministrativeTop: vi.fn(),
  deleteAdministrativeTop: vi.fn(),
  uploadTopReelCover: vi.fn(),
  deleteTopReelCover: vi.fn(),
}));
vi.mock("../api/topsApi", () => apiMocks);

const top: AdministrativeTop = {
  id: "top-1",
  title: "Top",
  date: "2026-12-01",
  editionYear: 2026,
  status: "scheduled",
  discId: "disc-1",
  disc: { id: "disc-1", name: "Disco", artistName: "Artista", image: null },
  articleUrl: null,
  instagramUrl: null,
  reelCoverUrl: null,
  isPublished: false,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

describe("Tops administrative operations", () => {
  let client: QueryClient;
  let pinia: ReturnType<typeof createPinia>;
  let wrapper: ReturnType<typeof mount>;
  let operations: ReturnType<typeof useTopOperations>;

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    useAuthStore().$patch({
      authStatus: "authenticated",
      userId: "editor-a",
      role: "riffvalley",
      token: "token",
    });
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    Object.values(apiMocks).forEach((fn) => fn.mockReset());
    apiMocks.getAdministrativeTop.mockResolvedValue(top);
  });
  afterEach(() => {
    wrapper?.unmount();
    client.clear();
  });

  function render() {
    wrapper = mount(
      defineComponent({
        setup() {
          operations = useTopOperations("top-1");
          return () => null;
        },
      }),
      { global: { plugins: [pinia, [VueQueryPlugin, { queryClient: client }]] } }
    );
  }

  it("loads details with a session scoped key", async () => {
    render();
    await flushPromises();
    expect(apiMocks.getAdministrativeTop).toHaveBeenCalledWith("top-1", expect.any(AbortSignal));
    expect(client.getQueryData(topDetailQueryKey(operations.session.value, "top-1"))).toEqual(top);
  });

  it("updates detail and invalidates this session's yearly lists only", async () => {
    render();
    await flushPromises();
    const ownSession = { ...operations.session.value };
    const otherSession = { userId: "editor-b", generation: 1, role: "riffvalley" };
    const ownList = topsQueryKeys.list(ownSession, { year: 2026 });
    const otherYearList = topsQueryKeys.list(ownSession, { year: 2025 });
    const otherList = topsQueryKeys.list(otherSession, { year: 2026 });
    client.setQueryData(ownList, [top]);
    client.setQueryData(otherYearList, [top]);
    client.setQueryData(otherList, [top]);
    const changed = { ...top, isPublished: true };
    apiMocks.updateAdministrativeTop.mockResolvedValue(changed);
    await operations.update.mutateAsync({
      topId: top.id,
      input: { isPublished: true },
      requested: ownSession,
    });
    expect(client.getQueryData(topDetailQueryKey(ownSession, top.id))).toEqual(changed);
    expect(client.getQueryState(ownList)?.isInvalidated).toBe(true);
    expect(client.getQueryState(otherYearList)?.isInvalidated).toBe(true);
    expect(client.getQueryState(otherList)?.isInvalidated).toBe(false);
  });

  it("invalidates matching caches after create, cover upload/removal, and top deletion", async () => {
    render();
    await flushPromises();
    const requested = { ...operations.session.value };
    const listKey = topsQueryKeys.list(requested, { year: 2026 });
    const addList = () => client.setQueryData(listKey, [top]);

    apiMocks.createAdministrativeTop.mockResolvedValue(top);
    addList();
    await operations.create.mutateAsync({
      input: { title: "Top", discId: "disc-1", editionYear: 2026, date: "2026-12-01" },
      requested,
    });
    expect(apiMocks.createAdministrativeTop).toHaveBeenCalledOnce();
    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);

    const withCover = { ...top, reelCoverUrl: "https://covers.test/top.jpg" };
    apiMocks.uploadTopReelCover.mockResolvedValue(withCover);
    addList();
    await operations.uploadCover.mutateAsync({
      topId: top.id,
      file: new File(["image"], "cover.jpg", { type: "image/jpeg" }),
      requested,
    });
    expect(
      client.getQueryData<AdministrativeTop>(topDetailQueryKey(requested, top.id))?.reelCoverUrl
    ).toBe(withCover.reelCoverUrl);
    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);

    apiMocks.deleteTopReelCover.mockResolvedValue(top);
    addList();
    await operations.removeCover.mutateAsync({ topId: top.id, requested });
    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);

    apiMocks.deleteAdministrativeTop.mockResolvedValue(undefined);
    addList();
    await operations.remove.mutateAsync({ topId: top.id, requested });
    expect(client.getQueryState(topDetailQueryKey(requested, top.id))).toBeUndefined();
    expect(client.getQueryState(listKey)?.isInvalidated).toBe(true);
  });
});
