// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import { useRoadmapOperations } from "./roadmapOperations";
import { roadmapQueryKeys } from "./roadmapQueries";
import type { RoadmapYear } from "../types/roadmap";

const apiMocks = vi.hoisted(() => ({
  createRoadmapYear: vi.fn(),
  updateRoadmapYear: vi.fn(),
  deleteRoadmapYear: vi.fn(),
  createRoadmapVersion: vi.fn(),
  updateRoadmapVersion: vi.fn(),
  deleteRoadmapVersion: vi.fn(),
  createRoadmapObjective: vi.fn(),
  updateRoadmapObjective: vi.fn(),
  deleteRoadmapObjective: vi.fn(),
  reorderRoadmapObjectives: vi.fn(),
  moveRoadmapObjective: vi.fn(),
  createRoadmapLabel: vi.fn(),
  updateRoadmapLabel: vi.fn(),
  deleteRoadmapLabel: vi.fn(),
}));
vi.mock("../api/roadmapApi", () => apiMocks);

const session = { userId: "admin-1", generation: 5, role: "superadmin" } as const;
const yearFixture: RoadmapYear = { id: "year-2026", year: 2026, versions: [] };

function mountOperations() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const auth = useAuthStore();
  auth.$patch({
    authStatus: "authenticated",
    token: "token",
    userId: "admin-1",
    authSessionGeneration: 5,
    role: "superadmin",
  });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  let operations!: ReturnType<typeof useRoadmapOperations>;
  const wrapper = mount(
    defineComponent({
      setup() {
        operations = useRoadmapOperations();
        return () => null;
      },
    }),
    { global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] } }
  );
  return { auth, queryClient, operations, wrapper };
}

describe("Roadmap operations", () => {
  beforeEach(() => {
    for (const mock of Object.values(apiMocks)) {
      mock.mockReset();
    }
    apiMocks.createRoadmapYear.mockResolvedValue(yearFixture);
    apiMocks.updateRoadmapYear.mockResolvedValue(yearFixture);
    apiMocks.deleteRoadmapYear.mockResolvedValue(undefined);
    apiMocks.createRoadmapVersion.mockResolvedValue({
      id: "version-1",
      yearId: "year-2026",
      name: "v1.0",
      order: 0,
      objectives: [],
    });
    apiMocks.updateRoadmapVersion.mockResolvedValue({
      id: "version-1",
      yearId: "year-2026",
      name: "v1.0",
      order: 1,
      objectives: [],
    });
    apiMocks.deleteRoadmapVersion.mockResolvedValue(undefined);
    apiMocks.createRoadmapObjective.mockResolvedValue({
      id: "objective-1",
      versionId: "version-1",
      title: "Objetivo",
      description: "",
      labelId: null,
      completed: false,
      order: 0,
      label: null,
    });
    apiMocks.updateRoadmapObjective.mockResolvedValue({
      id: "objective-1",
      versionId: "version-1",
      title: "Objetivo",
      description: "",
      labelId: null,
      completed: false,
      order: 0,
      label: null,
    });
    apiMocks.deleteRoadmapObjective.mockResolvedValue(undefined);
    apiMocks.reorderRoadmapObjectives.mockResolvedValue([]);
    apiMocks.moveRoadmapObjective.mockResolvedValue({
      id: "objective-1",
      versionId: "version-2",
      title: "Objetivo",
      description: "",
      labelId: null,
      completed: false,
      order: 0,
      label: null,
    });
    apiMocks.createRoadmapLabel.mockResolvedValue({
      id: "label-1",
      name: "Plataforma",
      color: "#b0669f",
    });
    apiMocks.updateRoadmapLabel.mockResolvedValue({
      id: "label-1",
      name: "Producto",
      color: "#123456",
    });
    apiMocks.deleteRoadmapLabel.mockResolvedValue(undefined);
  });

  it("invalidates the session tree after every tree mutation", async () => {
    const { operations, queryClient, wrapper } = mountOperations();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const treeKey = roadmapQueryKeys.tree(session);

    await operations.createYear.mutateAsync({ year: 2026 });
    expect(apiMocks.createRoadmapYear).toHaveBeenCalledWith({ year: 2026 });
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: treeKey });

    await operations.updateVersion.mutateAsync({ id: "version-1", input: { order: 1 } });
    expect(apiMocks.updateRoadmapVersion).toHaveBeenCalledWith("version-1", { order: 1 });
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: treeKey });

    await operations.reorderObjectives.mutateAsync({
      versionId: "version-1",
      objectiveIds: ["objective-2", "objective-1"],
    });
    expect(apiMocks.reorderRoadmapObjectives).toHaveBeenCalledWith("version-1", {
      objectiveIds: ["objective-2", "objective-1"],
    });
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: treeKey });

    await operations.moveObjective.mutateAsync({
      id: "objective-1",
      input: { versionId: "version-2" },
    });
    expect(apiMocks.moveRoadmapObjective).toHaveBeenCalledWith("objective-1", {
      versionId: "version-2",
    });
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: treeKey });

    await operations.deleteObjective.mutateAsync("objective-1");
    expect(apiMocks.deleteRoadmapObjective).toHaveBeenCalledWith("objective-1");
    expect(invalidate).toHaveBeenLastCalledWith({ queryKey: treeKey });
    wrapper.unmount();
  });

  it("invalidates both the tree and labels after label mutations", async () => {
    const { operations, queryClient, wrapper } = mountOperations();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const treeKey = roadmapQueryKeys.tree(session);
    const labelsKey = roadmapQueryKeys.labels(session);

    await operations.createLabel.mutateAsync({ name: "Plataforma", color: "#b0669f" });
    expect(apiMocks.createRoadmapLabel).toHaveBeenCalledWith({
      name: "Plataforma",
      color: "#b0669f",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: treeKey });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: labelsKey });

    await operations.updateLabel.mutateAsync({
      id: "label-1",
      input: { name: "Producto", color: "#123456" },
    });
    expect(apiMocks.updateRoadmapLabel).toHaveBeenCalledWith("label-1", {
      name: "Producto",
      color: "#123456",
    });

    await operations.deleteLabel.mutateAsync("label-1");
    expect(apiMocks.deleteRoadmapLabel).toHaveBeenCalledWith("label-1");
    wrapper.unmount();
  });

  it("throws and skips invalidation when the session changes during a request", async () => {
    let resolveCreate!: (value: RoadmapYear) => void;
    apiMocks.createRoadmapYear.mockReturnValue(
      new Promise<RoadmapYear>((resolve) => {
        resolveCreate = resolve;
      })
    );
    const { auth, operations, queryClient, wrapper } = mountOperations();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    const pending = operations.createYear.mutateAsync({ year: 2026 });
    await flushPromises();
    expect(apiMocks.createRoadmapYear).toHaveBeenCalledTimes(1);

    auth.$patch({ userId: "admin-2", authSessionGeneration: 6 });
    resolveCreate(yearFixture);
    await expect(pending).rejects.toThrow("sesión cambió");
    expect(invalidate).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("does not call the API when the user is not superadmin", async () => {
    const { auth, operations, wrapper } = mountOperations();
    auth.$patch({ role: "riffvalley" });
    await expect(operations.createYear.mutateAsync({ year: 2026 })).rejects.toThrow(
      "sesión cambió"
    );
    expect(apiMocks.createRoadmapYear).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
