// @vitest-environment happy-dom
import { defineComponent, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AwardsManagementView from "./AwardsManagementView.vue";

const mocks = vi.hoisted(() => ({
  genres: [],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  confirm: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("../../application/awardsQueries", () => ({
  useAwardGenresQuery: () => ({
    data: ref(mocks.genres),
    isPending: ref(false),
    isError: ref(false),
    isSuccess: ref(true),
    isFetching: ref(false),
    error: ref(null),
    refetch: vi.fn(),
  }),
}));
vi.mock("../../application/awardsOperations", () => ({
  useAwardsOperations: () => ({
    createGenre: { isPending: ref(false), mutateAsync: mocks.create },
    updateGenre: { isPending: ref(false), mutateAsync: mocks.update },
    removeGenre: { mutateAsync: mocks.remove },
  }),
}));
vi.mock("@services/swal/SwalService", () => ({
  default: { confirm: mocks.confirm, error: mocks.error },
}));
vi.mock("vue-sonner", () => ({ toast: { success: mocks.success } }));

const RouterLinkStub = defineComponent({
  props: { to: { type: [String, Object], required: true } },
  template: "<a :data-to='to'><slot /></a>",
});
const genre = {
  id: "genre-1",
  title: "Disco del año",
  description: "Premio editorial",
  editions: [{ id: "edition-1", year: 2026, isPublished: false, discCount: 0 }],
};

function render() {
  return mount(AwardsManagementView, { global: { stubs: { RouterLink: RouterLinkStub } } });
}

describe("AwardsManagementView", () => {
  beforeEach(() => {
    mocks.genres = [];
    mocks.create.mockReset().mockResolvedValue(genre);
    mocks.update.mockReset().mockResolvedValue(genre);
    mocks.remove.mockReset().mockResolvedValue(undefined);
    mocks.confirm.mockReset().mockResolvedValue({ isConfirmed: true });
    mocks.success.mockReset();
    mocks.error.mockReset();
  });

  it("shows an actionable empty state and the create form validates its title", async () => {
    const wrapper = render();
    expect(wrapper.text()).toContain("Aún no hay géneros premio");
    await wrapper.get("button").trigger("click");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("El título es obligatorio.");
    await wrapper.get("input").setValue(" Premio anual ");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.create).toHaveBeenCalledWith({ title: "Premio anual", description: "" });
    wrapper.unmount();
  });

  it("lists counts, opens editions, edits, and confirms cascading removal", async () => {
    mocks.genres = [genre];
    const wrapper = render();
    expect(wrapper.text()).toContain("1 edición");
    expect(wrapper.find('[data-to="/awards/genre-1"]').exists()).toBe(true);
    await wrapper.get('[aria-label="Editar Disco del año"]').trigger("click");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith({
      id: "genre-1",
      input: { title: "Disco del año", description: "Premio editorial" },
    });
    await wrapper.get('[aria-label="Eliminar Disco del año"]').trigger("click");
    await flushPromises();
    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining("No se eliminará ningún disco del catálogo"),
      expect.any(String),
      expect.any(String)
    );
    expect(mocks.remove).toHaveBeenCalledWith("genre-1");
    wrapper.unmount();
  });
});
