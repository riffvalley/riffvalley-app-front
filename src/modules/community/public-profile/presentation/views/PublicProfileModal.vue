<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { discCardDialogKey } from "@/composables/discCardDialog";
import PublicProfileView from "./PublicProfileView.vue";
import { usePublicProfileQueries } from "../../application/publicProfileQueries";
import type { PublicProfilePeriod, PublicProfileUser } from "../../types/publicProfile";

const route = useRoute();
const router = useRouter();
const discCardDialog = inject(discCardDialogKey, null);
const closeButton = ref<HTMLButtonElement | null>(null);
const profileId = computed(() => {
  const value = route.params.userId;
  return typeof value === "string" ? value : null;
});
const currentYear = new Date().getUTCFullYear();
const period = ref<PublicProfilePeriod>(currentYear);
const profileUser = ref<PublicProfileUser | null>(null);
watch(
  profileId,
  () => {
    profileUser.value = null;
    period.value = currentYear;
  },
  { flush: "sync" }
);

const { profileQuery, isProfileInitialLoading, profileError } = usePublicProfileQueries(
  profileId,
  period
);
const currentProfile = computed(() => {
  const result = profileQuery.data.value;
  return result?.user.id === profileId.value && result.period === period.value ? result : null;
});

watch(
  [profileId, () => profileQuery.data.value],
  ([id, result]) => {
    if (profileUser.value?.id !== id) profileUser.value = null;
    if (result?.user.id === id) profileUser.value = result.user;
  },
  { immediate: true, flush: "sync" }
);

function close(): void {
  if (typeof window.history.state?.back === "string") {
    router.back();
  } else {
    void router.replace({ name: "Home" });
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Escape") return;
  // Con una ficha de disco abierta encima, Escape es para ella.
  if (discCardDialog?.isOpen.value) return;
  // Escape cierra solo el perfil, no los modales de la página que queda debajo.
  event.stopPropagation();
  close();
}

onMounted(() => {
  closeButton.value?.focus();
  window.addEventListener("keydown", onKeydown, true);
});
onUnmounted(() => window.removeEventListener("keydown", onKeydown, true));
</script>

<template>
  <!-- Mismo patrón que el resto de modales (ficha de artista, mundo musical):
       fondo oscuro con blur, superficie rounded-2xl con borde y botón de cerrar flotante. -->
  <div
    class="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm sm:p-4"
    data-test="public-profile-overlay"
    @click.self="close"
  >
    <section
      class="relative flex max-h-[96dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-900 shadow-2xl dark:border-white/10 dark:bg-rv-darkSurface dark:text-white sm:max-h-[92dvh]"
      role="dialog"
      aria-modal="true"
      :aria-label="profileQuery.data.value?.user.displayName ?? 'Perfil público'"
    >
      <button
        ref="closeButton"
        type="button"
        aria-label="Cerrar perfil"
        class="absolute right-3 top-3 z-10 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-0 bg-rv-navy p-0 text-white shadow-md transition hover:bg-rv-pink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-pink"
        @click="close"
      >
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <PublicProfileView
          :profile="currentProfile"
          :profile-user="profileUser"
          :period="period"
          :loading="isProfileInitialLoading"
          :error="profileError"
          @update:period="period = $event"
          @retry="profileQuery.refetch()"
          @refresh-profile="profileQuery.refetch()"
        />
      </div>
    </section>
  </div>
</template>
