// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { AdministrativeTop } from "../../types/top";
import TopsEditorDialog from "./TopsEditorDialog.vue";

const DiscPickerStub = defineComponent({
  props: ["modelValue", "selectedDisc"],
  emits: ["update:modelValue", "select"],
  template:
    "<button type=\"button\" @click=\"$emit('update:modelValue', 'disc-2')\">Cambiar disco</button>",
});

function makeTop(): AdministrativeTop {
  return {
    id: "top-1",
    title: "Top anual",
    date: "2026-10-10",
    editionYear: 2026,
    status: "scheduled",
    discId: "disc-1",
    disc: { id: "disc-1", name: "Disco", artistName: "Artista", image: null },
    articleUrl: "https://riffvalley.es/articulo",
    instagramUrl: "https://instagram.com/riffvalley",
    reelCoverUrl: null,
    isPublished: false,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
}

function mountDialog(props: Record<string, unknown>) {
  return mount(TopsEditorDialog, {
    props: { mode: "create", year: 2026, ...props },
    global: { stubs: { TopDiscPicker: DiscPickerStub, Teleport: true } },
  });
}

describe("TopsEditorDialog", () => {
  it("creates a record with its edition year and an independent publication date", async () => {
    const wrapper = mountDialog({});
    await wrapper.get("#top-title").setValue("  Top de diciembre  ");
    await wrapper.get("#top-edition-year").setValue("2025");
    await wrapper.get("#top-date").setValue("2026-12-20");
    await wrapper.getComponent(DiscPickerStub).vm.$emit("update:modelValue", "disc-2");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("save")?.[0]).toEqual([
      {
        title: "Top de diciembre",
        discId: "disc-2",
        editionYear: 2025,
        date: "2026-12-20",
      },
    ]);
    wrapper.unmount();
  });

  it("rejects invalid dates and missing required data", async () => {
    const wrapper = mountDialog({});
    await wrapper.get("#top-title").setValue("Top");
    await wrapper.get("#top-date").setValue("2026-02-31");
    await wrapper.getComponent(DiscPickerStub).vm.$emit("update:modelValue", "disc-1");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.get('[role="alert"]').text()).toContain("fecha válida");
    expect(wrapper.emitted("save")).toBeUndefined();
    wrapper.unmount();
  });

  it("patches only changed fields, sends null to clear a link, and keeps status read-only", async () => {
    const wrapper = mountDialog({ mode: "edit", year: 2026, top: makeTop() });
    await wrapper.get("#top-article-url").setValue("");
    await wrapper.get("#top-internal-confirmation").setValue(true);
    await wrapper.get("form").trigger("submit");

    expect(wrapper.text()).toContain("Estado público: Programado");
    expect(wrapper.emitted("save")?.[0]).toEqual([{ articleUrl: null, isPublished: true }]);
    wrapper.unmount();
  });

  it("patches the edition year independently from the publication date", async () => {
    const wrapper = mountDialog({ mode: "edit", year: 2026, top: makeTop() });
    await wrapper.get("#top-edition-year").setValue("2025");
    await wrapper.get("#top-date").setValue("2027-01-15");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("save")?.[0]).toEqual([{ editionYear: 2025, date: "2027-01-15" }]);
    wrapper.unmount();
  });

  it("rejects external domains beside their corresponding fields", async () => {
    const wrapper = mountDialog({ mode: "edit", year: 2026, top: makeTop() });
    await wrapper.get("#top-instagram-url").setValue("https://example.com/post");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.get("#top-instagram-url").element.parentElement?.textContent).toContain(
      "instagram.com"
    );
    expect(wrapper.emitted("save")).toBeUndefined();
    wrapper.unmount();
  });
});
