import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { hasMinimumRole } from "@/modules/identity/shared";
import {
  createAdministrativeTop,
  deleteAdministrativeTop,
  deleteTopReelCover,
  getAdministrativeTop,
  updateAdministrativeTop,
  uploadTopReelCover,
} from "../api/topsApi";
import type { AdministrativeTop, CreateTopInput, UpdateTopInput } from "../types/top";
import type { TopsSession } from "./topsQueries";

export const topDetailQueryKey = (session: TopsSession, id: string) =>
  [
    "editorial",
    "tops",
    "admin-detail",
    session.userId,
    session.generation,
    session.role,
    id,
  ] as const;

const sessionListPrefix = (session: TopsSession) =>
  ["editorial", "tops", "admin-list", session.userId, session.generation, session.role] as const;

function authenticated(auth: ReturnType<typeof useAuthStore>): boolean {
  return auth.authStatus === "authenticated" && auth.isAuthenticated && Boolean(auth.userId);
}

function assertCurrentSession(
  auth: ReturnType<typeof useAuthStore>,
  session: TopsSession,
  signal?: AbortSignal
): asserts session is TopsSession & { userId: string } {
  if (
    signal?.aborted ||
    !session.userId ||
    !authenticated(auth) ||
    auth.userId !== session.userId ||
    auth.authSessionGeneration !== session.generation ||
    auth.role !== session.role
  ) {
    throw new Error("La sesión cambió durante la operación de Tops. Vuelve a intentarlo.");
  }
}

export function useTopOperations(id: MaybeRefOrGetter<string>) {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const session = computed<TopsSession>(() => ({
    userId: auth.userId,
    generation: auth.authSessionGeneration,
    role: auth.role,
  }));
  const detailKey = computed(() => topDetailQueryKey(session.value, toValue(id)));
  const enabled = computed(
    () => Boolean(toValue(id)) && authenticated(auth) && hasMinimumRole(auth.role, "riffvalley")
  );

  const detail = useQuery({
    queryKey: detailKey,
    enabled,
    staleTime: 15_000,
    retry: 1,
    queryFn: async ({ queryKey, signal }) => {
      const requested = { userId: queryKey[3], generation: queryKey[4], role: queryKey[5] };
      assertCurrentSession(auth, requested, signal);
      const result = await getAdministrativeTop(queryKey[6], signal);
      assertCurrentSession(auth, requested, signal);
      return result;
    },
  });

  function writeSessionGuard(requested: TopsSession) {
    assertCurrentSession(auth, requested);
  }

  async function refreshTop(top: AdministrativeTop, requested: TopsSession) {
    writeSessionGuard(requested);
    queryClient.setQueryData(topDetailQueryKey(requested, top.id), top);
    await queryClient.invalidateQueries({ queryKey: sessionListPrefix(requested) });
  }

  const create = useMutation({
    mutationFn: async ({ input, requested }: { input: CreateTopInput; requested: TopsSession }) => {
      writeSessionGuard(requested);
      const result = await createAdministrativeTop(input);
      writeSessionGuard(requested);
      return { result, requested };
    },
    onSuccess: ({ result, requested }) => refreshTop(result, requested),
  });
  const update = useMutation({
    mutationFn: async ({
      topId,
      input,
      requested,
    }: {
      topId: string;
      input: UpdateTopInput;
      requested: TopsSession;
    }) => {
      writeSessionGuard(requested);
      const result = await updateAdministrativeTop(topId, input);
      writeSessionGuard(requested);
      return { result, requested };
    },
    onSuccess: ({ result, requested }) => refreshTop(result, requested),
  });
  const remove = useMutation({
    mutationFn: async ({ topId, requested }: { topId: string; requested: TopsSession }) => {
      writeSessionGuard(requested);
      await deleteAdministrativeTop(topId);
      writeSessionGuard(requested);
      return { topId, requested };
    },
    onSuccess: async ({ topId, requested }) => {
      queryClient.removeQueries({ queryKey: topDetailQueryKey(requested, topId), exact: true });
      await queryClient.invalidateQueries({ queryKey: sessionListPrefix(requested) });
    },
  });
  const uploadCover = useMutation({
    mutationFn: async ({
      topId,
      file,
      requested,
    }: {
      topId: string;
      file: File;
      requested: TopsSession;
    }) => {
      writeSessionGuard(requested);
      const result = await uploadTopReelCover(topId, file);
      writeSessionGuard(requested);
      return { result, requested };
    },
    onSuccess: ({ result, requested }) => refreshTop(result, requested),
  });
  const removeCover = useMutation({
    mutationFn: async ({ topId, requested }: { topId: string; requested: TopsSession }) => {
      writeSessionGuard(requested);
      const result = await deleteTopReelCover(topId);
      writeSessionGuard(requested);
      return { result, requested };
    },
    onSuccess: ({ result, requested }) => refreshTop(result, requested),
  });

  return { session, detail, create, update, remove, uploadCover, removeCover };
}
