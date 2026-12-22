// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import type { TurnstileApi, TurnstileRenderOptions } from "./utils/turnstile";

const { registerPublicAccount, loadTurnstileScript } = vi.hoisted(() => ({
  registerPublicAccount: vi.fn(),
  loadTurnstileScript: vi.fn(),
}));

vi.mock("./api/publicRegister", () => ({ registerPublicAccount }));
vi.mock("./utils/turnstile", () => ({ loadTurnstileScript }));

import RegisterView from "./RegisterView.vue";

const RouterLinkStub = {
  name: "RouterLink",
  props: ["to"],
  template: "<a><slot /></a>",
};

describe("RegisterView", () => {
  let renderOptions: TurnstileRenderOptions | undefined;
  let api: TurnstileApi;

  beforeEach(() => {
    renderOptions = undefined;
    registerPublicAccount.mockReset();
    loadTurnstileScript.mockReset();
    api = {
      render: vi.fn((_container, options) => {
        renderOptions = options;
        return "widget-1";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    loadTurnstileScript.mockResolvedValue(api);
    vi.stubEnv("VITE_CLOUDFLARE_TURNSTILE_SITE_KEY", "site-key");
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    document.documentElement.classList.remove("dark");
  });

  function mountRegister() {
    return mount(RegisterView, {
      global: { stubs: { RouterLink: RouterLinkStub } },
    });
  }

  async function fillValidForm(wrapper: ReturnType<typeof mountRegister>): Promise<void> {
    await wrapper.get("#register-username").setValue("  new-user  ");
    await wrapper.get("#register-email").setValue("  new@example.test  ");
    await wrapper.get("#register-password").setValue("Password1");
    await wrapper.get("#register-confirm-password").setValue("Password1");
  }

  it("renders the registration fields and toggles both password visibility controls", async () => {
    const wrapper = mountRegister();
    await flushPromises();

    expect(wrapper.text()).toContain("Crear tu cuenta");
    expect(wrapper.get("#register-username").attributes("autocomplete")).toBe("username");
    expect(wrapper.get("#register-email").attributes("type")).toBe("email");
    expect(wrapper.get("#register-password").attributes("type")).toBe("password");
    expect(wrapper.get("#register-confirm-password").attributes("type")).toBe("password");

    await wrapper.get('button[aria-label="Mostrar contraseña"]').trigger("click");
    await wrapper.get('button[aria-label="Mostrar confirmación"]').trigger("click");
    expect(wrapper.get("#register-password").attributes("type")).toBe("text");
    expect(wrapper.get("#register-confirm-password").attributes("type")).toBe("text");

    await wrapper.get('button[aria-label="Ocultar contraseña"]').trigger("click");
    expect(wrapper.get("#register-password").attributes("type")).toBe("password");
    wrapper.unmount();
  });

  it("disables submission and explains the missing Site Key configuration in development", async () => {
    vi.stubEnv("VITE_CLOUDFLARE_TURNSTILE_SITE_KEY", "");
    const wrapper = mountRegister();
    await flushPromises();

    expect(wrapper.text()).toContain("VITE_CLOUDFLARE_TURNSTILE_SITE_KEY");
    expect(wrapper.get('button[type="submit"]').attributes("disabled")).toBeDefined();
    expect(loadTurnstileScript).not.toHaveBeenCalled();

    await wrapper.get("form").trigger("submit");
    expect(registerPublicAccount).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("validates fields and requires a Turnstile token before sending the request", async () => {
    const wrapper = mountRegister();
    await flushPromises();

    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("Introduce un nombre de usuario.");
    expect(registerPublicAccount).not.toHaveBeenCalled();

    await fillValidForm(wrapper);
    await wrapper.get("form").trigger("submit");
    expect(wrapper.text()).toContain("Completa la verificación de seguridad antes de continuar.");
    expect(registerPublicAccount).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("submits the token once, shows loading, and confirms account creation without logging in", async () => {
    let resolveRegister!: () => void;
    registerPublicAccount.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveRegister = resolve;
      })
    );
    const wrapper = mountRegister();
    await flushPromises();
    renderOptions?.callback?.("turnstile-token");
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain("Verificación completada.");
    await fillValidForm(wrapper);
    await wrapper.get("form").trigger("submit");
    await wrapper.get("form").trigger("submit");

    expect(registerPublicAccount).toHaveBeenCalledTimes(1);
    expect(registerPublicAccount).toHaveBeenCalledWith({
      username: "new-user",
      email: "new@example.test",
      password: "Password1",
      confirmPassword: "Password1",
      turnstileToken: "turnstile-token",
    });
    expect(wrapper.get('button[type="submit"]').text()).toContain("Creando cuenta");
    expect(wrapper.get('button[type="submit"]').attributes("disabled")).toBeDefined();

    resolveRegister();
    await flushPromises();

    expect(wrapper.text()).toContain("Cuenta creada");
    expect(wrapper.text()).toContain("Tu cuenta ya está creada");
    expect(wrapper.find("form").exists()).toBe(false);
    expect(api.remove).toHaveBeenCalledWith("widget-1");
    const loginLinks = wrapper.findAllComponents({ name: "RouterLink" });
    expect(
      loginLinks.some(
        (link) =>
          link.text().includes("Ir al inicio de sesión") && link.props("to")?.name === "Login"
      )
    ).toBe(true);
    wrapper.unmount();
  });

  it("shows a safe error, resets Turnstile, and allows retrying with a fresh token", async () => {
    registerPublicAccount
      .mockRejectedValueOnce(
        Object.assign(new Error("Unavailable"), {
          isAxiosError: true,
          response: { status: 503, data: {} },
        })
      )
      .mockResolvedValueOnce(undefined);
    const wrapper = mountRegister();
    await flushPromises();
    renderOptions?.callback?.("first-token");
    await wrapper.vm.$nextTick();
    await fillValidForm(wrapper);

    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(wrapper.text()).toContain("no está disponible temporalmente");
    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(wrapper.find("form").exists()).toBe(true);

    renderOptions?.callback?.("fresh-token");
    await wrapper.vm.$nextTick();

    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(registerPublicAccount).toHaveBeenLastCalledWith(
      expect.objectContaining({ turnstileToken: "fresh-token" })
    );
    expect(wrapper.text()).toContain("Cuenta creada");
    wrapper.unmount();
  });

  it("handles Turnstile expiry and errors with a restart action", async () => {
    const wrapper = mountRegister();
    await flushPromises();

    renderOptions?.["expired-callback"]?.();
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("La verificación ha caducado");

    renderOptions?.["error-callback"]?.();
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("No se pudo completar la verificación de seguridad.");

    const retryButton = wrapper
      .findAll("button")
      .find((button) => button.text().includes("Reintentar verificación"));
    expect(retryButton).toBeDefined();
    await retryButton!.trigger("click");

    expect(api.reset).toHaveBeenCalledWith("widget-1");
    expect(wrapper.text()).toContain("Completa la verificación de seguridad");
    wrapper.unmount();
  });

  it("links back to the login route", async () => {
    const wrapper = mountRegister();
    await flushPromises();

    const loginLinks = wrapper.findAllComponents({ name: "RouterLink" });
    expect(
      loginLinks.some(
        (link) =>
          link.text().includes("Volver al inicio de sesión") && link.props("to")?.name === "Login"
      )
    ).toBe(true);
    wrapper.unmount();
  });
});
