// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { defineComponent, h, inject, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRouter, createWebHistory } from "vue-router";
import { discCardDialogKey } from "@/composables/discCardDialog";

vi.mock("./ActivityDiscCardDialog.vue", async () => {
  const { defineComponent: define, h: render } = await import("vue");
  return {
    default: define({
      props: { discId: { type: String, required: true } },
      emits: ["close", "updated"],
      setup(props, { emit }) {
        return () => render("div", { "data-test": "disc-card", "data-id": props.discId }, [
          render("button", { "data-test": "update", onClick: () => emit("updated") }, "Votar"),
          render("button", { "data-test": "close", onClick: () => emit("close") }, "Cerrar"),
        ]);
      },
    }),
  };
});
import ActivityDiscCardDialogHost from "./ActivityDiscCardDialogHost.vue";

const Consumer = defineComponent({
  props: { onClose: { type: Function, required: true } },
  setup(props) {
    const opener = inject(discCardDialogKey)!;
    return () => h("button", { "data-test": "open", "data-open": String(opener.isOpen.value), onClick: () => opener.open("disc-1", { onClose: props.onClose as (changed: boolean) => void }) }, "Abrir");
  },
});

afterEach(() => { document.body.innerHTML = ""; });

describe("ActivityDiscCardDialogHost", () => {
  it("provides the disc card to its descendants, above other modals, and reports changes on close", async () => {
    const onClose = vi.fn();
    const wrapper = mount(ActivityDiscCardDialogHost, { slots: { default: () => h(Consumer, { onClose }) }, attachTo: document.body });
    expect(document.body.querySelector("[data-test=disc-card]")).toBeNull();

    await wrapper.get("[data-test=open]").trigger("click");
    await nextTick();
    const card = document.body.querySelector<HTMLElement>("[data-test=disc-card]")!;
    expect(card.getAttribute("data-id")).toBe("disc-1");
    expect(card.closest('[class~="z-[100]"]')).not.toBeNull();
    expect(wrapper.get("[data-test=open]").attributes("data-open")).toBe("true");

    document.body.querySelector<HTMLButtonElement>("[data-test=update]")!.click();
    document.body.querySelector<HTMLButtonElement>("[data-test=close]")!.click();
    await nextTick();
    expect(document.body.querySelector("[data-test=disc-card]")).toBeNull();
    expect(onClose).toHaveBeenCalledWith(true);

    await wrapper.get("[data-test=open]").trigger("click");
    await nextTick();
    document.body.querySelector<HTMLButtonElement>("[data-test=close]")!.click();
    expect(onClose).toHaveBeenLastCalledWith(false);
    wrapper.unmount();
  });
  it("hides the card under a public profile opened from it and shows it again when going back", async () => {
    const Page = defineComponent({ render: () => h("div") });
    const router = createRouter({
      history: createWebHistory(),
      routes: [
        { path: "/disc-list", component: Page },
        { path: "/artists", component: Page },
        { path: "/profile/:userId", name: "PublicUserProfile", component: Page },
      ],
    });
    await router.push("/disc-list");
    const onClose = vi.fn();
    const wrapper = mount(ActivityDiscCardDialogHost, {
      slots: { default: () => h(Consumer, { onClose }) },
      global: { plugins: [router] },
      attachTo: document.body,
    });
    const card = () => document.body.querySelector<HTMLElement>("[data-test=disc-card]");
    const isVisible = () => card()!.parentElement!.style.display !== "none";
    const navigated = () => new Promise<void>((resolve) => { const stop = router.afterEach(() => { stop(); resolve(); }); });

    await wrapper.get("[data-test=open]").trigger("click");
    await nextTick();
    expect(isVisible()).toBe(true);

    // Votos/Chat → perfil: la ficha se oculta, sigue montada y no se da por cerrada.
    await router.push("/profile/user-a");
    await nextTick();
    expect(card()).not.toBeNull();
    expect(isVisible()).toBe(false);
    expect(wrapper.get("[data-test=open]").attributes("data-open")).toBe("false");
    expect(onClose).not.toHaveBeenCalled();

    // Cerrar el perfil (marcha atrás) vuelve a mostrarla tal como estaba.
    const back = navigated();
    router.back();
    await back;
    await nextTick();
    expect(isVisible()).toBe(true);
    expect(wrapper.get("[data-test=open]").attributes("data-open")).toBe("true");

    // Ir a cualquier otra página la cierra.
    await router.push("/artists");
    await nextTick();
    expect(card()).toBeNull();
    expect(onClose).toHaveBeenCalledWith(false);
    wrapper.unmount();
  });
});
