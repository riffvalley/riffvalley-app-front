<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PublicProfileView from "./PublicProfileView.vue";
import { usePublicProfileQueries } from "../../application/publicProfileQueries";
import type { PublicProfilePeriod, PublicProfileUser } from "../../types/publicProfile";

const route = useRoute();
const router = useRouter();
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
  if (event.key === "Escape") close();
}

onMounted(() => {
  closeButton.value?.focus();
  window.addEventListener("keydown", onKeydown);
});
onUnmounted(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <div
    class="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm sm:p-5"
  >
    <section
      class="relative flex max-h-[96vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/15 dark:bg-rv-darkBg dark:ring-white/10 sm:max-h-[92vh] sm:rounded-2xl"
      role="dialog"
      aria-modal="true"
      :aria-label="profileQuery.data.value?.user.displayName ?? 'Perfil público'"
    >
      <header
        class="flex shrink-0 items-center justify-end gap-4 border-b border-gray-200 px-4 py-3 dark:border-white/10 sm:px-6"
      >
        <button
          ref="closeButton"
          type="button"
          aria-label="Cerrar perfil"
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rv-navy text-white transition-colors hover:bg-rv-pink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rv-purple dark:bg-gray-200 dark:text-rv-navy dark:hover:bg-rv-pink dark:hover:text-white dark:focus-visible:outline-rv-pink"
          @click="close"
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <div class="min-h-0 overflow-y-auto">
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
