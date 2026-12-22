import { isAxiosError } from "axios";
import { computed, reactive, ref } from "vue";
import {
  getPasswordValidationError,
  PASSWORD_MAX_LENGTH,
} from "../../password-recovery/utils/passwordValidation";
import { registerPublicAccount } from "../api/publicRegister";

export const USERNAME_MIN_LENGTH = 4;
export const EMAIL_MAX_LENGTH = 254;
export { PASSWORD_MAX_LENGTH };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const TURNSTILE_REQUIRED_MESSAGE =
  "Completa la verificación de seguridad antes de continuar.";

export interface PublicRegisterTurnstileControls {
  getToken: () => string | null;
  reset: () => void;
  clearToken: () => void;
}

function badRequestMessage(data: unknown): string {
  const message =
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string"
      ? data.message
      : "";

  switch (message) {
    case "Username is already taken":
      return "Ese nombre de usuario ya está en uso. Elige otro.";
    case "Email is already registered":
      return "Ese correo electrónico ya está registrado.";
    case "Passwords do not match":
      return "Las contraseñas no coinciden.";
    case "Verification token is not valid":
      return "No se pudo validar la verificación de seguridad. Vuelve a completarla e inténtalo de nuevo.";
    default:
      return "Revisa los datos del formulario e inténtalo de nuevo.";
  }
}

export function mapPublicRegisterError(cause: unknown): string {
  if (isAxiosError(cause)) {
    const status = cause.response?.status;
    if (status === 400) return badRequestMessage(cause.response?.data);
    if (status === 429) {
      return "Se han realizado demasiados intentos. Espera un momento antes de volver a intentarlo.";
    }
    if (status === 503) {
      return "El servicio de verificación no está disponible temporalmente. Inténtalo más tarde.";
    }
    if (!cause.response) {
      return "No se pudo conectar con el servicio. Comprueba tu conexión e inténtalo de nuevo.";
    }
  }

  return "No se pudo completar el registro. Inténtalo de nuevo.";
}

export function usePublicRegisterForm(turnstile: PublicRegisterTurnstileControls) {
  const username = ref("");
  const email = ref("");
  const password = ref("");
  const confirmPassword = ref("");
  const showPassword = ref(false);
  const showConfirmation = ref(false);
  const touched = reactive({
    username: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const submitting = ref(false);
  const completed = ref(false);
  const error = ref<string | null>(null);

  const usernameError = computed(() => {
    const value = username.value.trim();
    if (!value) return "Introduce un nombre de usuario.";
    if (value.length < USERNAME_MIN_LENGTH) {
      return `El nombre de usuario debe tener al menos ${USERNAME_MIN_LENGTH} caracteres.`;
    }
    return null;
  });

  const emailError = computed(() => {
    const value = email.value.trim();
    if (!value) return "Introduce tu correo electrónico.";
    if (value.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
      return "Introduce un correo electrónico válido.";
    }
    return null;
  });

  const passwordError = computed(() => {
    if (!password.value) return "Introduce una contraseña.";
    return getPasswordValidationError(password.value);
  });

  const confirmPasswordError = computed(() => {
    if (!confirmPassword.value) return "Confirma tu contraseña.";
    if (password.value !== confirmPassword.value) return "Las contraseñas no coinciden.";
    return null;
  });

  const hasValidationErrors = computed(
    () =>
      Boolean(usernameError.value) ||
      Boolean(emailError.value) ||
      Boolean(passwordError.value) ||
      Boolean(confirmPasswordError.value)
  );

  function touchField(field: keyof typeof touched): void {
    touched[field] = true;
  }

  async function submit(): Promise<void> {
    if (submitting.value || completed.value) return;

    error.value = null;
    touched.username = true;
    touched.email = true;
    touched.password = true;
    touched.confirmPassword = true;

    if (hasValidationErrors.value) return;

    const turnstileToken = turnstile.getToken();
    if (!turnstileToken) {
      error.value = TURNSTILE_REQUIRED_MESSAGE;
      return;
    }

    submitting.value = true;
    try {
      await registerPublicAccount({
        username: username.value.trim(),
        email: email.value.trim(),
        password: password.value,
        confirmPassword: confirmPassword.value,
        turnstileToken,
      });
      turnstile.clearToken();
      username.value = "";
      email.value = "";
      password.value = "";
      confirmPassword.value = "";
      showPassword.value = false;
      showConfirmation.value = false;
      completed.value = true;
    } catch (cause: unknown) {
      error.value = mapPublicRegisterError(cause);
      turnstile.reset();
    } finally {
      submitting.value = false;
    }
  }

  return {
    username,
    email,
    password,
    confirmPassword,
    showPassword,
    showConfirmation,
    touched,
    submitting,
    completed,
    error,
    usernameError,
    emailError,
    passwordError,
    confirmPasswordError,
    hasValidationErrors,
    touchField,
    submit,
  };
}
