// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { RoadmapYear } from "../../types/roadmap";
import RoadmapLabelManager from "./RoadmapLabelManager.vue";
import RoadmapObjectivesPanel from "./RoadmapObjectivesPanel.vue";
import RoadmapVersionPanel from "./RoadmapVersionPanel.vue";
import RoadmapYearPanel from "./RoadmapYearPanel.vue";

const years: RoadmapYear[] = [
  {
    id: "year-2026",
    year: 2026,
    versions: [
      {
        id: "version-1",
        yearId: "year-2026",
        name: "v1.0",
        targetDate: "2027-03-15",
        order: 0,
        objectives: [
          {
            id: "objective-1",
            versionId: "version-1",
            title: "Publicar",
            description: "Salida pública",
            labelId: "label-1",
            completed: true,
            order: 0,
            label: { id: "label-1", name: "Plataforma", color: "#b0669f" },
          },
          {
            id: "objective-2",
            versionId: "version-1",
            title: "Mejorar",
            description: "",
            labelId: null,
            completed: false,
            order: 1,
            label: null,
          },
        ],
      },
      {
        id: "version-2",
        yearId: "year-2026",
        name: "v1.1",
        targetDate: null,
        order: 1,
        objectives: [],
      },
    ],
  },
];

describe("Roadmap panels", () => {
  it("renders years, counts and emits selection and CRUD intentions", async () => {
    const wrapper = mount(RoadmapYearPanel, {
      props: { years, selectedYearId: "year-2026", busy: false },
    });
    expect(wrapper.text()).toContain("2026");
    expect(wrapper.text()).toContain("2 versiones");
    const selected = wrapper.get('button[aria-current="true"]');
    await selected.trigger("click");
    expect(wrapper.emitted("select")).toEqual([["year-2026"]]);
    await wrapper.get('button[aria-label="Crear año"]').trigger("click");
    expect(wrapper.emitted("create")).toHaveLength(1);
    await wrapper.get('button[aria-label="Editar año 2026"]').trigger("click");
    expect(wrapper.emitted("edit")?.[0]?.[0]).toEqual(years[0]);
    await wrapper.get('button[aria-label="Eliminar año 2026"]').trigger("click");
    expect(wrapper.emitted("remove")?.[0]?.[0]).toEqual(years[0]);
  });

  it("renders versions with accessible reorder bounds and objective counts", async () => {
    const wrapper = mount(RoadmapVersionPanel, {
      props: {
        year: years[0] ?? null,
        selectedVersionId: "version-1",
        busy: false,
      },
    });
    expect(wrapper.text()).toContain("2 objetivos");
    expect(wrapper.text()).toContain("v1.0");
    expect(wrapper.text()).toContain("2027-03-15");
    expect(wrapper.get('button[aria-label="Subir v1.0"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="Bajar v1.0"]').attributes("disabled")).toBeUndefined();
    await wrapper.get('button[aria-label="Bajar v1.0"]').trigger("click");
    expect(wrapper.emitted("move")?.[0]).toEqual([years[0]?.versions[0], 1]);

    expect(wrapper.get('button[aria-label="Bajar v1.1"]').attributes("disabled")).toBeDefined();
    expect(wrapper.get('button[aria-label="Subir v1.1"]').attributes("disabled")).toBeUndefined();
    await wrapper.get('button[aria-label="Editar versión v1.0"]').trigger("click");
    expect(wrapper.emitted("edit")?.[0]?.[0]).toEqual(years[0]?.versions[0]);
    await wrapper.get('button[aria-label="Eliminar versión v1.0"]').trigger("click");
    expect(wrapper.emitted("remove")?.[0]?.[0]).toEqual(years[0]?.versions[0]);
  });

  it("renders objectives with label name and emits reorder, move and CRUD actions", async () => {
    const version = years[0]?.versions[0] ?? null;
    const wrapper = mount(RoadmapObjectivesPanel, {
      props: { version, busy: false, canMove: true },
    });
    expect(wrapper.text()).toContain("Publicar");
    expect(wrapper.text()).toContain("Plataforma");
    expect(wrapper.text()).toContain("Sin etiqueta");
    expect(wrapper.text()).toContain("Salida pública");
    expect(wrapper.text()).toContain("Cumplido");
    expect(wrapper.text()).toContain("Pendiente");
    expect(
      wrapper.get('button[aria-label="Subir objetivo Publicar"]').attributes("disabled")
    ).toBeDefined();
    expect(
      wrapper.get('button[aria-label="Bajar objetivo Publicar"]').attributes("disabled")
    ).toBeUndefined();

    await wrapper.get('button[aria-label="Bajar objetivo Publicar"]').trigger("click");
    expect(wrapper.emitted("move")?.[0]).toEqual([version?.objectives[0], 1]);
    await wrapper
      .get('button[aria-label="Mover objetivo Publicar a otra versión"]')
      .trigger("click");
    expect(wrapper.emitted("move-destination")?.[0]?.[0]).toEqual(version?.objectives[0]);
    await wrapper.get('button[aria-label="Editar objetivo Publicar"]').trigger("click");
    expect(wrapper.emitted("edit")?.[0]?.[0]).toEqual(version?.objectives[0]);
    await wrapper.get('button[aria-label="Eliminar objetivo Publicar"]').trigger("click");
    expect(wrapper.emitted("remove")?.[0]?.[0]).toEqual(version?.objectives[0]);
  });

  it("disables moving objectives when no destination version exists", () => {
    const wrapper = mount(RoadmapObjectivesPanel, {
      props: { version: years[0]?.versions[0] ?? null, busy: false, canMove: false },
    });
    expect(
      wrapper
        .get('button[aria-label="Mover objetivo Publicar a otra versión"]')
        .attributes("disabled")
    ).toBeDefined();
  });

  it("lists labels, confirms destructive intent and exposes retry on error", async () => {
    const labels = [
      { id: "label-1", name: "Plataforma", color: "#b0669f" },
      { id: "label-2", name: "Legacy", color: "not-a-color" },
    ];
    const wrapper = mount(RoadmapLabelManager, {
      props: { labels, busy: false, loading: false, error: "Error de red" },
      global: { stubs: { Teleport: true } },
    });
    expect(wrapper.text()).toContain("Plataforma");
    expect(wrapper.text()).toContain("Legacy");
    expect(wrapper.text()).toContain("sin etiqueta");
    expect(wrapper.get('[role="alert"]').text()).toContain("Error de red");
    await wrapper.get('[role="alert"] button').trigger("click");
    expect(wrapper.emitted("retry")).toHaveLength(1);
    await wrapper.get('button[aria-label="Editar etiqueta Plataforma"]').trigger("click");
    expect(wrapper.emitted("edit")?.[0]?.[0]).toEqual(labels[0]);
    await wrapper.get('button[aria-label="Eliminar etiqueta Plataforma"]').trigger("click");
    expect(wrapper.emitted("remove")?.[0]?.[0]).toEqual(labels[0]);
    await wrapper.get("button[data-initial-focus]").trigger("click");
    expect(wrapper.emitted("create")).toHaveLength(1);
  });
});
