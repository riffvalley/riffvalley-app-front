// @vitest-environment happy-dom
import { defineComponent } from "vue";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SidebarMenu from "./SidebarMenu.vue";
import { useAuthStore } from "@/modules/identity/auth";
import { useDashboardPreferences } from "@/modules/identity/account";
import type { UserRole } from "@/modules/identity/shared";

const { getSidebarSummary } = vi.hoisted(() => ({ getSidebarSummary: vi.fn() }));
vi.mock("@services/api/api", () => ({ default: { get: getSidebarSummary } }));

const RouterLinkStub = defineComponent({
  props: { to: { type: [String, Object], required: true } },
  template: '<a :data-to="to"><slot /></a>',
});

describe("Roadmap entry in Sidebar", () => {
  beforeEach(() => {
    if (typeof window.localStorage?.clear === "function") window.localStorage.clear();
    setActivePinia(createPinia());
    getSidebarSummary.mockReset().mockResolvedValue({
      data: { version: { latest: "1.0.0" } },
    });
  });

  async function renderAs(role: UserRole) {
    const pinia = createPinia();
    setActivePinia(pinia);
    const authStore = useAuthStore();
    authStore.$patch({
      token: "test-token",
      authStatus: "authenticated",
      userId: `user-${role}`,
      role,
      authSessionGeneration: 1,
    });
    useDashboardPreferences().dashboardButtonsEnabled = false;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return mount(SidebarMenu, {
      props: { menuVisible: true, isDark: false },
      global: {
        plugins: [pinia, [VueQueryPlugin, { queryClient }]],
        stubs: { "router-link": RouterLinkStub },
      },
    });
  }

  it("shows Roadmap only for superadmin under Gestión → Versiones", async () => {
    const wrapper = await renderAs("superadmin");
    await flushPromises();

    const entry = wrapper.find('[data-to="/versions/roadmap"]');
    expect(entry.exists()).toBe(true);
    expect(entry.text()).toContain("Roadmap");
    expect(entry.element.closest("details")?.querySelector("summary")?.textContent).toContain(
      "Versiones"
    );
    expect(
      entry.element.closest("details")?.parentElement?.closest("details")?.querySelector("summary")
        ?.textContent
    ).toContain("Gestión");
    wrapper.unmount();
  });

  it.each(["user", "collaborator", "riffvalley"] as const)(
    "hides Roadmap from %s",
    async (role) => {
      const wrapper = await renderAs(role);
      await flushPromises();
      expect(wrapper.find('[data-to="/versions/roadmap"]').exists()).toBe(false);
      wrapper.unmount();
    }
  );

  it("keeps the three Versiones subentries in hierarchy order", async () => {
    const wrapper = await renderAs("superadmin");
    await flushPromises();

    const destinations = wrapper
      .findAll("a[data-to]")
      .map((entry) => entry.attributes("data-to"))
      .filter((to) => to?.startsWith("/versions"));
    expect(destinations).toEqual(["/versions", "/versions/kanban", "/versions/roadmap"]);
    wrapper.unmount();
  });
});
