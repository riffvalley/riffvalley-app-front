import { beforeEach, describe, expect, it, vi } from "vitest";
import { isAxiosError } from "axios";

const registerPublicAccount = vi.hoisted(() => vi.fn());
vi.mock("../api/publicRegister", () => ({ registerPublicAccount }));

import {
  mapPublicRegisterError,
  TURNSTILE_REQUIRED_MESSAGE,
  usePublicRegisterForm,
} from "./usePublicRegisterForm";

function requestFailure(status: number | undefined, data?: unknown): unknown {
  return Object.assign(new Error("Request failed"), {
    isAxiosError: true,
    response: status === undefined ? undefined : { status, data },
  });
}

function createTurnstile(token: string | null = "turnstile-token") {
  return {
    getToken: vi.fn(() => token),
    reset: vi.fn(),
    clearToken: vi.fn(),
  };
}

function fillValidForm(form: ReturnType<typeof usePublicRegisterForm>): void {
  form.username.value = "  new-user  ";
  form.email.value = "  new@example.test  ";
  form.password.value = "Password1";
  form.confirmPassword.value = "Password1";
}

describe("usePublicRegisterForm", () => {
  beforeEach(() => {
    registerPublicAccount.mockReset();
  });

  it("validates every field before requesting the backend", async () => {
    const turnstile = createTurnstile();
    const form = usePublicRegisterForm(turnstile);

    await form.submit();

    expect(turnstile.getToken).not.toHaveBeenCalled();
    expect(registerPublicAccount).not.toHaveBeenCalled();
    expect(form.touched).toEqual({
      username: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    expect(form.usernameError.value).toContain("nombre de usuario");
    expect(form.emailError.value).toContain("correo electrónico");
    expect(form.passwordError.value).toContain("contraseña");
    expect(form.confirmPasswordError.value).toContain("Confirma");
  });

  it("rejects a short username, invalid email, weak password, and mismatched confirmation", async () => {
    const form = usePublicRegisterForm(createTurnstile());
    form.username.value = "abc";
    form.email.value = "not-an-email";
    form.password.value = "weak";
    form.confirmPassword.value = "different";

    await form.submit();

    expect(registerPublicAccount).not.toHaveBeenCalled();
    expect(form.usernameError.value).toContain("al menos 4 caracteres");
    expect(form.emailError.value).toContain("válido");
    expect(form.passwordError.value).toContain("al menos 6 caracteres");
    expect(form.confirmPasswordError.value).toContain("no coinciden");
  });

  it("requires a Turnstile token before calling the API", async () => {
    const turnstile = createTurnstile(null);
    const form = usePublicRegisterForm(turnstile);
    fillValidForm(form);

    await form.submit();

    expect(registerPublicAccount).not.toHaveBeenCalled();
    expect(form.error.value).toBe(TURNSTILE_REQUIRED_MESSAGE);
    expect(form.submitting.value).toBe(false);
  });

  it("submits trimmed values plus the Turnstile token and clears credentials without logging in", async () => {
    registerPublicAccount.mockResolvedValue(undefined);
    const turnstile = createTurnstile();
    const form = usePublicRegisterForm(turnstile);
    fillValidForm(form);
    form.showPassword.value = true;
    form.showConfirmation.value = true;

    await form.submit();

    expect(registerPublicAccount).toHaveBeenCalledWith({
      username: "new-user",
      email: "new@example.test",
      password: "Password1",
      confirmPassword: "Password1",
      turnstileToken: "turnstile-token",
    });
    expect(form.completed.value).toBe(true);
    expect(form.error.value).toBeNull();
    expect(form.username.value).toBe("");
    expect(form.email.value).toBe("");
    expect(form.password.value).toBe("");
    expect(form.confirmPassword.value).toBe("");
    expect(form.showPassword.value).toBe(false);
    expect(form.showConfirmation.value).toBe(false);
    expect(turnstile.clearToken).toHaveBeenCalledTimes(1);
    expect(turnstile.reset).not.toHaveBeenCalled();
  });

  it("prevents duplicate submissions while a request is pending", async () => {
    let resolveRequest!: () => void;
    registerPublicAccount.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveRequest = resolve;
      })
    );
    const form = usePublicRegisterForm(createTurnstile());
    fillValidForm(form);

    const first = form.submit();
    const second = form.submit();

    expect(registerPublicAccount).toHaveBeenCalledTimes(1);
    expect(form.submitting.value).toBe(true);

    resolveRequest();
    await Promise.all([first, second]);
    expect(form.submitting.value).toBe(false);
    expect(form.completed.value).toBe(true);
  });

  it("maps safe Spanish messages for backend failures and resets Turnstile", async () => {
    const cases: Array<[unknown, string]> = [
      [
        requestFailure(400, { message: "Username is already taken" }),
        "Ese nombre de usuario ya está en uso.",
      ],
      [
        requestFailure(400, { message: "Email is already registered" }),
        "Ese correo electrónico ya está registrado.",
      ],
      [
        requestFailure(400, { message: "Verification token is not valid" }),
        "No se pudo validar la verificación de seguridad.",
      ],
      [requestFailure(429), "demasiados intentos"],
      [requestFailure(503), "no está disponible temporalmente"],
      [requestFailure(undefined), "Comprueba tu conexión"],
      [requestFailure(500, { message: "database exploded" }), "No se pudo completar el registro"],
      [new Error("Unexpected public registration response"), "No se pudo completar el registro"],
    ];

    for (const [failure, expectedMessage] of cases) {
      const turnstile = createTurnstile();
      const form = usePublicRegisterForm(turnstile);
      fillValidForm(form);
      registerPublicAccount.mockRejectedValueOnce(failure);

      await form.submit();

      expect(form.error.value).toContain(expectedMessage);
      expect(form.completed.value).toBe(false);
      expect(form.submitting.value).toBe(false);
      expect(form.username.value).toBe("  new-user  ");
      expect(turnstile.reset).toHaveBeenCalledTimes(1);
    }
  });

  it("never exposes unknown backend messages", async () => {
    const form = usePublicRegisterForm(createTurnstile());
    fillValidForm(form);
    registerPublicAccount.mockRejectedValueOnce(
      requestFailure(400, { message: "Internal token abc123 failed" })
    );

    await form.submit();

    expect(form.error.value).toBe("Revisa los datos del formulario e inténtalo de nuevo.");
    expect(form.error.value).not.toContain("abc123");
  });
});

describe("mapPublicRegisterError", () => {
  it("distinguishes Axios network failures from unexpected failures", () => {
    expect(isAxiosError(requestFailure(undefined))).toBe(true);
    expect(mapPublicRegisterError(requestFailure(undefined))).toContain("Comprueba tu conexión");
    expect(mapPublicRegisterError(new Error("unexpected"))).toBe(
      "No se pudo completar el registro. Inténtalo de nuevo."
    );
  });
});
