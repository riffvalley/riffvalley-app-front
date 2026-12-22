// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import type { TurnstileApi, TurnstileRenderOptions } from "../utils/turnstile";

const loadTurnstileScript = vi.hoisted(() => vi.fn());
vi.mock("../utils/turnstile", () => ({ loadTurnstileScript }));

import TurnstileWidget from "./TurnstileWidget.vue";

describe("TurnstileWidget", () => {
  let renderOptions: TurnstileRenderOptions | undefined;
  let api: TurnstileApi;

  beforeEach(() => {
    renderOptions = undefined;
    api = {
      render: vi.fn((_container, options) => {
        renderOptions = options;
        return "widget-1";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    loadTurnstileScript.mockReset();
    loadTurnstileScript.mockResolvedValue(api);
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders in explicit Managed mode with expiry and error callbacks and cleans up", async () => {
    const wrapper = mount(TurnstileWidget, { props: { siteKey: "site-key" } });
    await flushPromises();

    expect(api.render).toHaveBeenCalledTimes(1);
    expect(renderOptions).toMatchObject({
      sitekey: "site-key",
      theme: "light",
      language: "es",
      appearance: "always",
      "refresh-expired": "auto",
      "refresh-timeout": "auto",
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);

    renderOptions?.callback?.("token-1");
    renderOptions?.["expired-callback"]?.();
    renderOptions?.["error-callback"]?.();

    expect(wrapper.emitted("token")).toEqual([["token-1"]]);
    expect(wrapper.emitted("expired")).toHaveLength(1);
    expect(wrapper.emitted("error")).toHaveLength(1);

    (wrapper.vm as unknown as { reset: () => void }).reset();
    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(wrapper.emitted("ready")).toHaveLength(2);

    wrapper.unmount();
    expect(api.remove).toHaveBeenCalledWith("widget-1");
  });

  it("uses the dark theme when the document has the dark class", async () => {
    document.documentElement.classList.add("dark");
    const wrapper = mount(TurnstileWidget, { props: { siteKey: "site-key" } });
    await flushPromises();

    expect(renderOptions?.theme).toBe("dark");
    wrapper.unmount();
  });

  it("emits an error when the script cannot load and does not render", async () => {
    loadTurnstileScript.mockRejectedValue(new Error("offline"));
    const wrapper = mount(TurnstileWidget, { props: { siteKey: "site-key" } });
    await flushPromises();

    expect(api.render).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toHaveLength(1);
    wrapper.unmount();
  });

  it("does not render after unmounting while the script is still loading", async () => {
    let resolveLoad!: (value: TurnstileApi) => void;
    loadTurnstileScript.mockReturnValue(
      new Promise<TurnstileApi>((resolve) => {
        resolveLoad = resolve;
      })
    );
    const wrapper = mount(TurnstileWidget, { props: { siteKey: "site-key" } });
    wrapper.unmount();
    resolveLoad(api);
    await flushPromises();

    expect(api.render).not.toHaveBeenCalled();
    expect(api.remove).not.toHaveBeenCalled();
  });
});
