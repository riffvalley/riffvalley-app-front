// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PublicProfileView from "./PublicProfileView.vue";
import {
  publicProfileAnnualPreview,
  publicProfileEmptyPreview,
  publicProfilePreview,
} from "./publicProfilePreviewFixtures";

describe("PublicProfileView", () => {
  it("reuses the album mosaic for both rankings and renders summary, genres, and recent ratings", () => {
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: publicProfilePreview,
        annualRanking: publicProfileAnnualPreview,
        year: publicProfileAnnualPreview.year,
      },
    });

    expect(wrapper.get("h1").text()).toBe("nocturna_del_norte");
    expect(wrapper.text()).toContain("Desde junio de 2021");
    expect(wrapper.text()).toContain("184");
    expect(wrapper.findAll(".profile-album-mosaic")).toHaveLength(2);
    expect(wrapper.text()).toContain("Géneros más votados");
    expect(wrapper.text()).toContain("Últimas valoraciones");
    expect(wrapper.text()).toContain("0/10");
  });

  it("renders null average and empty history without placeholder rankings", () => {
    const wrapper = mount(PublicProfileView, {
      props: {
        profile: publicProfileEmptyPreview,
        annualRanking: { year: 2025, items: [] },
        year: 2025,
      },
    });

    expect(wrapper.text()).toContain("Nota media");
    expect(wrapper.text()).toContain("—");
    expect(wrapper.findAll('[role="status"]')).toHaveLength(4);
    expect(wrapper.findAll(".profile-album-tile")).toHaveLength(0);
    expect(wrapper.text()).toContain("Todavía no hay valoraciones recientes.");
  });

  it("renders loading and retryable error states", async () => {
    const wrapper = mount(PublicProfileView, {
      props: { profile: null, annualRanking: null, year: 2026, loading: true },
    });

    expect(wrapper.get('[role="status"]').text()).toContain("Cargando perfil musical");
    await wrapper.setProps({ loading: false, error: "Inténtalo de nuevo" });
    expect(wrapper.get('[role="alert"]').text()).toContain("Inténtalo de nuevo");
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("retry")).toHaveLength(1);
  });
});
