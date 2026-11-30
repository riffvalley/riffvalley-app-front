// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { discCardDialogKey } from "@/composables/discCardDialog";
import { publicProfileFixture } from "../../test/fixtures/publicProfile";
import PublicProfileRecentRatings from "./PublicProfileRecentRatings.vue";

describe("PublicProfileRecentRatings", () => {
  it("opens the selected album with the shared disc card dialog", async () => {
    const open = vi.fn((_discId: string, options?: { onClose?: (changed: boolean) => void }) =>
      options?.onClose?.(true)
    );
    const wrapper = mount(PublicProfileRecentRatings, {
      props: { ratings: publicProfileFixture.recentRatings },
      global: { provide: { [discCardDialogKey as symbol]: { isOpen: { value: false }, open } } },
    });

    await wrapper.get('[aria-label^="Abrir ficha de"]').trigger("click");
    expect(open).toHaveBeenCalledWith(
      publicProfileFixture.recentRatings[0]?.discId,
      expect.objectContaining({ onClose: expect.any(Function) })
    );
    expect(wrapper.emitted("updated")).toEqual([[]]);
  });
});
