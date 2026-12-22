<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { useTheme } from "@/composables/useTheme";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "../password-recovery/utils/passwordValidation";
import TurnstileWidget from "./components/TurnstileWidget.vue";
import {
  EMAIL_MAX_LENGTH,
  TURNSTILE_REQUIRED_MESSAGE,
  USERNAME_MIN_LENGTH,
  usePublicRegisterForm,
} from "./composables/usePublicRegisterForm";

const { initTheme } = useTheme();
initTheme();

const turnstileSiteKey = (import.meta.env.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY ?? "").trim();
const isDevelopment = import.meta.env.DEV;
const isTurnstileConfigured = Boolean(turnstileSiteKey);

type TurnstileState = "loading" | "ready" | "verified" | "expired" | "error";

const turnstileToken = ref<string | null>(null);
const turnstileState = ref<TurnstileState>("loading");
const turnstileWidgetRef = ref<{ reset: () => void } | null>(null);
const successEl = ref<HTMLElement | null>(null);

function resetTurnstile(): void {
  turnstileToken.value = null;
  turnstileState.value = "ready";
  turnstileWidgetRef.value?.reset();
}

function clearTurnstileToken(): void {
  turnstileToken.value = null;
}

const {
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
} = usePublicRegisterForm({
  getToken: () => turnstileToken.value,
  reset: resetTurnstile,
  clearToken: clearTurnstileToken,
});

function handleTurnstileLoading(): void {
  turnstileState.value = "loading";
}

function handleTurnstileReady(): void {
  turnstileState.value = "ready";
}

function handleTurnstileToken(token: string): void {
  turnstileToken.value = token;
  turnstileState.value = "verified";
  if (error.value === TURNSTILE_REQUIRED_MESSAGE) error.value = null;
}

function handleTurnstileExpired(): void {
  turnstileToken.value = null;
  turnstileState.value = "expired";
}

function handleTurnstileError(): void {
  turnstileToken.value = null;
  turnstileState.value = "error";
}

function retryTurnstile(): void {
  turnstileToken.value = null;
  turnstileState.value = "loading";
  turnstileWidgetRef.value?.reset();
}

async function handleSubmit(): Promise<void> {
  await submit();
  if (!hasValidationErrors.value) return;

  await nextTick();
  const firstInvalidInput = document.querySelector<HTMLInputElement>(
    '#register-form input[aria-invalid="true"]'
  );
  firstInvalidInput?.focus();
}

watch(completed, async (isCompleted) => {
  if (!isCompleted) return;
  await nextTick();
  successEl.value?.focus();
});
</script>

