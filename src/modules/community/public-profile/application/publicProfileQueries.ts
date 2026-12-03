import { computed, toValue, watch, type MaybeRefOrGetter } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { getPublicProfile, isPublicProfilePeriod } from "../api/publicProfileApi";
import type { PublicProfilePeriod } from "../types/publicProfile";

export const publicProfileQueryRoot = ["community", "public-profile"] as const;
export const publicProfileDetailsQueryKey = [...publicProfileQueryRoot, "details"] as const;

export function publicProfileQueryKeyForSession(
  profileId: string | null,
  period: PublicProfilePeriod,
  viewerId: string | null,
  generation: number
) {
  return [...publicProfileDetailsQueryKey, profileId, period, viewerId, generation] as const;
}

type AuthSession = ReturnType<typeof useAuthStore>;

function isCurrentSession(auth: AuthSession, viewerId: string | null, generation: number): boolean {
  return (
    auth.authStatus === "authenticated" &&
    auth.isAuthenticated &&
    !!viewerId &&
    auth.userId === viewerId &&
    auth.authSessionGeneration === generation
  );
}

function assertCurrentSession(
  auth: AuthSession,
  viewerId: string | null,
  generation: number,
  signal: AbortSignal
): asserts viewerId is string {
  if (signal.aborted || !isCurrentSession(auth, viewerId, generation)) {
    throw new Error("La sesión cambió antes de completar la consulta del perfil.");
  }
}

export function publicProfileErrorMessage(error: unknown): string {
  const status =
    typeof error === "object" && error !== null && "response" in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined;
  if (status === 404) return "Este perfil no existe o ya no está disponible.";
  if (status === 401) return "Tu sesión ya no está disponible. Inicia sesión de nuevo.";
  return "No se pudo cargar el perfil. Comprueba la conexión e inténtalo de nuevo.";
}

function shouldRetryProfileQuery(failureCount: number, error: unknown): boolean {
  const status =
    typeof error === "object" && error !== null && "response" in error
      ? (error as { response?: { status?: number } }).response?.status
      : undefined;
  return failureCount < 1 && !(status !== undefined && status >= 400 && status < 500);
}

export function usePublicProfileQueries(
  profileIdSource: MaybeRefOrGetter<string | null>,
  periodSource: MaybeRefOrGetter<PublicProfilePeriod>
) {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const profileId = computed(() => toValue(profileIdSource));
  const period = computed(() => toValue(periodSource));
  const viewerId = computed(() => auth.userId);
  const generation = computed(() => auth.authSessionGeneration);
  const isAuthenticated = computed(
    () => auth.authStatus === "authenticated" && auth.isAuthenticated && !!auth.userId
  );
  const queryKey = computed(() =>
    publicProfileQueryKeyForSession(profileId.value, period.value, viewerId.value, generation.value)
  );
  const enabled = computed(
    () => isAuthenticated.value && !!profileId.value && isPublicProfilePeriod(period.value)
  );

  const profileQuery = useQuery({
    queryKey,
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: shouldRetryProfileQuery,
    queryFn: async ({ queryKey: key, signal }) => {
      const [, , , requestedProfileId, requestedPeriod, requestedViewerId, requestedGeneration] =
        key;
      if (!requestedProfileId) throw new Error("Falta el identificador del perfil.");
      assertCurrentSession(auth, requestedViewerId, requestedGeneration, signal);
      const profile = await getPublicProfile(requestedProfileId, requestedPeriod, signal);
      assertCurrentSession(auth, requestedViewerId, requestedGeneration, signal);
      if (profile.user.id !== requestedProfileId || profile.period !== requestedPeriod) {
        throw new Error("La respuesta no corresponde al perfil y periodo solicitados.");
      }
      return profile;
    },
  });

  watch(
    enabled,
    (active, wasActive) => {
      if (wasActive && !active) {
        void queryClient.cancelQueries({ queryKey: queryKey.value, exact: true });
      }
    },
    { flush: "sync" }
  );

  return {
    profileQuery,
    isProfileInitialLoading: computed(
      () => profileQuery.isPending.value && !profileQuery.data.value
    ),
    profileError: computed(() =>
      profileQuery.isError.value && !profileQuery.data.value
        ? publicProfileErrorMessage(profileQuery.error.value)
        : null
    ),
  };
}
