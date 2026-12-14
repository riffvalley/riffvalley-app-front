// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import TopDeleteConfirmDialog from "./TopDeleteConfirmDialog.vue";

describe("TopDeleteConfirmDialog", () => {
  it("identifies the record and separates cancellation from confirmation", async () => {
    const wrapper = mount(TopDeleteConfirmDialog, {
      props: { show: true, title: "Top anual" },
      global: { stubs: { Teleport: true } },
    });
    expect(wrapper.get('[role="alertdialog"]').text()).toContain("Top anual");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("confirm")).toBeUndefined();

    await wrapper.findAll("button")[1]?.trigger("click");
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    wrapper.unmount();
  });
});
