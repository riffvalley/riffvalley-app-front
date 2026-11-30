// @vitest-environment happy-dom
import { createPinia } from "pinia";
import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter, RouterLink } from "vue-router";
import { describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";
import CommentItem from "./CommentItem.vue";

const EmptyView = defineComponent({ render: () => h("div", "empty") });

describe("CommentItem public profile navigation", () => {
  it("opens the public profile from both the avatar and username", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", name: "Home", component: EmptyView },
        { path: "/profile/:userId", name: "PublicUserProfile", component: EmptyView },
      ],
    });
    await router.push("/");
    await router.isReady();

    const wrapper = mount(CommentItem, {
      props: {
        discId: "disc-1",
        comment: {
          id: "comment-1",
          comment: "Buen disco",
          createdAt: "2026-11-29T12:00:00.000Z",
          editedAt: null,
          isDeleted: false,
          parentId: null,
          replies: [],
          user: { id: "foreign-user", username: "listener", avatarUrl: null },
        },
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
