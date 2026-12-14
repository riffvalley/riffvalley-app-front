// @vitest-environment happy-dom
import { defineComponent, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useTopYearFilter } from "./useTopYearFilter";

describe("useTopYearFilter", () => {
  afterEach(() => vi.useRealTimers());

  it("selects the current year and adds the new year after the Madrid calendar changes", async () => {
    vi.useFakeTimers();
    let instant = new Date("2026-12-31T22:59:00.000Z");
    let filter: ReturnType<typeof useTopYearFilter>;
    const wrapper = mount(
      defineComponent({
        setup() {
          filter = useTopYearFilter(() => instant);
          return () => null;
        },
      })
    );

    expect(filter!.currentYear.value).toBe(2026);
    expect(filter!.selectedYear.value).toBe(2026);
    expect(filter!.availableYears.value[0]).toBe(2026);
    expect(filter!.availableYears.value.at(-1)).toBe(2020);

    instant = new Date("2026-12-31T23:00:00.000Z");
    await vi.advanceTimersByTimeAsync(60_000);
    await nextTick();

    expect(filter!.currentYear.value).toBe(2027);
    expect(filter!.selectedYear.value).toBe(2027);
    expect(filter!.availableYears.value[0]).toBe(2027);
    expect(filter!.availableYears.value).not.toContain(2028);
    wrapper.unmount();
  });

  it("preserves a manually selected past year during the rollover", async () => {
    vi.useFakeTimers();
    let instant = new Date("2026-12-31T22:59:00.000Z");
    let filter: ReturnType<typeof useTopYearFilter>;
    const wrapper = mount(
      defineComponent({
        setup() {
          filter = useTopYearFilter(() => instant);
          return () => null;
        },
      })
    );
    filter!.selectedYear.value = 2025;

    instant = new Date("2026-12-31T23:00:00.000Z");
    await vi.advanceTimersByTimeAsync(60_000);
    await nextTick();

    expect(filter!.selectedYear.value).toBe(2025);
    expect(filter!.availableYears.value).toContain(2027);
    wrapper.unmount();
  });
});
