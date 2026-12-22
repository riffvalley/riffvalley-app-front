// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TurnstileApi } from "./turnstile";

const fakeApi: TurnstileApi = {
  render: vi.fn(),
  reset: vi.fn(),
  remove: vi.fn(),
};

describe("loadTurnstileScript", () => {
  beforeEach(() => {
    vi.resetModules();
    delete window.turnstile;
    document.head.innerHTML = "";
  });

  afterEach(() => {
    delete window.turnstile;
    document.head.innerHTML = "";
  });

  it("resolves immediately when the Turnstile API is already available", async () => {
    window.turnstile = fakeApi;
    const { loadTurnstileScript } = await import("./turnstile");

    await expect(loadTurnstileScript()).resolves.toBe(fakeApi);
    expect(document.getElementById("rv-turnstile-script")).toBeNull();
  });

  it("loads the explicit-render script once and shares the pending promise", async () => {
    const { loadTurnstileScript } = await import("./turnstile");
    const appendedScripts: HTMLScriptElement[] = [];
    vi.spyOn(document.head, "appendChild").mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLScriptElement) appendedScripts.push(node);
      return node;
    });

    const first = loadTurnstileScript();
    const second = loadTurnstileScript();

    expect(appendedScripts).toHaveLength(1);
    const script = appendedScripts[0];
    expect(script?.src).toBe(
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    );
    expect(script?.async).toBe(true);
    expect(script?.defer).toBe(true);

    window.turnstile = fakeApi;
    script?.dispatchEvent(new Event("load"));

    await expect(Promise.all([first, second])).resolves.toEqual([fakeApi, fakeApi]);
    expect(appendedScripts).toHaveLength(1);
  });

  it("rejects and removes a failed script so a later call can retry", async () => {
    const { loadTurnstileScript } = await import("./turnstile");
    const appendedScripts: HTMLScriptElement[] = [];
    vi.spyOn(document.head, "appendChild").mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLScriptElement) appendedScripts.push(node);
      return node;
    });

    const failed = loadTurnstileScript();
    const firstScript = appendedScripts[0];
    firstScript.dispatchEvent(new Event("error"));

    await expect(failed).rejects.toThrow("Unable to load Turnstile script.");
    expect(firstScript.isConnected).toBe(false);

    const retry = loadTurnstileScript();
    const secondScript = appendedScripts[1];
    expect(secondScript).not.toBe(firstScript);

    window.turnstile = fakeApi;
    secondScript.dispatchEvent(new Event("load"));
    await expect(retry).resolves.toBe(fakeApi);
  });
});
