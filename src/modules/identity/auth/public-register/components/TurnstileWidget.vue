<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  loadTurnstileScript,
  type TurnstileApi,
  type TurnstileRenderOptions,
} from "../utils/turnstile";

const props = defineProps<{
  siteKey: string;
}>();

const emit = defineEmits<{
  loading: [];
  ready: [];
  token: [token: string];
  expired: [];
  error: [];
}>();

const containerEl = ref<HTMLElement | null>(null);
let widgetId: string | null = null;
let turnstileApi: TurnstileApi | null = null;
let disposed = false;
let renderId = 0;

function clearWidget(): void {
  if (widgetId !== null && turnstileApi) {
    try {
      turnstileApi.remove(widgetId);
    } catch {
      // El widget ya no está disponible; la limpieza del contenedor continúa.
    }
  }
  widgetId = null;
  if (containerEl.value) containerEl.value.innerHTML = "";
}

function isCurrentRender(currentRenderId: number): boolean {
  return !disposed && currentRenderId === renderId;
}

async function mountWidget(): Promise<void> {
  if (disposed || !props.siteKey || !containerEl.value) return;

  const currentRenderId = ++renderId;
  emit("loading");
  clearWidget();

  try {
    const turnstile = await loadTurnstileScript();
    if (!isCurrentRender(currentRenderId) || !containerEl.value) return;
    turnstileApi = turnstile;

    // El modo Managed se configura en la Site Key; el render explícito muestra el widget.
    const options: TurnstileRenderOptions = {
      sitekey: props.siteKey,
      theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
      language: "es",
      appearance: "always",
      callback: (token) => {
        if (isCurrentRender(currentRenderId)) emit("token", token);
      },
      "expired-callback": () => {
        if (isCurrentRender(currentRenderId)) emit("expired");
      },
      "error-callback": () => {
        if (isCurrentRender(currentRenderId)) emit("error");
      },
      "timeout-callback": () => {
        if (isCurrentRender(currentRenderId)) emit("expired");
      },
      "unsupported-callback": () => {
        if (isCurrentRender(currentRenderId)) emit("error");
      },
      "refresh-expired": "auto",
      "refresh-timeout": "auto",
    };

    widgetId = turnstile.render(containerEl.value, options);
    emit("ready");
  } catch {
    if (!isCurrentRender(currentRenderId)) return;
    clearWidget();
    emit("error");
  }
}

function resetWidget(): void {
  if (disposed) return;

  if (widgetId !== null && turnstileApi) {
    try {
      turnstileApi.reset(widgetId);
      emit("ready");
      return;
    } catch {
      clearWidget();
    }
  }

  void mountWidget();
}

watch(
  () => props.siteKey,
  (siteKey) => {
    if (!siteKey) {
      renderId += 1;
      clearWidget();
      return;
    }
    void mountWidget();
  }
);

onMounted(() => {
  void mountWidget();
});

onBeforeUnmount(() => {
  disposed = true;
  renderId += 1;
  clearWidget();
});

defineExpose({ reset: resetWidget });
</script>

<template>
  <div
    ref="containerEl"
    class="flex min-h-[65px] justify-center"
    data-testid="turnstile-widget"
  ></div>
</template>
