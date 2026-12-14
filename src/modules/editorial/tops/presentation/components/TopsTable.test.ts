// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TopsTable from "./TopsTable.vue";
import type { AdministrativeTop, TopStatus } from "../../types/top";

function makeTop(
  status: TopStatus,
  isPublished: boolean,
  image: string | null = null
): AdministrativeTop {
  return {
    id: `${status}-${isPublished}`,
    title: `Top ${status} ${isPublished}`,
    date: "2026-01-01",
    editionYear: 2026,
    status,
    discId: "disc-1",
    disc: { id: "disc-1", name: "Disco de ejemplo", artistName: "Artista de ejemplo", image },
    articleUrl: null,
    instagramUrl: null,
    reelCoverUrl: null,
    isPublished,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("TopsTable", () => {
  it.each([
    ["scheduled", false, "Programado", "Pendiente", "fa-circle-question"],
    ["scheduled", true, "Programado", "Confirmado", "fa-check"],
    ["published", false, "Publicado", "Pendiente", "fa-circle-question"],
    ["published", true, "Publicado", "Confirmado", "fa-check"],
  ] as const)(
    "shows public status %s independently from internal confirmation %s",
    (status, isPublished, publicLabel, confirmationLabel, confirmationIcon) => {
      const wrapper = mount(TopsTable, {
        props: { tops: [makeTop(status, isPublished)] },
      });
      const row = wrapper.get("tbody tr");
      const cells = row.findAll("td");

      expect(cells[3]?.text()).toBe(publicLabel);
      expect(cells[4]?.get("button").attributes("aria-pressed")).toBe(String(isPublished));
      expect(cells[4]?.get("button").attributes("aria-label")).toBe(
        isPublished
          ? `Quitar confirmación de Top ${status} ${isPublished}`
          : `Confirmar Top ${status} ${isPublished}`
      );
      expect(cells[4]?.get("i").classes()).toContain(confirmationIcon);
      expect(cells[5]?.get('[aria-label^="Editar "]').get("i").classes()).toContain(
        "fa-pen-to-square"
      );
      expect(cells[5]?.get('[aria-label^="Eliminar "]').get("i").classes()).toContain(
        "fa-trash-can"
      );
      expect(wrapper.get("thead").text()).toContain("Confirmación");
      expect(wrapper.get("thead").text()).not.toContain("Confirmación interna");
    }
  );

  it("emits the confirmation toggle and disables it while an operation is pending", async () => {
    const top = makeTop("scheduled", false);
    const wrapper = mount(TopsTable, {
      props: { tops: [top] },
    });
    await wrapper.get('button[aria-label^="Confirmar "]').trigger("click");
    expect(wrapper.emitted("toggle-confirmation")?.[0]).toEqual([top]);

    await wrapper.setProps({ busy: true });
    expect(wrapper.get('button[aria-label^="Confirmar "]').attributes("disabled")).toBeDefined();
  });

  it("shows a named placeholder when the associated disc has no cover and formats the calendar date", () => {
    const wrapper = mount(TopsTable, {
      props: { tops: [makeTop("scheduled", false)] },
    });

    expect(wrapper.get('[role="img"]').attributes("aria-label")).toBe(
      "Sin portada para Disco de ejemplo"
    );
    expect(wrapper.text()).toContain("1 de enero de 2026");
    expect(wrapper.text()).toContain("Artista de ejemplo");
  });

  it("uses the provided disc image as the cover projection", () => {
    const wrapper = mount(TopsTable, {
      props: { tops: [makeTop("published", true, "https://example.test/cover.jpg")] },
    });

    expect(wrapper.get("tbody img").attributes()).toMatchObject({
      src: "https://example.test/cover.jpg",
      alt: "Portada de Disco de ejemplo",
      loading: "lazy",
    });
  });
});
