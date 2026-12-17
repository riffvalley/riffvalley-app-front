import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { hasMinimumRole } from "@/modules/identity/shared";
import { getAwardEditions, getAwardEdition, getAwardGenre, getAwardGenres } from "../api/awardsApi";

export interface AwardsSession {
  userId: string | null;
  generation: number;
  role: string | null;
}

const prefix = (session: AwardsSession) =>
  ["editorial", "awards", session.userId, session.generation, session.role] as const;

export const awardsQueryKeys = {
  genres: (session: AwardsSession) => [...prefix(session), "genres"] as const,
  genre: (session: AwardsSession, id: string) => [...prefix(session), "genre", id] as const,
  editions: (session: AwardsSession, id: string) => [...prefix(session), "editions", id] as const,
  editionsDetail: (session: AwardsSession, genreId: string) =>
    [...prefix(session), "edition", genreId] as const,
  edition: (session: AwardsSession, genreId: string, editionId: string) =>
    [...awardsQueryKeys.editionsDetail(session, genreId), editionId] as const,
};

function useAwardsSession() {
  const auth = useAuthStore();
  const session = computed<AwardsSession>(() => ({
    userId: auth.userId,
    generation: auth.authSessionGeneration,
    role: auth.role,
  }));
  const enabled = computed(
    () =>
      auth.authStatus === "authenticated" &&
      Boolean(auth.userId) &&
      hasMinimumRole(auth.role, "riffvalley")
  );
  return { auth, session, enabled };
}

function assertSession(
  auth: ReturnType<typeof useAuthStore>,
  requested: AwardsSession,
  signal: AbortSignal
) {
  if (
    signal.aborted ||
    !requested.userId ||
    auth.authStatus !== "authenticated" ||
    auth.userId !== requested.userId ||
    auth.authSessionGeneration !== requested.generation ||
    auth.role !== requested.role ||
    !hasMinimumRole(auth.role, "riffvalley")
  )
    throw new Error("La sesión cambió antes de completar la consulta de Premios.");
}

function sessionFromKey(queryKey: readonly unknown[]): AwardsSession {
  return {
    userId: queryKey[2] as string | null,
    generation: queryKey[3] as number,
    role: queryKey[4] as string | null,
  };
}

export function useAwardGenresQuery() {
  const { auth, session, enabled } = useAwardsSession();
  return useQuery({
    queryKey: computed(() => awardsQueryKeys.genres(session.value)),
    enabled,
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertSession(auth, requested, signal);
      const result = await getAwardGenres(signal);
      assertSession(auth, requested, signal);
      return result;
    },
  });
}

export function useAwardGenreQuery(id: () => string) {
  const { auth, session, enabled } = useAwardsSession();
  return useQuery({
    queryKey: computed(() => awardsQueryKeys.genre(session.value, id())),
    enabled: computed(() => enabled.value && Boolean(id())),
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertSession(auth, requested, signal);
      const result = await getAwardGenre(queryKey.at(-1) as string, signal);
      assertSession(auth, requested, signal);
      return result;
    },
  });
}

export function useAwardEditionsQuery(id: () => string) {
  const { auth, session, enabled } = useAwardsSession();
  return useQuery({
    queryKey: computed(() => awardsQueryKeys.editions(session.value, id())),
    enabled: computed(() => enabled.value && Boolean(id())),
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertSession(auth, requested, signal);
      const result = await getAwardEditions(queryKey.at(-1) as string, signal);
      assertSession(auth, requested, signal);
      return result;
    },
  });
}

export function useAwardEditionQuery(genreId: () => string, editionId: () => string) {
  const { auth, session, enabled } = useAwardsSession();
  return useQuery({
    queryKey: computed(() => awardsQueryKeys.edition(session.value, genreId(), editionId())),
    enabled: computed(() => enabled.value && Boolean(genreId()) && Boolean(editionId())),
    staleTime: 15_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertSession(auth, requested, signal);
      const result = await getAwardEdition(
        queryKey.at(-2) as string,
        queryKey.at(-1) as string,
        signal
      );
      assertSession(auth, requested, signal);
      return result;
    },
  });
}
