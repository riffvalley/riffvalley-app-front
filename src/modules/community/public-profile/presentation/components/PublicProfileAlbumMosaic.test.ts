// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PublicProfileAlbumMosaic from "./PublicProfileAlbumMosaic.vue";
import type { PublicProfileAlbum } from "../../types/publicProfile";

const albums: PublicProfileAlbum[] = [
  {
    discId: "one",
    title: "Disco uno",
    coverUrl: null,
    artist: { id: "artist", name: "Artista" },
    rating: 0,
  },
  { discId: "two", title: "Disco dos", coverUrl: "/broken-cover.svg", artist: null, rating: 8.5 },
  { discId: "three", title: "Disco tres", coverUrl: null, artist: null, rating: 8 },
  { discId: "four", title: "Disco cuatro", coverUrl: null, artist: null, rating: 7 },
  { discId: "five", title: "Disco cinco", coverUrl: null, artist: null, rating: 6 },
  { discId: "six", title: "No debe mostrarse", coverUrl: null, artist: null, rating: 5 },
];

describe("PublicProfileAlbumMosaic", () => {
  it("keeps the asymmetric lead and limits the mosaic to five albums, preserving zero scores", async () => {
    const wrapper = mount(PublicProfileAlbumMosaic, {
      props: { title: "Favoritos", albums },
    });

    const tiles = wrapper.findAll(".profile-album-tile");
    expect(tiles).toHaveLength(5);
    expect(tiles[0]?.classes()).toContain("profile-album-tile--featured");
    expect(tiles[1]?.classes()).not.toContain("profile-album-tile--featured");
    expect(tiles[0]?.text()).toContain("0");
    expect(tiles[1]?.text()).toContain("Artista no disponible");
    expect(wrapper.text()).not.toContain("No debe mostrarse");
    expect(tiles[1]?.find("img").exists()).toBe(true);
    await tiles[1]?.find("img").trigger("error");
    expect(
      wrapper.find('[aria-label="Portada de Disco dos; portada no disponible"]').exists()
    ).toBe(true);
  });

  it("shows an explicit empty state and emits a valid selected year", async () => {
    const wrapper = mount(PublicProfileAlbumMosaic, {
      props: { title: "Favoritos del año", albums: [], year: 2026 },
    });

    expect(wrapper.get('[role="status"]').text()).toContain("No hay discos valorados en 2026");
    expect(
      wrapper
        .get("select")
        .findAll("option")
        .map((option) => option.element.value)
    ).toContain("2025");

    await wrapper.get("select").setValue("2025");
    expect(wrapper.emitted("update:year")).toEqual([[2025]]);
  });
});
