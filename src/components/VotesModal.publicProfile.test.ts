// @vitest-environment happy-dom
import { createPinia } from "pinia";
import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter, RouterLink } from "vue-router";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";

vi.mock("chart.js/auto", () => ({
  default: vi.fn().mockImplementation(() => ({ destroy: vi.fn() })),
}));

import VotesModal from "./VotesModal.vue";

const EmptyView = defineComponent({ render: () => h("div", "empty") });

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

describe("VotesModal public profile navigation", () => {
  it("opens the public profile from both a voter avatar and username", async () => {
    vi.stubGlobal("localStorage", createMemoryStorage());
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", name: "Home", component: EmptyView },
        { path: "/profile/:userId", name: "PublicUserProfile", component: EmptyView },
      ],
    });
    await router.push("/");
    await router.isReady();

    const wrapper = mount(VotesModal, {
      props: {
        showVotes: true,
        votes: [
          { id: "vote-1", user: { id: "foreign-user", username: "listener" }, rate: 8, cover: 9 },
        ],
        albumName: "Album",
        artistName: "Artist",
      },
      global: { plugins: [createPinia(), router] },
    });

    const links = wrapper.findAllComponents(RouterLink);
    expect(links).toHaveLength(2);
    expect(links.map((link) => link.props("to"))).toEqual([
      { name: "PublicUserProfile", params: { userId: "foreign-user" } },
      { name: "PublicUserProfile", params: { userId: "foreign-user" } },
    ]);
    await links[1]?.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("PublicUserProfile");
    expect(router.currentRoute.value.params.userId).toBe("foreign-user");
    wrapper.unmount();
  });
});
