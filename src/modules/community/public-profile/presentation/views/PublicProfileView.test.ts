// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { faCrown, faMedal } from "@fortawesome/free-solid-svg-icons";
import { discCardDialogKey } from "@/composables/discCardDialog";
import PublicProfileView from "./PublicProfileView.vue";
import { publicProfileEmptyFixture, publicProfileFixture } from "../../test/fixtures/publicProfile";

describe("PublicProfileView", () => {
  it("renders all statistics and one favorite album mosaic from the selected period", () => {
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: publicProfileFixture,
        profileUser: publicProfileFixture.user,
        period: publicProfileFixture.period,
      },
    });

    expect(wrapper.get("h2").text()).toBe("listener_a");
    expect(wrapper.text()).toContain("Desde junio de 2021");
    expect(wrapper.text()).toContain("Discos votados");
    expect(wrapper.text()).toContain("42");
    expect(wrapper.text()).toContain("15º");
    expect(wrapper.text()).not.toContain("#15");
    expect(wrapper.text()).not.toContain("usuarios");
    expect(wrapper.findAll('section[aria-label="Discos favoritos"]')).toHaveLength(1);
    expect(wrapper.get(".profile-album-tile").text()).toContain("The Great Record");
    expect(wrapper.text()).toContain("Géneros más votados");
    expect(wrapper.text()).toContain("Últimas valoraciones");
    expect(wrapper.text()).toContain("0/10");
    expect(wrapper.findAll('select[aria-label="Periodo del perfil"]')).toHaveLength(1);
    expect(wrapper.findAll('select[aria-label="Periodo de los discos favoritos"]')).toHaveLength(0);
  });

  it.each([
    { position: 1, tier: "medal-gold", icon: faCrown },
    { position: 2, tier: "medal-silver", icon: faMedal },
    { position: 3, tier: "medal-bronze", icon: faMedal },
  ])("uses the Top Discos $position podium badge", ({ position, tier, icon }) => {
    const profile = {
      ...publicProfileFixture,
      communityRanking: { position, eligibleUsers: 128 },
    };
    const wrapper = mount(PublicProfileView, {
      props: { profile, profileUser: profile.user, period: profile.period },
    });

    const badge = wrapper.get('[data-testid="profile-position-medal"]');
    expect(badge.classes()).toContain(tier);
    expect(badge.text()).toContain(`${position}º`);
    expect(wrapper.getComponent(FontAwesomeIcon).props("icon")).toBe(icon);
  });

  it("emits supported previous years and all time from the global selector", async () => {
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: publicProfileFixture,
        profileUser: publicProfileFixture.user,
        period: publicProfileFixture.period,
      },
    });

    const select = wrapper.get('select[aria-label="Periodo del perfil"]');
    await select.setValue("2025");
    expect(wrapper.emitted("update:period")?.at(-1)).toEqual([2025]);
    await select.setValue("all");
    expect(wrapper.emitted("update:period")?.at(-1)).toEqual(["all"]);
  });

  it("requests a consolidated profile refresh after a favorite disk is changed", async () => {
    const open = vi.fn((_discId: string, options?: { onClose?: (changed: boolean) => void }) =>
      options?.onClose?.(true)
    );
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: publicProfileFixture,
        profileUser: publicProfileFixture.user,
        period: publicProfileFixture.period,
      },
      global: {
        provide: { [discCardDialogKey as symbol]: { isOpen: { value: false }, open } },
      },
    });

    await wrapper.get('[aria-label^="Abrir ficha de"]').trigger("click");
    expect(wrapper.emitted("refresh-profile")).toEqual([[]]);
  });

  it("shows a missing position, null average and empty collections without an eligible-user count", () => {
    const emptyProfile = {
      ...publicProfileEmptyFixture,
      communityRanking: { position: null, eligibleUsers: 0 },
    };
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: emptyProfile,
        profileUser: emptyProfile.user,
        period: emptyProfile.period,
      },
    });

    expect(wrapper.text()).toContain("Nota media");
    expect(wrapper.text()).toContain("Posición");
    expect(wrapper.text()).not.toContain("usuarios");
    const positionTitle = wrapper.findAll("dt").find((title) => title.text() === "Posición");
    expect(positionTitle?.element.parentElement?.className).toContain("text-center");
    expect(positionTitle?.element.parentElement?.querySelector("dd")?.className).toContain(
      "justify-center"
    );
    expect(wrapper.findAll(".profile-album-tile")).toHaveLength(0);
    expect(wrapper.text()).toContain("Todavía no hay valoraciones recientes.");
    expect(wrapper.text()).toContain("Aún no hay géneros valorados.");
  });

  it("keeps the user header visible while the selected period loads", () => {
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: null,
        profileUser: publicProfileFixture.user,
        period: 2025,
        loading: true,
      },
    });

    expect(wrapper.get("h2").text()).toBe("listener_a");
    expect(wrapper.get('[role="status"]').text()).toContain("Cargando estadísticas de 2025");
    expect(wrapper.find("dl").exists()).toBe(false);
  });

  it("renders initial loading and retryable HTTP or network errors", async () => {
    const wrapper = mount(PublicProfileView, {
      props: { profile: null, profileUser: null, period: 2026, loading: true },
    });

    expect(wrapper.get('[role="status"]').text()).toContain("Cargando perfil musical");
    await wrapper.setProps({
      loading: false,
      error: "Este perfil no existe o ya no está disponible.",
    });
    expect(wrapper.get('[role="alert"]').text()).toContain("no existe");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("retry")).toHaveLength(1);
  });
});
