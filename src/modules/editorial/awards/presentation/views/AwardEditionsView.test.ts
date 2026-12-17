// @vitest-environment happy-dom
import { defineComponent, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AwardEditionsView from "./AwardEditionsView.vue";

const mocks = vi.hoisted(() => ({
  genres: [],
  editions: [],
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  confirm: vi.fn(),
  success: vi.fn(),
}));
vi.mock("vue-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("vue-router")>();
  return { ...actual, useRoute: () => ({ params: { genreId: "genre-1" } }) };
});
vi.mock("../../application/awardsQueries", () => ({
  useAwardGenreQuery: () => ({
    data: ref({ id: "genre-1", title: "Disco del año", description: "", editions: mocks.editions }),
    isPending: ref(false),
    isError: ref(false),
    error: ref(null),
    refetch: vi.fn(),
  }),
  useAwardEditionsQuery: () => ({
    data: ref(mocks.editions),
    isPending: ref(false),
    isError: ref(false),
    error: ref(null),
    refetch: vi.fn(),
  }),
}));
vi.mock("../../application/awardsOperations", () => ({
  useAwardsOperations: () => ({
    createEdition: { isPending: ref(false), mutateAsync: mocks.create },
    updateEdition: { isPending: ref(false), mutateAsync: mocks.update },
    removeEdition: { mutateAsync: mocks.remove },
  }),
}));
vi.mock("@services/swal/SwalService", () => ({
  default: { confirm: mocks.confirm, error: vi.fn() },
}));
vi.mock("vue-sonner", () => ({ toast: { success: mocks.success } }));
const RouterLinkStub = defineComponent({
  props: { to: { type: [String, Object], required: true } },
  template: "<a :data-to='to'><slot /></a>",
});
const editions = [
  { id: "e25", year: 2025, isPublished: false, discCount: 3 },
  { id: "e26", year: 2026, isPublished: true, discCount: 10 },
];
function render() {
  return mount(AwardEditionsView, { global: { stubs: { RouterLink: RouterLinkStub } } });
}

describe("AwardEditionsView", () => {
  beforeEach(() => {
    mocks.editions = editions;
    mocks.create.mockReset().mockResolvedValue({
      id: "new",
      awardGenreId: "genre-1",
      year: 2027,
      isPublished: false,
      discs: [],
    });
    mocks.update.mockReset().mockResolvedValue({
      id: "e26",
      awardGenreId: "genre-1",
      year: 2024,
      isPublished: true,
      discs: [],
    });
    mocks.remove.mockReset();
    mocks.confirm.mockReset().mockResolvedValue({ isConfirmed: true });
    mocks.success.mockReset();
  });

  it("shows editions ordered by year, publication status, and selection count", () => {
    const wrapper = render();
    const years = wrapper.findAll("li").map((row) => row.text().match(/202[56]/)?.[0]);
    expect(years).toEqual(["2026", "2025"]);
    expect(wrapper.text()).toContain("Publicado");
    expect(wrapper.text()).toContain("3 / 10 discos seleccionados");
    expect(wrapper.find('[data-to="/awards/genre-1/editions/e26"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it("creates drafts and presents duplicate-year conflicts from the API", async () => {
    mocks.create.mockRejectedValueOnce({ isAxiosError: true, response: { status: 409, data: {} } });
    const wrapper = render();
    await wrapper.get("button").trigger("click");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.create).toHaveBeenCalledWith({ genreId: "genre-1", input: { year: 2026 } });
    expect(wrapper.text()).toContain("Ya existe una edición con ese año para este género premio.");
    wrapper.unmount();
  });

  it("edits an edition year through the backend contract", async () => {
    const wrapper = render();
    await wrapper.get('[aria-label="Editar año 2026"]').trigger("click");
    await wrapper.get("#award-edition-year").setValue("2024");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(mocks.update).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "e26",
      input: { year: 2024 },
    });
    wrapper.unmount();
  });

  it("confirms that removing an edition deletes its selection", async () => {
    const wrapper = render();
    await wrapper.get('[aria-label="Eliminar edición 2026"]').trigger("click");
    await flushPromises();
    expect(mocks.confirm).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining("selección editorial"),
      expect.any(String),
      expect.any(String)
    );
    expect(mocks.remove).toHaveBeenCalledWith({ genreId: "genre-1", editionId: "e26" });
    wrapper.unmount();
  });
});
