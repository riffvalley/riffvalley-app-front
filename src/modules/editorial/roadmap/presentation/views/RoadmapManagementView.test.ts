// @vitest-environment happy-dom
import { ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RoadmapManagementView from "./RoadmapManagementView.vue";

const mocks = vi.hoisted(() => ({
  roadmapState: {
    data: undefined as unknown,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null as unknown,
    refetch: vi.fn(),
  },
  labelsState: {
    data: undefined as unknown,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null as unknown,
    refetch: vi.fn(),
  },
  operations: {
    createYear: { pending: false, mutateAsync: vi.fn() },
    updateYear: { pending: false, mutateAsync: vi.fn() },
    deleteYear: { pending: false, mutateAsync: vi.fn() },
    createVersion: { pending: false, mutateAsync: vi.fn() },
    updateVersion: { pending: false, mutateAsync: vi.fn() },
    deleteVersion: { pending: false, mutateAsync: vi.fn() },
    createObjective: { pending: false, mutateAsync: vi.fn() },
    updateObjective: { pending: false, mutateAsync: vi.fn() },
    deleteObjective: { pending: false, mutateAsync: vi.fn() },
    reorderObjectives: { pending: false, mutateAsync: vi.fn() },
    moveObjective: { pending: false, mutateAsync: vi.fn() },
    createLabel: { pending: false, mutateAsync: vi.fn() },
    updateLabel: { pending: false, mutateAsync: vi.fn() },
    deleteLabel: { pending: false, mutateAsync: vi.fn() },
  },
  confirm: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("../../application/roadmapQueries", () => ({
  useRoadmapQuery: () => ({
    data: ref(mocks.roadmapState.data),
    isPending: ref(mocks.roadmapState.isPending),
    isError: ref(mocks.roadmapState.isError),
    isSuccess: ref(mocks.roadmapState.isSuccess),
    isFetching: ref(mocks.roadmapState.isFetching),
    error: ref(mocks.roadmapState.error),
    refetch: mocks.roadmapState.refetch,
  }),
  useRoadmapLabelsQuery: () => ({
    data: ref(mocks.labelsState.data),
    isPending: ref(mocks.labelsState.isPending),
    isError: ref(mocks.labelsState.isError),
    isSuccess: ref(mocks.labelsState.isSuccess),
    isFetching: ref(mocks.labelsState.isFetching),
    error: ref(mocks.labelsState.error),
    refetch: mocks.labelsState.refetch,
  }),
}));

vi.mock("../../application/roadmapOperations", () => ({
  useRoadmapOperations: () => {
    const mutation = (state: { pending: boolean; mutateAsync: ReturnType<typeof vi.fn> }) => ({
      isPending: ref(state.pending),
      mutateAsync: state.mutateAsync,
    });
    return {
      createYear: mutation(mocks.operations.createYear),
      updateYear: mutation(mocks.operations.updateYear),
      deleteYear: mutation(mocks.operations.deleteYear),
      createVersion: mutation(mocks.operations.createVersion),
      updateVersion: mutation(mocks.operations.updateVersion),
      deleteVersion: mutation(mocks.operations.deleteVersion),
      createObjective: mutation(mocks.operations.createObjective),
      updateObjective: mutation(mocks.operations.updateObjective),
      deleteObjective: mutation(mocks.operations.deleteObjective),
      reorderObjectives: mutation(mocks.operations.reorderObjectives),
      moveObjective: mutation(mocks.operations.moveObjective),
      createLabel: mutation(mocks.operations.createLabel),
      updateLabel: mutation(mocks.operations.updateLabel),
      deleteLabel: mutation(mocks.operations.deleteLabel),
    };
  },
}));

vi.mock("@services/swal/SwalService", () => ({
  default: { confirm: mocks.confirm, error: mocks.error },
}));
vi.mock("vue-sonner", () => ({ toast: { success: mocks.success } }));

const platform = { id: "label-1", name: "Plataforma", color: "#b0669f" };
const objective1 = {
  id: "objective-1",
  versionId: "version-1",
  title: "Publicar",
  description: "Salida pública",
  labelId: "label-1",
  completed: false,
  order: 0,
  label: platform,
};
const objective2 = {
  id: "objective-2",
  versionId: "version-1",
  title: "Documentar",
  description: "",
  labelId: null,
  order: 1,
  label: null,
};
const version1 = {
  id: "version-1",
  yearId: "year-2026",
  name: "v1.0",
  order: 0,
  objectives: [objective1, objective2],
};
const version2 = {
  id: "version-2",
  yearId: "year-2026",
  name: "v1.1",
  order: 1,
  objectives: [],
};
const versionOld = {
  id: "version-old",
  yearId: "year-2025",
  name: "v0.9",
  order: 0,
  objectives: [
    {
      id: "objective-old",
      versionId: "version-old",
      title: "Antiguo",
      description: "",
      labelId: null,
      completed: false,
      order: 0,
      label: null,
    },
  ],
};
const years = [
  { id: "year-2026", year: 2026, versions: [version1, version2] },
  { id: "year-2025", year: 2025, versions: [versionOld] },
];

function resetOperationMocks() {
  for (const operation of Object.values(mocks.operations)) {
    operation.pending = false;
    operation.mutateAsync.mockReset();
  }
  mocks.operations.createYear.mutateAsync.mockResolvedValue({
    result: { id: "year-2027", year: 2027, versions: [] },
  });
  mocks.operations.updateYear.mutateAsync.mockResolvedValue({ result: years[0] });
  mocks.operations.deleteYear.mutateAsync.mockResolvedValue({ id: "year-2026" });
  mocks.operations.createVersion.mutateAsync.mockResolvedValue({
    result: { id: "version-3", yearId: "year-2026", name: "v2.0", order: 2, objectives: [] },
  });
  mocks.operations.updateVersion.mutateAsync.mockResolvedValue({ result: version1 });
  mocks.operations.deleteVersion.mutateAsync.mockResolvedValue({ id: "version-1" });
  mocks.operations.createObjective.mutateAsync.mockResolvedValue({ result: objective1 });
  mocks.operations.updateObjective.mutateAsync.mockResolvedValue({ result: objective1 });
  mocks.operations.deleteObjective.mutateAsync.mockResolvedValue({ id: "objective-1" });
  mocks.operations.reorderObjectives.mutateAsync.mockResolvedValue({ result: [] });
  mocks.operations.moveObjective.mutateAsync.mockResolvedValue({ result: objective1 });
  mocks.operations.createLabel.mutateAsync.mockResolvedValue({ result: platform });
  mocks.operations.updateLabel.mutateAsync.mockResolvedValue({ result: platform });
  mocks.operations.deleteLabel.mutateAsync.mockResolvedValue({ id: "label-1" });
}

function render() {
  return mount(RoadmapManagementView, { global: { stubs: { Teleport: true } } });
}

function findButton(wrapper: ReturnType<typeof render>, text: string) {
  const button = wrapper.findAll("button").find((item) => item.text().includes(text));
  if (!button) throw new Error(`Missing button: ${text}`);
  return button;
}

describe("RoadmapManagementView", () => {
  beforeEach(() => {
    mocks.roadmapState.data = years;
    mocks.roadmapState.isPending = false;
    mocks.roadmapState.isError = false;
    mocks.roadmapState.isSuccess = true;
    mocks.roadmapState.isFetching = false;
    mocks.roadmapState.error = null;
    mocks.roadmapState.refetch.mockReset().mockResolvedValue(undefined);
    mocks.labelsState.data = [platform];
    mocks.labelsState.isPending = false;
    mocks.labelsState.isError = false;
    mocks.labelsState.isSuccess = true;
    mocks.labelsState.isFetching = false;
    mocks.labelsState.error = null;
    mocks.labelsState.refetch.mockReset().mockResolvedValue(undefined);
    resetOperationMocks();
    mocks.confirm.mockReset().mockResolvedValue({ isConfirmed: true });
    mocks.success.mockReset();
    mocks.error.mockReset();
  });

  it("renders initial loading, error with retry, and an actionable empty state", async () => {
    mocks.roadmapState.data = undefined;
    mocks.roadmapState.isPending = true;
    mocks.roadmapState.isFetching = true;
    mocks.roadmapState.isSuccess = false;
    mocks.labelsState.data = undefined;
    mocks.labelsState.isPending = true;
    mocks.labelsState.isSuccess = false;
    let wrapper = render();
    expect(wrapper.text()).toContain("Cargando Roadmap…");
    wrapper.unmount();

    mocks.roadmapState.isPending = false;
    mocks.roadmapState.isFetching = false;
    mocks.roadmapState.isError = true;
    mocks.roadmapState.error = { isAxiosError: true, response: { status: 500, data: {} } };
    mocks.labelsState.isPending = false;
    mocks.labelsState.isSuccess = true;
    mocks.labelsState.data = [platform];
    wrapper = render();
    expect(wrapper.get('[role="alert"]').text()).toContain("No se pudo completar la operación");
    await wrapper.get('[role="alert"] button').trigger("click");
    expect(mocks.roadmapState.refetch).toHaveBeenCalledTimes(1);
    expect(mocks.labelsState.refetch).toHaveBeenCalledTimes(1);
    wrapper.unmount();

    mocks.roadmapState.isError = false;
    mocks.roadmapState.error = null;
    mocks.roadmapState.data = [];
    mocks.labelsState.data = [];
    wrapper = render();
    expect(wrapper.text()).toContain("Aún no hay años");
    await findButton(wrapper, "Crear primer año").trigger("click");
    expect(wrapper.find("#roadmap-year-dialog-title").exists()).toBe(true);
    wrapper.unmount();
  });

  it("shows the hierarchy and handles year CRUD with cascade confirmation", async () => {
    const wrapper = render();
    expect(wrapper.text()).toContain("2026");
    expect(wrapper.text()).toContain("2025");
    expect(wrapper.text()).toContain("v1.0");
    expect(wrapper.text()).toContain("2 objetivos");
    expect(wrapper.text()).toContain("Publicar");
    expect(wrapper.text()).toContain("Plataforma");
    expect(wrapper.text()).toContain("Salida pública");

    await findButton(wrapper, "Nuevo año").trigger("click");
    await wrapper.get("#roadmap-year-input").setValue("2027");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.createYear.mutateAsync).toHaveBeenCalledWith({ year: 2027 });
    expect(mocks.success).toHaveBeenCalledWith("Año creado.");
    expect(wrapper.find("#roadmap-year-dialog-title").exists()).toBe(false);

    await wrapper.get('button[aria-label="Editar año 2026"]').trigger("click");
    await wrapper.get("#roadmap-year-input").setValue("2028");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.updateYear.mutateAsync).toHaveBeenCalledWith({
      id: "year-2026",
      input: { year: 2028 },
    });

    await wrapper.get('button[aria-label="Eliminar año 2026"]').trigger("click");
    await flushPromises();
    expect(mocks.confirm).toHaveBeenCalledWith(
      "¿Eliminar el año 2026?",
      expect.stringContaining("versiones y objetivos"),
      expect.any(String),
      expect.any(String)
    );
    expect(mocks.operations.deleteYear.mutateAsync).toHaveBeenCalledWith("year-2026");
    wrapper.unmount();
  });

  it("keeps the year dialog open with a recoverable conflict error", async () => {
    mocks.operations.createYear.mutateAsync.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: {} },
    });
    const wrapper = render();
    await findButton(wrapper, "Nuevo año").trigger("click");
    await wrapper.get("#roadmap-year-input").setValue("2026");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(wrapper.text()).toContain("Ya existe un año con ese valor.");
    expect(wrapper.find("#roadmap-year-dialog-title").exists()).toBe(true);
    wrapper.unmount();
  });

  it("creates, edits, reorders and removes versions with objective cascade copy", async () => {
    const wrapper = render();
    await findButton(wrapper, "Nueva versión").trigger("click");
    await wrapper.get("#roadmap-version-name").setValue("v2.0");
    await wrapper.get("#roadmap-version-target-date").setValue("2027-03-15");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.createVersion.mutateAsync).toHaveBeenCalledWith({
      yearId: "year-2026",
      input: { name: "v2.0", targetDate: "2027-03-15" },
    });

    await wrapper.get('button[aria-label="Editar versión v1.0"]').trigger("click");
    await wrapper.get("#roadmap-version-name").setValue("v1.2");
    await wrapper.get("#roadmap-version-target-date").setValue("");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.updateVersion.mutateAsync).toHaveBeenCalledWith({
      id: "version-1",
      input: { name: "v1.2", targetDate: null },
    });

    await wrapper.get('button[aria-label="Bajar v1.0"]').trigger("click");
    await flushPromises();
    expect(mocks.operations.updateVersion.mutateAsync).toHaveBeenCalledWith({
      id: "version-1",
      input: { order: 1 },
    });

    await wrapper.get('button[aria-label="Eliminar versión v1.0"]').trigger("click");
    await flushPromises();
    expect(mocks.confirm).toHaveBeenCalledWith(
      "¿Eliminar la versión «v1.0»?",
      expect.stringContaining("2 objetivos"),
      expect.any(String),
      expect.any(String)
    );
    expect(mocks.operations.deleteVersion.mutateAsync).toHaveBeenCalledWith("version-1");
    wrapper.unmount();
  });

  it("handles objective creation, editing, reorder, cross-year move and deletion", async () => {
    const wrapper = render();
    await findButton(wrapper, "Nuevo objetivo").trigger("click");
    await wrapper.get("#roadmap-objective-title").setValue("Nuevo objetivo");
    await wrapper.get("#roadmap-objective-description").setValue("Descripción");
    await wrapper.get("#roadmap-objective-label").setValue("label-1");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.createObjective.mutateAsync).toHaveBeenCalledWith({
      versionId: "version-1",
      input: {
        title: "Nuevo objetivo",
        description: "Descripción",
        labelId: "label-1",
        completed: false,
      },
    });

    await wrapper.get('button[aria-label="Editar objetivo Publicar"]').trigger("click");
    await wrapper.get("#roadmap-objective-label").setValue("");
    await wrapper.get("#roadmap-objective-completed").setValue(true);
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.updateObjective.mutateAsync).toHaveBeenCalledWith({
      id: "objective-1",
      input: {
        title: "Publicar",
        description: "Salida pública",
        labelId: null,
        completed: true,
      },
    });

    await wrapper.get('button[aria-label="Bajar objetivo Publicar"]').trigger("click");
    await flushPromises();
    expect(mocks.operations.reorderObjectives.mutateAsync).toHaveBeenCalledWith({
      versionId: "version-1",
      objectiveIds: ["objective-2", "objective-1"],
    });

    await wrapper
      .get('button[aria-label="Mover objetivo Publicar a otra versión"]')
      .trigger("click");
    await wrapper.get("#roadmap-move-year").setValue("year-2025");
    await wrapper.get("#roadmap-move-position").setValue("0");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.moveObjective.mutateAsync).toHaveBeenCalledWith({
      id: "objective-1",
      input: { versionId: "version-old", order: 0 },
    });

    await wrapper.get('button[aria-label="Eliminar objetivo Publicar"]').trigger("click");
    await flushPromises();
    expect(mocks.operations.deleteObjective.mutateAsync).toHaveBeenCalledWith("objective-1");
    wrapper.unmount();
  });

  it("manages labels globally and explains the delete effect on objectives", async () => {
    const wrapper = render();
    await findButton(wrapper, "Etiquetas").trigger("click");
    expect(wrapper.text()).toContain("Etiquetas");
    await wrapper.get("[data-initial-focus]").trigger("click");
    await wrapper.get("#roadmap-label-name").setValue("Producto");
    await wrapper.get("#roadmap-label-color").setValue("#123456");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.createLabel.mutateAsync).toHaveBeenCalledWith({
      name: "Producto",
      color: "#123456",
    });

    await wrapper.get('button[aria-label="Editar etiqueta Plataforma"]').trigger("click");
    await wrapper.get("#roadmap-label-name").setValue("Plataforma 2");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.operations.updateLabel.mutateAsync).toHaveBeenCalledWith({
      id: "label-1",
      input: { name: "Plataforma 2", color: "#b0669f" },
    });

    await wrapper.get('button[aria-label="Eliminar etiqueta Plataforma"]').trigger("click");
    await flushPromises();
    expect(mocks.confirm).toHaveBeenCalledWith(
      "¿Eliminar la etiqueta «Plataforma»?",
      expect.stringContaining("sin etiqueta"),
      expect.any(String),
      expect.any(String)
    );
    expect(mocks.operations.deleteLabel.mutateAsync).toHaveBeenCalledWith("label-1");
    wrapper.unmount();
  });

  it("reports reorder conflicts inline and refreshes the tree", async () => {
    mocks.operations.updateVersion.mutateAsync.mockRejectedValueOnce({
      isAxiosError: true,
      response: { status: 409, data: {} },
    });
    const wrapper = render();
    await wrapper.get('button[aria-label="Bajar v1.0"]').trigger("click");
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain("El orden cambió");
    expect(mocks.roadmapState.refetch).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("disables mutating controls while an operation is pending", () => {
    mocks.operations.updateVersion.pending = true;
    const wrapper = render();
    expect(wrapper.get('button[aria-label="Bajar v1.0"]').attributes("disabled")).toBeDefined();
    expect(
      wrapper.get('button[aria-label="Eliminar versión v1.0"]').attributes("disabled")
    ).toBeDefined();
    wrapper.unmount();
  });
});
