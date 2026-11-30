// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { back, replace, refetchProfile } = vi.hoisted(() => ({
  back: vi.fn(),
  replace: vi.fn(),
  refetchProfile: vi.fn(),
}));

vi.mock("vue-router", () => ({
  useRoute: () => ({ params: { userId: "profile-a" } }),
  useRouter: () => ({ back, replace }),
}));
vi.mock("../../application/publicProfileQueries", () => ({
  usePublicProfileQueries: () => ({
    profileQuery: { data: { value: null }, refetch: refetchProfile },
    isProfileInitialLoading: { value: true },
    profileError: { value: null },
  }),
}));
vi.mock("./PublicProfileView.vue", () => ({
  default: {
    emits: ["refresh-profile"],
    template:
      '<button type="button" data-test="refresh-profile" @click="$emit(\'refresh-profile\')">Refresh</button>',
  },
}));

import PublicProfileModal from "./PublicProfileModal.vue";

describe("PublicProfileModal closing", () => {
  beforeEach(() => {
    back.mockReset();
    replace.mockReset();
    refetchProfile.mockReset();
  });

  it("removes the visible modal title while keeping an accessible dialog name", () => {
    window.history.replaceState({ back: null }, "", "/profile/profile-a");
    const wrapper = mount(PublicProfileModal);

    expect(wrapper.text()).not.toContain("Perfil musical");
    expect(wrapper.get('[role="dialog"]').attributes("aria-label")).toBe("Perfil público");
    wrapper.unmount();
  });

  it("refetches the consolidated profile when an opened disc changes", async () => {
    window.history.replaceState({ back: null }, "", "/profile/profile-a");
    const wrapper = mount(PublicProfileModal);

    await wrapper.get('[data-test="refresh-profile"]').trigger("click");
    expect(refetchProfile).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it("returns to the previous route when opened from the app", async () => {
    window.history.replaceState({ back: "/comments" }, "", "/profile/profile-a");
    const wrapper = mount(PublicProfileModal);

    await wrapper.get('[aria-label="Cerrar perfil"]').trigger("click");
    expect(back).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("returns to Home when the profile URL was opened directly", async () => {
    window.history.replaceState({ back: null }, "", "/profile/profile-a");
    const wrapper = mount(PublicProfileModal);

    await wrapper.get('[aria-label="Cerrar perfil"]').trigger("click");
    expect(replace).toHaveBeenCalledWith({ name: "Home" });
    expect(back).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
