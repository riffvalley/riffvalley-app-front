// @vitest-environment happy-dom
import { computed, ref } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AwardEditionView from "./AwardEditionView.vue";
import type { AwardEdition, AwardEditionDisc } from "../../types/award";

const mocks = vi.hoisted(() => ({
  genre: { value: { id: "genre-1", title: "Premio", description: "", editions: [] } },
  edition: { value: null as AwardEdition | null },
  queryError: { value: null as unknown },
  replace: vi.fn(),
  update: vi.fn(),
  confirm: vi.fn(),
  success: vi.fn(),
  searchResults: { value: { artists: [], discs: [] } as { artists: []; discs: unknown[] } },
}));

vi.mock("vue-router", () => ({
  useRoute: () => ({ params: { genreId: "genre-1", editionId: "edition-1" } }),
  onBeforeRouteLeave: vi.fn(),
  onBeforeRouteUpdate: vi.fn(),
}));
vi.mock("vue-sonner", () => ({ toast: { success: mocks.success } }));
vi.mock("@/services/swal/SwalService", () => ({
  default: { confirm: mocks.confirm, error: vi.fn() },
}));
vi.mock("@/modules/catalog/discs", () => ({
  useDiscListSuggestions: () => ({
    suggestions: computed(() => mocks.searchResults.value),
    isFetching: ref(false),
    isDebouncing: ref(false),
    error: ref(null),
    retry: vi.fn(),
  }),
}));
vi.mock("../../application/awardsQueries", () => ({
  useAwardGenreQuery: () => ({
    data: computed(() => mocks.genre.value),
    isPending: ref(false),
    isError: ref(false),
    error: ref(null),
    refetch: vi.fn(),
  }),
  useAwardEditionQuery: () => ({
    data: computed(() => mocks.edition.value),
    isPending: ref(false),
    isError: ref(false),
    error: computed(() => mocks.queryError.value),
    refetch: vi.fn(),
  }),
}));
vi.mock("../../application/awardsOperations", () => ({
  useAwardsOperations: () => ({
    replaceEditionDiscs: { isPending: ref(false), mutateAsync: mocks.replace },
    updateEdition: { isPending: ref(false), mutateAsync: mocks.update },
  }),
}));

function disc(id: string, position: number): AwardEditionDisc {
  return {
    id,
    name: `Disco ${id}`,
    image: `/${id}.jpg`,
    link: null,
    position,
    artist: { id: `artist-${id}`, name: `Artista ${id}`, country: null },
  };
}

function setEdition(discs: AwardEditionDisc[], isPublished = false) {
  mocks.edition.value = {
    id: "edition-1",
    awardGenreId: "genre-1",
    year: 2026,
    isPublished,
    createdAt: "",
    updatedAt: "",
    discs,
  };
}

function mountView() {
  return mount(AwardEditionView, {
    global: {
      stubs: {
        RouterLink: { template: "<a><slot /></a>" },
      },
    },
  });
}

