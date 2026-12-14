// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { ref } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TopDiscProjection } from "../../types/top";
import TopDiscPicker from "./TopDiscPicker.vue";

const hook = vi.hoisted(() => ({ useDiscListSuggestions: vi.fn() }));
vi.mock("@/modules/catalog/discs", () => hook);

describe("TopDiscPicker", () => {
  beforeEach(() => {
    hook.useDiscListSuggestions.mockReset().mockReturnValue({
      suggestions: ref({
        artists: [],
        discs: [
          {
            id: "disc-2",
            title: "La noche eterna",
            artistId: "artist-1",
            artistName: "Las Sombras",
            image: "https://covers.test/disc.jpg",
          },
        ],
      }),
      isFetching: ref(false),
      isDebouncing: ref(false),
      error: ref(null),
      retry: vi.fn(),
    });
  });

  it("searches remotely and selects a disc projection with its cover and artist", async () => {
    const wrapper = mount(TopDiscPicker, { props: { modelValue: "", selectedDisc: null } });
    await wrapper.get("input").setValue("noche");
    expect(hook.useDiscListSuggestions).toHaveBeenCalled();
    const option = wrapper.get('[role="option"]');
    expect(option.text()).toContain("La noche eterna");
    expect(option.text()).toContain("Las Sombras");
    expect(option.get("img").attributes("src")).toBe("https://covers.test/disc.jpg");
    await option.trigger("click");

    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual(["disc-2"]);
    expect(wrapper.emitted("select")?.[0]).toEqual([
      {
        id: "disc-2",
        name: "La noche eterna",
        artistName: "Las Sombras",
        image: "https://covers.test/disc.jpg",
      } satisfies TopDiscProjection,
    ]);
    expect(wrapper.text()).toContain("Las Sombras");
    wrapper.unmount();
  });
});
