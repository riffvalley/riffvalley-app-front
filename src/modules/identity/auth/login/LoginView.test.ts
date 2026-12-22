// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

const { login, push } = vi.hoisted(() => ({
  login: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/modules/identity/auth/stores/auth", () => ({
  useAuthStore: () => ({ login }),
}));

vi.mock("vue-router", () => ({
  useRouter: () => ({ push }),
}));

import { SessionAuthError } from "@/modules/identity/auth/api/sessionAuth";
import LoginPage from "./LoginView.vue";

function mountLogin() {
  return mount(LoginPage, {
    global: {
      stubs: { RouterLink: { name: "RouterLink", props: ["to"], template: "<a><slot /></a>" } },
    },
  });
}

describe("LoginPage", () => {
  beforeEach(() => {
    login.mockReset();
    push.mockReset();
    localStorage.clear();
    document.documentElement.classList.remove("dark");
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(() => 1)
    );
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      clearRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders the credential form and submits credentials before navigating home", async () => {
    login.mockResolvedValue(undefined);
    const wrapper = mountLogin();

    expect(wrapper.find("form").exists()).toBe(true);
    expect(wrapper.text()).toContain("¿Has olvidado tu contraseña?");
    await wrapper.get('input[placeholder="Usuario"]').setValue("Mara");
    await wrapper.get('input[placeholder="Contraseña"]').setValue("secret");
    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(login).toHaveBeenCalledWith({ username: "Mara", password: "secret" });
    expect(push).toHaveBeenCalledWith({ name: "Home" });
    wrapper.unmount();
  });

  it("shows the loading state while authentication is pending", async () => {
    let resolveLogin!: () => void;
    login.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLogin = resolve;
        })
    );
    const wrapper = mountLogin();

    await wrapper.get('input[placeholder="Usuario"]').setValue("Mara");
    await wrapper.get('input[placeholder="Contraseña"]').setValue("secret");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.get('button[type="submit"]').text()).toContain("Accediendo...");
    expect(wrapper.get('button[type="submit"]').attributes("disabled")).toBeDefined();

    resolveLogin();
    await flushPromises();
    wrapper.unmount();
  });

  it("replaces the access request card with a direct registration link", () => {
    const wrapper = mountLogin();
    const cardLink = wrapper
      .findAllComponents({ name: "RouterLink" })
      .find((link) => link.text().includes("¿Te gusta lo que ves y quieres votar discos?"));

    expect(cardLink).toBeDefined();
    expect(cardLink?.props("to")).toEqual({ name: "Register" });
    expect(cardLink?.text()).toContain("Regístrate en Riff Valley app");
    expect(cardLink?.text()).not.toContain("Solicita acceso");
    expect(wrapper.text()).not.toContain("¿No tienes cuenta?");
    expect(wrapper.text()).not.toContain("Solicita acceso a Riff Valley app");
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("shows the existing invalid-credentials message and stays on login", async () => {
    login.mockRejectedValue(new SessionAuthError("Invalid credentials", "unauthenticated", 401));
    const wrapper = mountLogin();

    await wrapper.get('input[placeholder="Usuario"]').setValue("Mara");
    await wrapper.get('input[placeholder="Contraseña"]').setValue("wrong");
    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(wrapper.text()).toContain("Usuario o contraseña incorrectos.");
    expect(push).not.toHaveBeenCalled();
    expect(wrapper.get('button[type="submit"]').text()).toContain("Login");
    wrapper.unmount();
  });

  it("labels credentials and no longer exposes an access request dialog", () => {
    const wrapper = mount(LoginPage, {
      attachTo: document.body,
      global: {
        stubs: { RouterLink: { name: "RouterLink", props: ["to"], template: "<a><slot /></a>" } },
      },
    });
    const username = wrapper.get("#login-username").element as HTMLInputElement;
    const password = wrapper.get("#login-password").element as HTMLInputElement;
    expect(document.querySelector('label[for="login-username"]')?.control).toBe(username);
    expect(document.querySelector('label[for="login-password"]')?.control).toBe(password);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(wrapper.text()).not.toContain("Solicita acceso");
    expect(wrapper.text()).not.toContain("Dinos tu email y un alias");
    wrapper.unmount();
  });
});
