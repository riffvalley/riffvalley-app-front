import api from "@services/api/api";
import type {
  AdministrativeTop,
  CreateTopInput,
  FindTopsParams,
  UpdateTopInput,
} from "../types/top";

export async function getAdministrativeTops(
  params: FindTopsParams,
  signal?: AbortSignal
): Promise<AdministrativeTop[]> {
  const response = await api.get<AdministrativeTop[]>("/tops", {
    params,
    signal,
  });
  return response.data;
}

export async function getAdministrativeTop(
  id: string,
  signal?: AbortSignal
): Promise<AdministrativeTop> {
  const response = await api.get<AdministrativeTop>(`/tops/${encodeURIComponent(id)}`, { signal });
  return response.data;
}

export async function createAdministrativeTop(input: CreateTopInput): Promise<AdministrativeTop> {
  const response = await api.post<AdministrativeTop>("/tops", input);
  return response.data;
}

export async function updateAdministrativeTop(
  id: string,
  input: UpdateTopInput
): Promise<AdministrativeTop> {
  const response = await api.patch<AdministrativeTop>(`/tops/${encodeURIComponent(id)}`, input);
  return response.data;
}

export async function deleteAdministrativeTop(id: string): Promise<void> {
  await api.delete(`/tops/${encodeURIComponent(id)}`);
}

export async function uploadTopReelCover(id: string, file: File): Promise<AdministrativeTop> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.put<AdministrativeTop>(
    `/tops/${encodeURIComponent(id)}/cover`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return response.data;
}

export async function deleteTopReelCover(id: string): Promise<AdministrativeTop> {
  const response = await api.delete<AdministrativeTop>(`/tops/${encodeURIComponent(id)}/cover`);
  return response.data;
}