describe("AwardEditionView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.searchResults.value = { artists: [], discs: [] };
    mocks.confirm.mockResolvedValue({ isConfirmed: true });
    mocks.replace.mockResolvedValue(undefined);
    mocks.update.mockResolvedValue(undefined);
    setEdition([disc("a", 1), disc("b", 2)]);
  });

  it("loads persisted discs, reorders locally, and saves the complete ordered array once", async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain("Disco a");
    await wrapper.get('[aria-label="Bajar Disco a"]').trigger("click");
    expect(mocks.replace).not.toHaveBeenCalled();
    const saveButton = wrapper.findAll("button").find((button) => button.text() === "Guardar");
    await saveButton?.trigger("click");
    expect(mocks.replace).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "edition-1",
      discIds: ["b", "a"],
    });
  });

  it("adds a result and disables adding the same disc again", async () => {
    mocks.searchResults.value = {
      artists: [],
      discs: [
        {
          id: "c",
          title: "Disco c",
          artistId: "artist-c",
          artistName: "Artista c",
          image: "/c.jpg",
        },
      ],
    };
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get("#award-disc-search").setValue("disco c");
    await flushPromises();
    await wrapper.get('[role="option"]').trigger("click");
    expect(wrapper.text()).toContain("3 / 10 discos seleccionados");
    await wrapper.get("#award-disc-search").setValue("disco c");
    await flushPromises();
    expect(wrapper.get('[role="option"]').attributes("disabled")).toBeDefined();
  });

  it("removes a draft disc locally and keeps the remaining order", async () => {
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[aria-label="Eliminar Disco a"]').trigger("click");
    expect(wrapper.text()).toContain("1 / 10 discos seleccionados");
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("allows an empty draft selection to be saved as one complete empty array", async () => {
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[aria-label="Eliminar Disco a"]').trigger("click");
    await wrapper.get('[aria-label="Eliminar Disco b"]').trigger("click");
    const saveButton = wrapper.findAll("button").find((button) => button.text() === "Guardar");
    await saveButton?.trigger("click");
    expect(mocks.replace).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "edition-1",
      discIds: [],
    });
  });

  it("prevents adding an eleventh disc", async () => {
    setEdition(
      Array.from({ length: 10 }, (_, index) => disc(`d${index}`, index + 1)),
      false
    );
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.get("#award-disc-search").attributes("disabled")).toBeDefined();
    expect(wrapper.text()).toContain("10 / 10 discos seleccionados");
  });

  it("requires ten persisted discs before offering publication", async () => {
    setEdition([disc("a", 1)]);
    const wrapper = mountView();
    await flushPromises();
    const publish = wrapper.findAll("button").find((button) => button.text() === "Publicar");
    expect(publish?.attributes("disabled")).toBeDefined();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("keeps a published selection at ten discs when saving", async () => {
    setEdition(
      Array.from({ length: 9 }, (_, index) => disc(`d${index}`, index + 1)),
      true
    );
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[aria-label="Bajar Disco d0"]').trigger("click");
    const saveButton = wrapper.findAll("button").find((button) => button.text() === "Guardar");
    expect(saveButton?.attributes("disabled")).toBeDefined();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("keeps local edits available for retry after a save error", async () => {
    mocks.replace.mockRejectedValueOnce(new Error("Error de red"));
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[aria-label="Bajar Disco a"]').trigger("click");
    const saveButton = wrapper.findAll("button").find((button) => button.text() === "Guardar");
    await saveButton?.trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("Error de red");
    expect(wrapper.text()).toContain("Descartar");
    expect(wrapper.text().indexOf("Disco b")).toBeLessThan(wrapper.text().indexOf("Disco a"));
  });

  it("publishes only the persisted ten disc selection after confirmation", async () => {
    setEdition(
      Array.from({ length: 10 }, (_, index) => disc(`d${index}`, index + 1)),
      false
    );
    const wrapper = mountView();
    await flushPromises();
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Publicar")
      ?.trigger("click");
    expect(mocks.confirm).toHaveBeenCalled();
    expect(mocks.update).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "edition-1",
      input: { isPublished: true },
    });
  });

  it("withdraws publication without changing the saved ten disc selection", async () => {
    setEdition(
      Array.from({ length: 10 }, (_, index) => disc(`d${index}`, index + 1)),
      true
    );
    const wrapper = mountView();
    await flushPromises();
    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Retirar publicación")
      ?.trigger("click");
    expect(mocks.update).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "edition-1",
      input: { isPublished: false },
    });
    expect(wrapper.text()).toContain("10 / 10 discos seleccionados");
  });

  it("replaces a published disc at its current position and saves the full list", async () => {
    setEdition(
      Array.from({ length: 10 }, (_, index) => disc(`d${index}`, index + 1)),
      true
    );
    mocks.searchResults.value = {
      artists: [],
      discs: [
        {
          id: "replacement",
          title: "Reemplazo",
          artistId: "artist-r",
          artistName: "Artista R",
          image: null,
        },
      ],
    };
    const wrapper = mountView();
    await flushPromises();
    await wrapper.get('[aria-label="Sustituir Disco d4"]').trigger("click");
    await wrapper.get("#award-disc-search").setValue("reemplazo");
    await flushPromises();
    await wrapper.get('[role="option"]').trigger("click");
    expect(wrapper.text()).toContain("10 / 10 discos seleccionados");
    const saveButton = wrapper.findAll("button").find((button) => button.text() === "Guardar");
    await saveButton?.trigger("click");
    expect(mocks.replace).toHaveBeenCalledWith({
      genreId: "genre-1",
      editionId: "edition-1",
      discIds: ["d0", "d1", "d2", "d3", "replacement", "d5", "d6", "d7", "d8", "d9"],
    });
  });
});
