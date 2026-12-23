import { useMutation, useQueryClient } from "@tanstack/vue-query";
import {
  createRoadmapLabel,
  createRoadmapObjective,
  createRoadmapVersion,
  createRoadmapYear,
  deleteRoadmapLabel,
  deleteRoadmapObjective,
  deleteRoadmapVersion,
  deleteRoadmapYear,
  moveRoadmapObjective,
  reorderRoadmapObjectives,
  updateRoadmapLabel,
  updateRoadmapObjective,
  updateRoadmapVersion,
  updateRoadmapYear,
} from "../api/roadmapApi";
import type {
  CreateRoadmapLabelInput,
  CreateRoadmapObjectiveInput,
  CreateRoadmapVersionInput,
  CreateRoadmapYearInput,
  MoveRoadmapObjectiveInput,
  UpdateRoadmapLabelInput,
  UpdateRoadmapObjectiveInput,
  UpdateRoadmapVersionInput,
  UpdateRoadmapYearInput,
} from "../types/roadmap";
import {
  canManageRoadmap,
  roadmapQueryKeys,
  useRoadmapSession,
  type RoadmapSession,
} from "./roadmapQueries";

export function useRoadmapOperations() {
  const { auth, session } = useRoadmapSession();
  const queryClient = useQueryClient();

  const captureSession = (): RoadmapSession => ({ ...session.value });

  function isCurrentSession(requested: RoadmapSession): boolean {
    return (
      Boolean(requested.userId) &&
      canManageRoadmap(auth) &&
      auth.userId === requested.userId &&
      auth.authSessionGeneration === requested.generation &&
      auth.role === requested.role
    );
  }

  function assertSession(requested: RoadmapSession): void {
    if (!isCurrentSession(requested)) {
      throw new Error("La sesión cambió durante la operación de Roadmap. Vuelve a intentarlo.");
    }
  }

  async function invalidateTree(requested: RoadmapSession): Promise<void> {
    if (!isCurrentSession(requested)) return;
    await queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.tree(requested) });
  }

  async function invalidateTreeAndLabels(requested: RoadmapSession): Promise<void> {
    if (!isCurrentSession(requested)) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.tree(requested) }),
      queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.labels(requested) }),
    ]);
  }

  const createYear = useMutation({
    mutationFn: async (input: CreateRoadmapYearInput) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await createRoadmapYear(input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const updateYear = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateRoadmapYearInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await updateRoadmapYear(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const deleteYear = useMutation({
    mutationFn: async (id: string) => {
      const requested = captureSession();
      assertSession(requested);
      await deleteRoadmapYear(id);
      assertSession(requested);
      return { id, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const createVersion = useMutation({
    mutationFn: async ({ yearId, input }: { yearId: string; input: CreateRoadmapVersionInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await createRoadmapVersion(yearId, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const updateVersion = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateRoadmapVersionInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await updateRoadmapVersion(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const deleteVersion = useMutation({
    mutationFn: async (id: string) => {
      const requested = captureSession();
      assertSession(requested);
      await deleteRoadmapVersion(id);
      assertSession(requested);
      return { id, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const createObjective = useMutation({
    mutationFn: async ({
      versionId,
      input,
    }: {
      versionId: string;
      input: CreateRoadmapObjectiveInput;
    }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await createRoadmapObjective(versionId, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const updateObjective = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateRoadmapObjectiveInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await updateRoadmapObjective(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const deleteObjective = useMutation({
    mutationFn: async (id: string) => {
      const requested = captureSession();
      assertSession(requested);
      await deleteRoadmapObjective(id);
      assertSession(requested);
      return { id, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const reorderObjectives = useMutation({
    mutationFn: async ({
      versionId,
      objectiveIds,
    }: {
      versionId: string;
      objectiveIds: string[];
    }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await reorderRoadmapObjectives(versionId, { objectiveIds });
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const moveObjective = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: MoveRoadmapObjectiveInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await moveRoadmapObjective(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTree(requested),
  });

  const createLabel = useMutation({
    mutationFn: async (input: CreateRoadmapLabelInput) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await createRoadmapLabel(input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTreeAndLabels(requested),
  });

  const updateLabel = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateRoadmapLabelInput }) => {
      const requested = captureSession();
      assertSession(requested);
      const result = await updateRoadmapLabel(id, input);
      assertSession(requested);
      return { result, requested };
    },
    onSuccess: async ({ requested }) => invalidateTreeAndLabels(requested),
  });

  const deleteLabel = useMutation({
    mutationFn: async (id: string) => {
      const requested = captureSession();
      assertSession(requested);
      await deleteRoadmapLabel(id);
      assertSession(requested);
      return { id, requested };
    },
    onSuccess: async ({ requested }) => invalidateTreeAndLabels(requested),
  });

  return {
    session,
    createYear,
    updateYear,
    deleteYear,
    createVersion,
    updateVersion,
    deleteVersion,
    createObjective,
    updateObjective,
    deleteObjective,
    reorderObjectives,
    moveObjective,
    createLabel,
    updateLabel,
    deleteLabel,
  };
}