<template>
  <main
    class="min-h-[100svh] flex items-center justify-center px-4 py-8 bg-gradient-to-br from-orange-50 via-purple-50 to-blue-100 dark:from-[#0d0010] dark:via-rv-darkBg dark:to-[#00102a]"
  >
    <section
      class="w-full max-w-md overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-lg dark:border-white/10 dark:bg-rv-darkCard"
      aria-labelledby="register-title"
    >
      <div
        class="relative px-5 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-5 text-center bg-gradient-to-b from-[#fe7b4a] via-[#a569aa] to-[#1464d0]"
      >
        <img
          src="/bg-mountains.jpg"
          alt=""
          class="absolute bottom-0 left-0 w-full h-full scale-[1.05] origin-bottom pointer-events-none select-none"
        />

        <div class="relative z-10">
          <img
            src="/LOGO-RIFF-VALLEY.svg"
            alt="Riff Valley Logo"
            class="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-2 sm:mb-3 drop-shadow"
          />
          <div class="flex items-baseline justify-center gap-[2px]">
            <span class="font-brand text-3xl sm:text-4xl tracking-wide text-white drop-shadow-sm"
              >RIFF VALLEY</span
            >
            <span
              class="text-sm font-medium tracking-widest lowercase text-white/80 relative top-[2px]"
              >app</span
            >
          </div>
        </div>
      </div>

      <div class="space-y-4 p-6 sm:p-8">
        <template v-if="completed">
          <div
            ref="successEl"
            tabindex="-1"
            role="status"
            aria-live="polite"
            class="text-center focus:outline-none"
          >
            <div
              class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rv-pink to-rv-purple text-white shadow-md"
              aria-hidden="true"
            >
              <i class="fa-solid fa-check text-xl"></i>
            </div>
            <h1
              id="register-title"
              class="text-center text-xl font-bold text-rv-navy dark:text-white"
            >
              Cuenta creada
            </h1>
            <p class="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              Tu cuenta ya está creada. Inicia sesión con tus credenciales para entrar en Riff
              Valley app.
            </p>
          </div>

          <RouterLink
            :to="{ name: 'Login' }"
            class="block w-full rounded-full bg-gradient-to-r from-[#0c6ddc] to-[#0a56b3] px-4 py-3 text-center font-bold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rv-blueDark/30"
          >
            Ir al inicio de sesión
          </RouterLink>
        </template>

        <template v-else>
          <h1
            id="register-title"
            class="text-center text-xl font-bold text-rv-navy dark:text-white"
          >
            Crear tu cuenta
          </h1>
          <p class="text-center text-sm text-gray-600 dark:text-gray-300">
            Regístrate para entrar en Riff Valley app.
          </p>

          <form id="register-form" class="space-y-4" novalidate @submit.prevent="handleSubmit">
            <div>
              <label for="register-username" class="block">
                <span class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Nombre de usuario
                </span>
                <input
                  id="register-username"
                  v-model="username"
                  type="text"
                  name="username"
                  autocomplete="username"
                  :minlength="USERNAME_MIN_LENGTH"
                  required
                  :disabled="submitting"
                  :aria-invalid="touched.username && usernameError ? 'true' : undefined"
                  :aria-describedby="
                    touched.username && usernameError ? 'register-username-error' : undefined
                  "
                  class="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:border-white/20 dark:bg-rv-darkSurface dark:text-white"
                  @blur="touchField('username')"
                />
              </label>
              <p
                v-if="touched.username && usernameError"
                id="register-username-error"
                role="alert"
                class="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {{ usernameError }}
              </p>
            </div>

            <div>
              <label for="register-email" class="block">
                <span class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Correo electrónico
                </span>
                <input
                  id="register-email"
                  v-model="email"
                  type="email"
                  name="email"
                  autocomplete="email"
                  :maxlength="EMAIL_MAX_LENGTH"
                  required
                  :disabled="submitting"
                  :aria-invalid="touched.email && emailError ? 'true' : undefined"
                  :aria-describedby="
                    touched.email && emailError ? 'register-email-error' : undefined
                  "
                  class="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:border-white/20 dark:bg-rv-darkSurface dark:text-white"
                  @blur="touchField('email')"
                />
              </label>
              <p
                v-if="touched.email && emailError"
                id="register-email-error"
                role="alert"
                class="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {{ emailError }}
              </p>
            </div>

            <div>
              <div class="relative">
                <label for="register-password" class="block">
                  <span class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    Contraseña
                  </span>
                  <input
                    id="register-password"
                    v-model="password"
                    :type="showPassword ? 'text' : 'password'"
                    name="new-password"
                    autocomplete="new-password"
                    :maxlength="PASSWORD_MAX_LENGTH"
                    required
                    :disabled="submitting"
                    :aria-invalid="touched.password && passwordError ? 'true' : undefined"
                    :aria-describedby="
                      touched.password && passwordError
                        ? 'register-password-help register-password-error'
                        : 'register-password-help'
                    "
                    class="h-12 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 pr-20 text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:border-white/20 dark:bg-rv-darkSurface dark:text-white"
                    @blur="touchField('password')"
                  />
                </label>
                <button
                  type="button"
                  :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  :aria-pressed="showPassword"
                  :disabled="submitting"
                  class="absolute bottom-0 right-2 flex h-12 items-center rounded px-2 text-sm font-medium text-gray-600 hover:text-rv-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:text-gray-300 dark:hover:text-white"
                  @click="showPassword = !showPassword"
                >
                  {{ showPassword ? "Ocultar" : "Mostrar" }}
                </button>
              </div>
              <p id="register-password-help" class="mt-1 text-xs text-gray-500 dark:text-gray-300">
                Entre {{ PASSWORD_MIN_LENGTH }} y {{ PASSWORD_MAX_LENGTH }} caracteres, con
                mayúscula, minúscula y un número o símbolo.
              </p>
              <p
                v-if="touched.password && passwordError"
                id="register-password-error"
                role="alert"
                class="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {{ passwordError }}
              </p>
            </div>

            <div>
              <div class="relative">
                <label for="register-confirm-password" class="block">
                  <span class="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    Confirmar contraseña
                  </span>
                  <input
                    id="register-confirm-password"
                    v-model="confirmPassword"
                    :type="showConfirmation ? 'text' : 'password'"
                    name="confirm-password"
                    autocomplete="new-password"
                    :maxlength="PASSWORD_MAX_LENGTH"
                    required
                    :disabled="submitting"
                    :aria-invalid="
                      touched.confirmPassword && confirmPasswordError ? 'true' : undefined
                    "
                    :aria-describedby="
                      touched.confirmPassword && confirmPasswordError
                        ? 'register-confirm-password-error'
                        : undefined
                    "
                    class="h-12 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 pr-20 text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:border-white/20 dark:bg-rv-darkSurface dark:text-white"
                    @blur="touchField('confirmPassword')"
                  />
                </label>
                <button
                  type="button"
                  :aria-label="showConfirmation ? 'Ocultar confirmación' : 'Mostrar confirmación'"
                  :aria-pressed="showConfirmation"
                  :disabled="submitting"
                  class="absolute bottom-0 right-2 flex h-12 items-center rounded px-2 text-sm font-medium text-gray-600 hover:text-rv-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink disabled:cursor-wait disabled:opacity-60 dark:text-gray-300 dark:hover:text-white"
                  @click="showConfirmation = !showConfirmation"
                >
                  {{ showConfirmation ? "Ocultar" : "Mostrar" }}
                </button>
              </div>
              <p
                v-if="touched.confirmPassword && confirmPasswordError"
                id="register-confirm-password-error"
                role="alert"
                class="mt-1 text-xs text-red-600 dark:text-red-400"
              >
                {{ confirmPasswordError }}
              </p>
            </div>

            <div v-if="isTurnstileConfigured" class="space-y-2">
              <p class="text-sm font-medium text-gray-700 dark:text-gray-200">
                Verificación de seguridad
              </p>
              <TurnstileWidget
                ref="turnstileWidgetRef"
                :site-key="turnstileSiteKey"
                @loading="handleTurnstileLoading"
                @ready="handleTurnstileReady"
                @token="handleTurnstileToken"
                @expired="handleTurnstileExpired"
                @error="handleTurnstileError"
              />
              <p
                v-if="turnstileState === 'loading'"
                role="status"
                class="text-xs text-gray-500 dark:text-gray-300"
              >
                Cargando verificación de seguridad…
              </p>
              <p
                v-else-if="turnstileState === 'ready'"
                role="status"
                class="text-xs text-gray-500 dark:text-gray-300"
              >
                Completa la verificación de seguridad para poder continuar.
              </p>
              <p
                v-else-if="turnstileState === 'verified'"
                role="status"
                class="text-xs text-green-700 dark:text-green-400"
              >
                Verificación completada.
              </p>
              <div
                v-else-if="turnstileState === 'expired'"
                class="flex flex-wrap items-center justify-between gap-2"
              >
                <p role="alert" class="text-xs text-amber-700 dark:text-amber-300">
                  La verificación ha caducado. Vuelve a completarla.
                </p>
                <button
                  type="button"
                  class="rounded px-2 py-1 text-xs font-semibold text-rv-blueDark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink dark:text-blue-300"
                  @click="retryTurnstile"
                >
                  Reiniciar verificación
                </button>
              </div>
              <div
                v-else-if="turnstileState === 'error'"
                class="flex flex-wrap items-center justify-between gap-2"
              >
                <p role="alert" class="text-xs text-red-600 dark:text-red-400">
                  No se pudo completar la verificación de seguridad.
                </p>
                <button
                  type="button"
                  class="rounded px-2 py-1 text-xs font-semibold text-rv-blueDark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink dark:text-blue-300"
                  @click="retryTurnstile"
                >
                  Reintentar verificación
                </button>
              </div>
            </div>

            <div
              v-else
              role="alert"
              class="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-400/40 dark:bg-amber-500/10 dark:text-amber-200"
            >
              <p v-if="isDevelopment">
                El registro no está disponible porque falta configurar
                <code class="font-mono">VITE_CLOUDFLARE_TURNSTILE_SITE_KEY</code>.
              </p>
              <p v-else>El registro no está disponible en este momento.</p>
            </div>

            <p
              v-if="error"
              role="alert"
              aria-live="assertive"
              class="text-sm text-red-600 dark:text-red-400"
            >
              {{ error }}
            </p>

            <button
              type="submit"
              :disabled="submitting || !isTurnstileConfigured"
              :aria-busy="submitting"
              class="w-full rounded-full bg-gradient-to-r from-[#0c6ddc] to-[#0a56b3] px-4 py-3 font-bold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rv-blueDark/30 disabled:cursor-wait disabled:opacity-60"
            >
              {{ submitting ? "Creando cuenta…" : "Crear cuenta" }}
            </button>
          </form>

          <div class="text-center">
            <RouterLink
              :to="{ name: 'Login' }"
              class="rounded px-2 py-1 text-sm font-medium text-rv-blueDark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rv-pink dark:text-blue-300"
            >
              Volver al inicio de sesión
            </RouterLink>
          </div>
        </template>
      </div>
    </section>
  </main>
</template>
