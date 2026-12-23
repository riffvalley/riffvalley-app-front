// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import {
  assertRoadmapSession,
  roadmapQueryKeys,
  useRoadmapLabelsQuery,
  useRoadmapQuery,
} from "./roadmapQueries";
import type { RoadmapLabel, RoadmapYear } from "../types/roadmap";

const apiMocks = vi.hoisted(() => ({
  getRoadmap: vi.fn(),
  getRoadmapLabels: vi.fn(),
}));
vi.mock("../api/roadmapApi", () => apiMocks);

const yearFixture: RoadmapYear[] = [
  {
    id: "year-2026",
    year: 2026,
    versions: [
      {
        id: "version-1",
        yearId: "year-2026",
        name: "v1.0",
        targetDate: null,
        order: 0,
        objectives: [],
      },
    ],
  },
];
const labelFixture: RoadmapLabel[] = [{ id: "label-1", name: "Plataforma", color: "#b0669f" }];

function mountQueries() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const auth = useAuthStore();
  auth.$patch({
    authStatus: "authenticated",
    token: "token",
    userId: "admin-1",
    authSessionGeneration: 7,
    role: "superadmin",
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let queries!: {
    tree: ReturnType<typeof useRoadmapQuery>;
    labels: ReturnType<typeof useRoadmapLabelsQuery>;
  };
  const wrapper = mount(
    defineComponent({
      setup() {
        queries = {
          tree: useRoadmapQuery(),
          labels: useRoadmapLabelsQuery(),
        };
        return () => null;
      },
    }),
    { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } }
  );
  return { auth, queryClient, queries, wrapper };
}

describe("Roadmap queries", () => {
  beforeEach(() => {
    apiMocks.getRoadmap.mockReset().mockResolvedValue(yearFixture);
    apiMocks.getRoadmapLabels.mockReset().mockResolvedValue(labelFixture);
  });

  it("loads the tree and labels with session-scoped keys and cancellation signals", async () => {
    const { queryClient, queries, wrapper } = mountQueries();
    await flushPromises();

    expect(apiMocks.getRoadmap).toHaveBeenCalledTimes(1);
    expect(apiMocks.getRoadmap.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);
    expect(apiMocks.getRoadmapLabels).toHaveBeenCalledTimes(1);
    expect(apiMocks.getRoadmapLabels.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);
    expect(queries.tree.data.value).toEqual(yearFixture);
    expect(queries.labels.data.value).toEqual(labelFixture);

    const keys = queryClient
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey);
    expect(keys).toContainEqual(["editorial", "roadmap", "admin-1", 7, "superadmin", "tree"]);
    expect(keys).toContainEqual(["editorial", "roadmap", "admin-1", 7, "superadmin", "labels"]);
    expect(roadmapQueryKeys.tree({ userId: "admin-1", generation: 7, role: "superadmin" })).toEqual(
      ["editorial", "roadmap", "admin-1", 7, "superadmin", "tree"]
    );
    wrapper.unmount();
  });

  it("does not fetch for a role below superadmin", async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      token: "token",
      userId: "editor-1",
      authSessionGeneration: 1,
      role: "riffvalley",
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mount(
      defineComponent({
        setup() {
          useRoadmapQuery();
          useRoadmapLabelsQuery();
          return () => null;
        },
      }),
      { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } }
    );
    await flushPromises();
    expect(apiMocks.getRoadmap).not.toHaveBeenCalled();
    expect(apiMocks.getRoadmapLabels).not.toHaveBeenCalled();
  });

  it("rejects a response when the identity changes while it is in flight", async () => {
    let resolveRoadmap!: (value: RoadmapYear[]) => void;
    apiMocks.getRoadmap.mockReturnValue(
      new Promise<RoadmapYear[]>((resolve) => {
        resolveRoadmap = resolve;
      })
    );
    const { auth, queryClient, queries, wrapper } = mountQueries();
    await flushPromises();
    expect(apiMocks.getRoadmap).toHaveBeenCalledTimes(1);

    auth.$patch({ role: "riffvalley", authSessionGeneration: 8 });
    resolveRoadmap(yearFixture);
    await flushPromises();

    expect(apiMocks.getRoadmap).toHaveBeenCalledTimes(1);
    expect(queries.tree.data.value).toBeUndefined();
    expect(
      queryClient.getQueryData(
        roadmapQueryKeys.tree({ userId: "admin-1", generation: 7, role: "superadmin" })
      )
    ).toBeUndefined();
    wrapper.unmount();
  });

  it("rejects a stale session assertion directly", () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    const auth = useAuthStore();
    auth.$patch({
      authStatus: "authenticated",
      token: "token",
      userId: "admin-1",
      authSessionGeneration: 3,
      role: "superadmin",
    });
    const requested = { userId: "admin-1", generation: 3, role: "superadmin" };
    expect(() => assertRoadmapSession(auth, requested)).not.toThrow();

    auth.$patch({ role: "riffvalley" });
    expect(() => assertRoadmapSession(auth, requested)).toThrow("sesión cambió");
  });
});
