import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { hasMinimumRole } from "@/modules/identity/shared";
import { getAdministrativeTops } from "../api/topsApi";
import type { FindTopsParams } from "../types/top";

export interface TopsSession {
  userId: string | null;
  generation: number;
  role: string | null;
}

export interface TopsQueryFilters {
  year: number;
}

type TopsListQueryKey = ReturnType<typeof topsQueryKeys.list>;

export const topsQueryKeys = {
  list: (session: TopsSession, filters: TopsQueryFilters) =>
    [
      "editorial",
      "tops",
      "admin-list",
      session.userId,
      session.generation,
      session.role,
      filters.year,
    ] as const,
};

function isAuthenticated(auth: ReturnType<typeof useAuthStore>): boolean {
  return auth.authStatus === "authenticated" && auth.isAuthenticated && Boolean(auth.userId);
}

function assertSession(
  auth: ReturnType<typeof useAuthStore>,
  requested: TopsSession,
  signal: AbortSignal
): asserts requested is TopsSession & { userId: string } {
  if (
    signal.aborted ||
    !requested.userId ||
    !isAuthenticated(auth) ||
    auth.userId !== requested.userId ||
    auth.authSessionGeneration !== requested.generation ||
    auth.role !== requested.role
  ) {
    throw new Error("La sesión cambió antes de completar la consulta de Tops.");
  }
}

function paramsFromQueryKey(queryKey: TopsListQueryKey): FindTopsParams {
  const [, , , , , , year] = queryKey;
  return { year };
}

export function useTopsQuery(filters: MaybeRefOrGetter<TopsQueryFilters>) {
  const auth = useAuthStore();
  const session = computed<TopsSession>(() => ({
    userId: auth.userId,
    generation: auth.authSessionGeneration,
    role: auth.role,
  }));
  const queryKey = computed(() => topsQueryKeys.list(session.value, toValue(filters)));

  return useQuery({
    queryKey,
    enabled: computed(() => isAuthenticated(auth) && hasMinimumRole(auth.role, "riffvalley")),
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey: requestedKey, signal }) => {
      const typedKey = requestedKey as TopsListQueryKey;
      const requestedSession = {
        userId: typedKey[3],
        generation: typedKey[4],
        role: typedKey[5],
      };
      assertSession(auth, requestedSession, signal);
      const tops = await getAdministrativeTops(paramsFromQueryKey(typedKey), signal);
      assertSession(auth, requestedSession, signal);
      return tops;
    },
  });
}
