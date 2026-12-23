import api from "@services/api/api";
import type {
  CreateRoadmapLabelInput,
  CreateRoadmapObjectiveInput,
  CreateRoadmapVersionInput,
  CreateRoadmapYearInput,
  MoveRoadmapObjectiveInput,
  ReorderRoadmapObjectivesInput,
  RoadmapLabel,
  RoadmapObjective,
  RoadmapVersion,
  RoadmapYear,
  UpdateRoadmapLabelInput,
  UpdateRoadmapObjectiveInput,
  UpdateRoadmapVersionInput,
  UpdateRoadmapYearInput,
} from "../types/roadmap";

function encodeId(id: string): string {
  return encodeURIComponent(id);
}

export async function getRoadmap(signal?: AbortSignal): Promise<RoadmapYear[]> {
  const response = await api.get<RoadmapYear[]>("/roadmap", { signal });
  return response.data;
}

export async function getRoadmapYears(signal?: AbortSignal): Promise<RoadmapYear[]> {
  const response = await api.get<RoadmapYear[]>("/roadmap/years", { signal });
  return response.data;
}

export async function getRoadmapYear(yearId: string, signal?: AbortSignal): Promise<RoadmapYear> {
  const response = await api.get<RoadmapYear>(`/roadmap/years/${encodeId(yearId)}`, { signal });
  return response.data;
}

export async function createRoadmapYear(input: CreateRoadmapYearInput): Promise<RoadmapYear> {
  const response = await api.post<RoadmapYear>("/roadmap/years", input);
  return response.data;
}

export async function updateRoadmapYear(
  yearId: string,
  input: UpdateRoadmapYearInput
): Promise<RoadmapYear> {
  const response = await api.patch<RoadmapYear>(`/roadmap/years/${encodeId(yearId)}`, input);
  return response.data;
}

export async function deleteRoadmapYear(yearId: string): Promise<void> {
  await api.delete(`/roadmap/years/${encodeId(yearId)}`);
}

export async function getRoadmapVersionsByYear(
  yearId: string,
  signal?: AbortSignal
): Promise<RoadmapVersion[]> {
  const response = await api.get<RoadmapVersion[]>(`/roadmap/years/${encodeId(yearId)}/versions`, {
    signal,
  });
  return response.data;
}

export async function createRoadmapVersion(
  yearId: string,
  input: CreateRoadmapVersionInput
): Promise<RoadmapVersion> {
  const response = await api.post<RoadmapVersion>(
    `/roadmap/years/${encodeId(yearId)}/versions`,
    input
  );
  return response.data;
}

export async function getRoadmapVersion(
  versionId: string,
  signal?: AbortSignal
): Promise<RoadmapVersion> {
  const response = await api.get<RoadmapVersion>(`/roadmap/versions/${encodeId(versionId)}`, {
    signal,
  });
  return response.data;
}

export async function updateRoadmapVersion(
  versionId: string,
  input: UpdateRoadmapVersionInput
): Promise<RoadmapVersion> {
  const response = await api.patch<RoadmapVersion>(
    `/roadmap/versions/${encodeId(versionId)}`,
    input
  );
  return response.data;
}

export async function deleteRoadmapVersion(versionId: string): Promise<void> {
  await api.delete(`/roadmap/versions/${encodeId(versionId)}`);
}

export async function getRoadmapObjectivesByVersion(
  versionId: string,
  signal?: AbortSignal
): Promise<RoadmapObjective[]> {
  const response = await api.get<RoadmapObjective[]>(
    `/roadmap/versions/${encodeId(versionId)}/objectives`,
    { signal }
  );
  return response.data;
}

export async function createRoadmapObjective(
  versionId: string,
  input: CreateRoadmapObjectiveInput
): Promise<RoadmapObjective> {
  const response = await api.post<RoadmapObjective>(
    `/roadmap/versions/${encodeId(versionId)}/objectives`,
    input
  );
  return response.data;
}

export async function reorderRoadmapObjectives(
  versionId: string,
  input: ReorderRoadmapObjectivesInput
): Promise<RoadmapObjective[]> {
  const response = await api.put<RoadmapObjective[]>(
    `/roadmap/versions/${encodeId(versionId)}/objectives/reorder`,
    input
  );
  return response.data;
}

export async function getRoadmapObjective(
  objectiveId: string,
  signal?: AbortSignal
): Promise<RoadmapObjective> {
  const response = await api.get<RoadmapObjective>(`/roadmap/objectives/${encodeId(objectiveId)}`, {
    signal,
  });
  return response.data;
}

export async function updateRoadmapObjective(
  objectiveId: string,
  input: UpdateRoadmapObjectiveInput
): Promise<RoadmapObjective> {
  const response = await api.patch<RoadmapObjective>(
    `/roadmap/objectives/${encodeId(objectiveId)}`,
    input
  );
  return response.data;
}

export async function deleteRoadmapObjective(objectiveId: string): Promise<void> {
  await api.delete(`/roadmap/objectives/${encodeId(objectiveId)}`);
}

export async function moveRoadmapObjective(
  objectiveId: string,
  input: MoveRoadmapObjectiveInput
): Promise<RoadmapObjective> {
  const response = await api.patch<RoadmapObjective>(
    `/roadmap/objectives/${encodeId(objectiveId)}/move`,
    input
  );
  return response.data;
}

export async function getRoadmapLabels(signal?: AbortSignal): Promise<RoadmapLabel[]> {
  const response = await api.get<RoadmapLabel[]>("/roadmap/labels", { signal });
  return response.data;
}

export async function createRoadmapLabel(input: CreateRoadmapLabelInput): Promise<RoadmapLabel> {
  const response = await api.post<RoadmapLabel>("/roadmap/labels", input);
  return response.data;
}

export async function getRoadmapLabel(
  labelId: string,
  signal?: AbortSignal
): Promise<RoadmapLabel> {
  const response = await api.get<RoadmapLabel>(`/roadmap/labels/${encodeId(labelId)}`, { signal });
  return response.data;
}

export async function updateRoadmapLabel(
  labelId: string,
  input: UpdateRoadmapLabelInput
): Promise<RoadmapLabel> {
  const response = await api.patch<RoadmapLabel>(`/roadmap/labels/${encodeId(labelId)}`, input);
  return response.data;
}

export async function deleteRoadmapLabel(labelId: string): Promise<void> {
  await api.delete(`/roadmap/labels/${encodeId(labelId)}`);
}
