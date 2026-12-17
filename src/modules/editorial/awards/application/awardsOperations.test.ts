// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import { useAwardsOperations } from "./awardsOperations";
import { awardsQueryKeys } from "./awardsQueries";

const apiMocks = vi.hoisted(() => ({
  createAwardGenre: vi.fn(),
  updateAwardGenre: vi.fn(),
  deleteAwardGenre: vi.fn(),
  replaceAwardEditionDiscs: vi.fn(),
}));
vi.mock("../api/awardsApi", () => apiMocks);

describe("Awards mutations", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      isAuthenticated: true,
      userId: "editor-1",
      authSessionGeneration: 3,
      role: "riffvalley",
    });
    apiMocks.createAwardGenre
      .mockReset()
      .mockResolvedValue({ id: "genre-1", title: "Premio", description: "", editions: [] });
    apiMocks.updateAwardGenre.mockReset();
    apiMocks.deleteAwardGenre.mockReset();
    apiMocks.replaceAwardEditionDiscs.mockReset().mockResolvedValue({
      id: "edition-1",
      awardGenreId: "genre-1",
      year: 2026,
      isPublished: false,
      createdAt: "",
      updatedAt: "",
      discs: [],
    });
  });

  it("invalidates and refreshes the query belonging to the editing session after create", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const pinia = createPinia();
    setActivePinia(pinia);
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      isAuthenticated: true,
      userId: "editor-1",
      authSessionGeneration: 3,
      role: "riffvalley",
    });
    let operations!: ReturnType<typeof useAwardsOperations>;
    const wrapper = mount(
      defineComponent({
        setup() {
          operations = useAwardsOperations();
          return () => null;
        },
      }),
      {
        global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] },
      }
    );
    await operations.createGenre.mutateAsync({ title: "Premio", description: "" });
    const session = { userId: "editor-1", generation: 3, role: "riffvalley" };
    expect(queryClient.getQueryData(awardsQueryKeys.genre(session, "genre-1"))).toMatchObject({
      title: "Premio",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: awardsQueryKeys.genres(session) });
    wrapper.unmount();
    queryClient.clear();
  });

  it("replaces one complete ordered selection and invalidates edition summaries", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const pinia = createPinia();
    setActivePinia(pinia);
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      isAuthenticated: true,
      userId: "editor-1",
      authSessionGeneration: 3,
      role: "riffvalley",
    });
    let operations!: ReturnType<typeof useAwardsOperations>;
    const wrapper = mount(
      defineComponent({
        setup() {
          operations = useAwardsOperations();
          return () => null;
        },
      }),
      { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } }
    );
    await operations.replaceEditionDiscs.mutateAsync({
      genreId: "genre-1",
      editionId: "edition-1",
      discIds: ["disc-2", "disc-1"],
    });
    const session = { userId: "editor-1", generation: 3, role: "riffvalley" };
    expect(apiMocks.replaceAwardEditionDiscs).toHaveBeenCalledWith("genre-1", "edition-1", [
      "disc-2",
      "disc-1",
    ]);
    expect(
      queryClient.getQueryData(awardsQueryKeys.edition(session, "genre-1", "edition-1"))
    ).toMatchObject({
      id: "edition-1",
      discs: [],
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: awardsQueryKeys.editions(session, "genre-1"),
    });
    wrapper.unmount();
    queryClient.clear();
  });
});
