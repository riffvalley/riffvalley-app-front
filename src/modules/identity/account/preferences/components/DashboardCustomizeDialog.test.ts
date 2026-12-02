// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it } from "vitest";
import DashboardCustomizeDialog from "./DashboardCustomizeDialog.vue";

const stubs = { DashboardBuilder: { template: '<div data-test="builder"><button>Módulo</button></div>' }, Transition: false };

afterEach(() => {
  document.body.innerHTML = "";
});

describe("DashboardCustomizeDialog", () => {
  it("opens the builder in an accessible dialog, closes with Escape and returns focus to the opener", async () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();

    const wrapper = mount(DashboardCustomizeDialog, {
      props: { open: false },
      global: { stubs },
      attachTo: document.body,
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    await wrapper.setProps({ open: true });
    await nextTick();
    const dialog = document.querySelector('[role="dialog"]')!;
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.getElementById("dashboard-dialog-title")?.textContent).toContain("Personalizar dashboard");
    expect(dialog.querySelector("[data-test=builder]")).not.toBeNull();
    expect(document.activeElement?.getAttribute("data-test")).toBe("dashboard-dialog-close");

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(wrapper.emitted("update:open")).toEqual([[false]]);

    await wrapper.setProps({ open: false });
    expect(document.activeElement).toBe(opener);
    wrapper.unmount();
  });

  it("closes from the close button and the backdrop", async () => {
    const wrapper = mount(DashboardCustomizeDialog, {
      props: { open: true },
      global: { stubs },
      attachTo: document.body,
    });
    await nextTick();

    document.querySelector<HTMLButtonElement>("[data-test=dashboard-dialog-close]")!.click();
    document.querySelector<HTMLElement>('[role="presentation"]')!.click();
    expect(wrapper.emitted("update:open")).toEqual([[false], [false]]);
    wrapper.unmount();
  });
});
