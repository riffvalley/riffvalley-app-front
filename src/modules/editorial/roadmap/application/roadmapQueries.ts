import { computed } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { hasMinimumRole } from "@/modules/identity/shared";
import { getRoadmap, getRoadmapLabels } from "../api/roadmapApi";

export interface RoadmapSession {
  userId: string | null;
  generation: number;
  role: string | null;
}

const prefix = (session: RoadmapSession) =>
  ["editorial", "roadmap", session.userId, session.generation, session.role] as const;

export const roadmapQueryKeys = {
  tree: (session: RoadmapSession) => [...prefix(session), "tree"] as const,
  labels: (session: RoadmapSession) => [...prefix(session), "labels"] as const,
};

export function canManageRoadmap(auth: ReturnType<typeof useAuthStore>): boolean {
  return (
    auth.authStatus === "authenticated" &&
    auth.isAuthenticated &&
    Boolean(auth.userId) &&
    hasMinimumRole(auth.role, "superadmin")
  );
}

export function assertRoadmapSession(
  auth: ReturnType<typeof useAuthStore>,
  requested: RoadmapSession,
  signal?: AbortSignal
): asserts requested is RoadmapSession & { userId: string } {
  if (
    signal?.aborted ||
    !requested.userId ||
    !canManageRoadmap(auth) ||
    auth.userId !== requested.userId ||
    auth.authSessionGeneration !== requested.generation ||
    auth.role !== requested.role
  ) {
    throw new Error("La sesión cambió antes de completar la consulta de Roadmap.");
  }
}

function sessionFromKey(queryKey: readonly unknown[]): RoadmapSession {
  return {
    userId: queryKey[2] as string | null,
    generation: queryKey[3] as number,
    role: queryKey[4] as string | null,
  };
}

export function useRoadmapSession() {
  const auth = useAuthStore();
  const session = computed<RoadmapSession>(() => ({
    userId: auth.userId,
    generation: auth.authSessionGeneration,
    role: auth.role,
  }));
  const enabled = computed(() => canManageRoadmap(auth));
  return { auth, session, enabled };
}

export function useRoadmapQuery() {
  const { auth, session, enabled } = useRoadmapSession();
  return useQuery({
    queryKey: computed(() => roadmapQueryKeys.tree(session.value)),
    enabled,
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertRoadmapSession(auth, requested, signal);
      const result = await getRoadmap(signal);
      assertRoadmapSession(auth, requested, signal);
      return result;
    },
  });
}

export function useRoadmapLabelsQuery() {
  const { auth, session, enabled } = useRoadmapSession();
  return useQuery({
    queryKey: computed(() => roadmapQueryKeys.labels(session.value)),
    enabled,
    staleTime: 30_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = sessionFromKey(queryKey);
      assertRoadmapSession(auth, requested, signal);
      const result = await getRoadmapLabels(signal);
      assertRoadmapSession(auth, requested, signal);
      return result;
    },
  });
}
