// @vitest-environment happy-dom
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/modules/identity/auth";
import type { AdministrativeTop } from "../../types/top";
import TopsManagementView from "./TopsManagementView.vue";

const apiMocks = vi.hoisted(() => ({
  getAdministrativeTops: vi.fn(),
  getAdministrativeTop: vi.fn(),
  createAdministrativeTop: vi.fn(),
  updateAdministrativeTop: vi.fn(),
  deleteAdministrativeTop: vi.fn(),
  uploadTopReelCover: vi.fn(),
  deleteTopReelCover: vi.fn(),
}));
const { getAdministrativeTops } = apiMocks;
vi.mock("../../api/topsApi", () => apiMocks);

function makeTop(status: AdministrativeTop["status"], isPublished: boolean): AdministrativeTop {
  return {
    id: `${status}-${isPublished}`,
    title: `Top ${status} ${isPublished}`,
    date: "2026-01-01",
    editionYear: 2026,
    status,
    discId: "disc-1",
    disc: { id: "disc-1", name: "Disco de ejemplo", artistName: "Artista", image: null },
    articleUrl: null,
    instagramUrl: null,
    reelCoverUrl: null,
    isPublished,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("TopsManagementView", () => {
  let queryClient: QueryClient;
  let pinia: ReturnType<typeof createPinia>;
  let wrapper: ReturnType<typeof mount>;

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    useAuthStore().$patch({
      authStatus: "authenticated",
      userId: "editor-1",
      role: "riffvalley",
      token: "token",
    });
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    wrapper?.unmount();
    queryClient.clear();
    vi.useRealTimers();
  });

  function render() {
    wrapper = mount(TopsManagementView, {
      global: { plugins: [pinia, [VueQueryPlugin, { queryClient }]] },
    });
  }

  it("renders all public and internal status combinations separately", async () => {
    getAdministrativeTops
      .mockReset()
      .mockResolvedValue([
        makeTop("scheduled", false),
        makeTop("scheduled", true),
        makeTop("published", false),
        makeTop("published", true),
      ]);
    render();
    await flushPromises();

    await vi.waitFor(() => expect(wrapper.findAll("tbody tr")).toHaveLength(4));
    const rows = wrapper.findAll("tbody tr");
    const expected = [
      ["Programado", "Pendiente", "fa-circle-question"],
      ["Programado", "Confirmado", "fa-check"],
      ["Publicado", "Pendiente", "fa-circle-question"],
      ["Publicado", "Confirmado", "fa-check"],
    ];
    rows.forEach((row, index) => {
      const cells = row.findAll("td");
      expect(cells[3]?.text()).toBe(expected[index]?.[0]);
      expect(cells[4]?.get("button").attributes("aria-pressed")).toBe(
        String(expected[index]?.[1] === "Confirmado")
      );
      expect(cells[4]?.get("i").classes()).toContain(expected[index]?.[2]);
      expect(cells[5]?.get('[aria-label^="Editar "]').get("i").classes()).toContain(
        "fa-pen-to-square"
      );
      expect(cells[5]?.get('[aria-label^="Eliminar "]').get("i").classes()).toContain(
        "fa-trash-can"
      );
    });
  });

  it("shows the empty result state for an empty API array", async () => {
    getAdministrativeTops.mockReset().mockResolvedValue([]);
    render();
    await flushPromises();

    await vi.waitFor(() => expect(wrapper.text()).toContain("Todavía no hay Tops para"));
    expect(wrapper.find("table").exists()).toBe(false);
  });

  it("shows only the year selector and sends the selected year to the backend", async () => {
    getAdministrativeTops.mockReset().mockResolvedValue([]);
    render();
    await flushPromises();
    await vi.waitFor(() => expect(getAdministrativeTops).toHaveBeenCalled());

    await wrapper.get("#tops-year").setValue("2025");
    await vi.waitFor(() =>
      expect(getAdministrativeTops).toHaveBeenLastCalledWith(
        { year: 2025 },
        expect.any(AbortSignal)
      )
    );
    expect(wrapper.find("#tops-search").exists()).toBe(false);
    expect(wrapper.find("#tops-confirmation").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Gestión anual de Tops");
  }, 5000);

  it("shows a recoverable error when the API fails", async () => {
    getAdministrativeTops.mockReset().mockRejectedValue(new Error("offline"));
    render();

    await vi.waitFor(
      () =>
        expect(wrapper.get('[role="alert"]').text()).toContain("No se pudieron cargar los Tops"),
      {
        timeout: 5000,
      }
    );
    expect(wrapper.get('[role="alert"] button').text()).toBe("Reintentar");
  }, 6000);

  it("toggles the internal confirmation with PATCH and reflects the backend response", async () => {
    const top = makeTop("scheduled", false);
    const confirmed = { ...top, isPublished: true };
    getAdministrativeTops.mockReset().mockResolvedValueOnce([top]).mockResolvedValue([confirmed]);
    apiMocks.updateAdministrativeTop.mockResolvedValue(confirmed);
    render();
    await flushPromises();

    const toggle = wrapper.get('button[aria-label="Confirmar Top scheduled false"]');
    await toggle.trigger("click");

    await vi.waitFor(() =>
      expect(apiMocks.updateAdministrativeTop).toHaveBeenCalledWith(top.id, { isPublished: true })
    );
    await vi.waitFor(() =>
      expect(
        wrapper
          .get('button[aria-label="Quitar confirmación de Top scheduled false"]')
          .attributes("aria-pressed")
      ).toBe("true")
    );
  });

  it("shows an inline error and keeps the confirmation unchanged when the PATCH fails", async () => {
    const top = makeTop("scheduled", false);
    getAdministrativeTops.mockReset().mockResolvedValue([top]);
    apiMocks.updateAdministrativeTop.mockRejectedValue(new Error("offline"));
    render();
    await flushPromises();

    await wrapper.get('button[aria-label="Confirmar Top scheduled false"]').trigger("click");

    await vi.waitFor(() =>
      expect(wrapper.get('[role="alert"]').text()).toContain(
        "No se pudo actualizar la confirmación interna"
      )
    );
    expect(
      wrapper.get('button[aria-label="Confirmar Top scheduled false"]').attributes("aria-pressed")
    ).toBe("false");
  });
});
