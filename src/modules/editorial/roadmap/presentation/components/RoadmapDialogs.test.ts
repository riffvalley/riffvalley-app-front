// @vitest-environment happy-dom
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it } from "vitest";
import type { RoadmapObjective, RoadmapYear } from "../../types/roadmap";
import MoveObjectiveDialog from "./MoveObjectiveDialog.vue";
import RoadmapLabelDialog from "./RoadmapLabelDialog.vue";
import RoadmapObjectiveDialog from "./RoadmapObjectiveDialog.vue";
import RoadmapVersionDialog from "./RoadmapVersionDialog.vue";
import RoadmapYearDialog from "./RoadmapYearDialog.vue";

const labels = [{ id: "label-1", name: "Plataforma", color: "#b0669f" }];
const objective: RoadmapObjective = {
  id: "objective-1",
  versionId: "version-1",
  title: "Publicar",
  description: "Salida pública",
  labelId: "label-1",
  completed: false,
  order: 0,
  label: labels[0] ?? null,
};
const years: RoadmapYear[] = [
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
        objectives: [objective],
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
  {
    id: "year-2025",
    year: 2025,
    versions: [
      {
        id: "version-old",
        yearId: "year-2025",
        name: "v0.9",
        targetDate: null,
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
      },
    ],
  },
];

describe("Roadmap dialogs", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("validates, trims and saves years with a labeled modal dialog", async () => {
    const wrapper = mount(RoadmapYearDialog, {
      props: { year: null, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    expect(wrapper.get('[role="dialog"]').attributes("aria-modal")).toBe("true");
    expect(wrapper.get('[role="dialog"]').attributes("aria-labelledby")).toBe(
      "roadmap-year-dialog-title"
    );
    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("Introduce un año entero");
    const input = wrapper.get("#roadmap-year-input");
    await input.setValue("10000");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("entre 1 y 9999");
    await input.setValue(" 2026 ");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toEqual({ year: 2026 });
    input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flushPromises();
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("validates version names and trims before saving", async () => {
    const wrapper = mount(RoadmapVersionDialog, {
      props: { version: null, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("obligatorio");
    await wrapper.get("#roadmap-version-name").setValue("  v2.0  ");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toEqual({ name: "v2.0", targetDate: null });
    await wrapper.get("#roadmap-version-target-date").setValue("2027-03-15");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[1]?.[0]).toEqual({ name: "v2.0", targetDate: "2027-03-15" });
  });

  it("loads and clears an existing version date", async () => {
    const wrapper = mount(RoadmapVersionDialog, {
      props: {
        version: {
          id: "v",
          yearId: "y",
          name: "v1",
          targetDate: "2027-03-15",
          order: 0,
          objectives: [],
        },
        saving: false,
        error: "",
      },
      global: { stubs: { Teleport: true } },
    });
    expect((wrapper.get("#roadmap-version-target-date").element as HTMLInputElement).value).toBe(
      "2027-03-15"
    );
    await wrapper.get('button[type="button"]').trigger("click");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toEqual({ name: "v1", targetDate: null });
  });

  it("edits objective fields, preserves description and supports clearing the label", async () => {
    const wrapper = mount(RoadmapObjectiveDialog, {
      props: { objective, labels, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    expect((wrapper.get("#roadmap-objective-title").element as HTMLInputElement).value).toBe(
      "Publicar"
    );
    expect(
      (wrapper.get("#roadmap-objective-description").element as HTMLTextAreaElement).value
    ).toBe("Salida pública");
    await wrapper.get("#roadmap-objective-title").setValue("  Publicar v2  ");
    await wrapper.get("#roadmap-objective-label").setValue("");
    await wrapper.get("#roadmap-objective-completed").setValue(true);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toEqual({
      title: "Publicar v2",
      description: "Salida pública",
      labelId: null,
      completed: true,
    });
  });

  it("defaults new objectives to pending and can save either completion state", async () => {
    const wrapper = mount(RoadmapObjectiveDialog, {
      props: { objective: null, labels, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    await wrapper.get("#roadmap-objective-title").setValue("Nuevo");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toMatchObject({ completed: false });
    await wrapper.get("#roadmap-objective-completed").setValue(true);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[1]?.[0]).toMatchObject({ completed: true });
  });

  it("supports a color picker and a textual color field for labels", async () => {
    const wrapper = mount(RoadmapLabelDialog, {
      props: { label: null, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    await wrapper.get("#roadmap-label-name").setValue("  Plataforma  ");
    const color = wrapper.get("#roadmap-label-color");
    await color.setValue("not-a-color");
    expect((wrapper.get('input[type="color"]').element as HTMLInputElement).value).toBe("#b0669f");
    const picker = wrapper.get('input[type="color"]');
    Object.defineProperty(picker.element, "value", {
      value: "#123456",
      configurable: true,
      writable: true,
    });
    await picker.trigger("input");
    expect((wrapper.get("#roadmap-label-color").element as HTMLInputElement).value).toBe("#123456");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("save")?.[0]?.[0]).toEqual({
      name: "Plataforma",
      color: "#123456",
    });
  });

  it("moves objectives to another version and omits order when appending", async () => {
    const wrapper = mount(MoveObjectiveDialog, {
      props: { objective, years, saving: false, error: "" },
      global: { stubs: { Teleport: true } },
    });
    expect(wrapper.text()).toContain("2026");
    expect(wrapper.text()).toContain("v1.1");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("move")?.[0]?.[0]).toEqual({ versionId: "version-2" });

    await wrapper.get("#roadmap-move-year").setValue("year-2025");
    expect(wrapper.text()).toContain("v0.9");
    await wrapper.get("#roadmap-move-position").setValue("0");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("move")?.at(-1)?.[0]).toEqual({
      versionId: "version-old",
      order: 0,
    });
  });

  it("explains when there is no destination version", () => {
    const wrapper = mount(MoveObjectiveDialog, {
      props: {
        objective,
        years: [
          {
            id: "year-2026",
            year: 2026,
            versions: [
              {
                id: "version-1",
                yearId: "year-2026",
                name: "v1.0",
                order: 0,
                objectives: [objective],
              },
            ],
          },
        ],
        saving: false,
        error: "",
      },
      global: { stubs: { Teleport: true } },
    });
    expect(wrapper.text()).toContain("No hay otra versión de destino");
    expect(wrapper.find("form").exists()).toBe(false);
  });

  it("focuses the initial field, traps Tab, closes with Escape and restores focus", async () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Abrir";
    document.body.append(trigger);
    trigger.focus();

    const wrapper = mount(RoadmapYearDialog, {
      props: { year: null, saving: false, error: "" },
      attachTo: document.body,
      global: { stubs: { Teleport: true } },
    });
    await flushPromises();
    const input = wrapper.get("#roadmap-year-input").element as HTMLInputElement;
    expect(document.activeElement).toBe(input);

    const saveButton = wrapper.get('button[type="submit"]').element as HTMLButtonElement;
    saveButton.focus();
    await wrapper.get('[role="dialog"]').trigger("keydown", { key: "Tab" });
    expect(document.activeElement).toBe(input);

    await wrapper.get('[role="dialog"]').trigger("keydown", { key: "Escape" });
    expect(wrapper.emitted("close")).toHaveLength(1);
    wrapper.unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("does not close with Escape while saving", async () => {
    const wrapper = mount(RoadmapYearDialog, {
      props: { year: 2026, saving: true, error: "" },
      global: { stubs: { Teleport: true } },
    });
    await wrapper.get('[role="dialog"]').trigger("keydown", { key: "Escape" });
    expect(wrapper.emitted("close")).toBeUndefined();
  });
});
