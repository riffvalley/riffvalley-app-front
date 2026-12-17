import { computed } from "vue";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { useAuthStore } from "@/modules/identity/auth";
import { hasMinimumRole } from "@/modules/identity/shared";
import {
  createAwardEdition,
  createAwardGenre,
  deleteAwardEdition,
  deleteAwardGenre,
  replaceAwardEditionDiscs,
  updateAwardEdition,
  updateAwardGenre,
} from "../api/awardsApi";
import type { AwardEditionInput, AwardEditionUpdateInput, AwardGenreInput } from "../types/award";
import { awardsQueryKeys, type AwardsSession } from "./awardsQueries";

export function useAwardsOperations() {
  const auth = useAuthStore();
  const queryClient = useQueryClient();
  const session = computed<AwardsSession>(() => ({
    userId: auth.userId,
    generation: auth.authSessionGeneration,
    role: auth.role,
  }));
  function assertSession(requested: AwardsSession) {
    if (
      !requested.userId ||
      auth.authStatus !== "authenticated" ||
      auth.userId !== requested.userId ||
      auth.authSessionGeneration !== requested.generation ||
      auth.role !== requested.role ||
      !hasMinimumRole(auth.role, "riffvalley")
    )
      throw new Error("La sesión cambió durante la operación. Vuelve a intentarlo.");
  }
  const createGenre = useMutation({
    mutationFn: async (input: AwardGenreInput) => {
      const requested = { ...session.value };
      assertSession(requested);
      const result = await createAwardGenre(input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ result, requested }) => {
      queryClient.setQueryData(awardsQueryKeys.genre(requested, result.id), result);
      await queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) });
    },
  });
  const updateGenre = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: AwardGenreInput }) => {
      const requested = { ...session.value };
      assertSession(requested);
      const result = await updateAwardGenre(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ result, requested }) => {
      queryClient.setQueryData(awardsQueryKeys.genre(requested, result.id), result);
      await queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) });
    },
  });
  const removeGenre = useMutation({
    mutationFn: async (id: string) => {
      const requested = { ...session.value };
      assertSession(requested);
      await deleteAwardGenre(id);
      assertSession(requested);
      return { id, requested };
    },
    onSuccess: async ({ id, requested }) => {
      queryClient.removeQueries({ queryKey: awardsQueryKeys.genre(requested, id), exact: true });
      queryClient.removeQueries({ queryKey: awardsQueryKeys.editions(requested, id) });
      queryClient.removeQueries({ queryKey: awardsQueryKeys.editionsDetail(requested, id) });
      await queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) });
    },
  });
  const createEdition = useMutation({
    mutationFn: async ({ genreId, input }: { genreId: string; input: AwardEditionInput }) => {
      const requested = { ...session.value };
      assertSession(requested);
      const result = await createAwardEdition(genreId, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ result, requested }) => {
      queryClient.setQueryData(
        awardsQueryKeys.edition(requested, result.awardGenreId, result.id),
        result
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) }),
        queryClient.invalidateQueries({
          queryKey: awardsQueryKeys.genre(requested, result.awardGenreId),
        }),
        queryClient.invalidateQueries({
          queryKey: awardsQueryKeys.editions(requested, result.awardGenreId),
        }),
      ]);
    },
  });
  const updateEdition = useMutation({
    mutationFn: async ({
      genreId,
      editionId,
      input,
    }: {
      genreId: string;
      editionId: string;
      input: AwardEditionUpdateInput;
    }) => {
      const requested = { ...session.value };
      assertSession(requested);
      const result = await updateAwardEdition(genreId, editionId, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ result, requested }) => {
      queryClient.setQueryData(
        awardsQueryKeys.edition(requested, result.awardGenreId, result.id),
        result
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) }),
        queryClient.invalidateQueries({
          queryKey: awardsQueryKeys.editions(requested, result.awardGenreId),
        }),
      ]);
    },
  });
  const removeEdition = useMutation({
    mutationFn: async ({ genreId, editionId }: { genreId: string; editionId: string }) => {
      const requested = { ...session.value };
      assertSession(requested);
      await deleteAwardEdition(genreId, editionId);
      assertSession(requested);
      return { genreId, editionId, requested };
    },
    onSuccess: async ({ genreId, editionId, requested }) => {
      queryClient.removeQueries({
        queryKey: awardsQueryKeys.edition(requested, genreId, editionId),
        exact: true,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) }),
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genre(requested, genreId) }),
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.editions(requested, genreId) }),
      ]);
    },
  });
  const replaceEditionDiscs = useMutation({
    mutationFn: async ({
      genreId,
      editionId,
      discIds,
    }: {
      genreId: string;
      editionId: string;
      discIds: string[];
    }) => {
      const requested = { ...session.value };
      assertSession(requested);
      const result = await replaceAwardEditionDiscs(genreId, editionId, discIds);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ result, requested }) => {
      queryClient.setQueryData(
        awardsQueryKeys.edition(requested, result.awardGenreId, result.id),
        result
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: awardsQueryKeys.genres(requested) }),
        queryClient.invalidateQueries({
          queryKey: awardsQueryKeys.genre(requested, result.awardGenreId),
        }),
        queryClient.invalidateQueries({
          queryKey: awardsQueryKeys.editions(requested, result.awardGenreId),
        }),
      ]);
    },
  });
  return {
    session,
    createGenre,
    updateGenre,
    removeGenre,
    createEdition,
    updateEdition,
    removeEdition,
    replaceEditionDiscs,
  };
}
