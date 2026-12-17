import api from "@services/api/api";
import type {
  AwardEdition,
  AwardEditionInput,
  AwardEditionUpdateInput,
  AwardGenre,
  AwardGenreInput,
} from "../types/award";

export async function getAwardGenres(signal?: AbortSignal): Promise<AwardGenre[]> {
  const response = await api.get<AwardGenre[]>("/award-genres", { signal });
  return response.data;
}

export async function getAwardGenre(id: string, signal?: AbortSignal): Promise<AwardGenre> {
  const response = await api.get<AwardGenre>(`/award-genres/${encodeURIComponent(id)}`, { signal });
  return response.data;
}

export async function getAwardEditions(id: string, signal?: AbortSignal) {
  const response = await api.get<AwardGenre["editions"]>(
    `/award-genres/${encodeURIComponent(id)}/editions`,
    { signal }
  );
  return response.data;
}

export async function getAwardEdition(genreId: string, editionId: string, signal?: AbortSignal) {
  const response = await api.get<AwardEdition>(
    `/award-genres/${encodeURIComponent(genreId)}/editions/${encodeURIComponent(editionId)}`,
    { signal }
  );
  return response.data;
}

export async function createAwardGenre(input: AwardGenreInput): Promise<AwardGenre> {
  const response = await api.post<AwardGenre>("/award-genres", input);
  return response.data;
}

export async function updateAwardGenre(id: string, input: AwardGenreInput): Promise<AwardGenre> {
  const response = await api.patch<AwardGenre>(`/award-genres/${encodeURIComponent(id)}`, input);
  return response.data;
}

export async function deleteAwardGenre(id: string): Promise<void> {
  await api.delete(`/award-genres/${encodeURIComponent(id)}`);
}

export async function createAwardEdition(genreId: string, input: AwardEditionInput) {
  const response = await api.post<AwardEdition>(
    `/award-genres/${encodeURIComponent(genreId)}/editions`,
    input
  );
  return response.data;
}

export async function updateAwardEdition(
  genreId: string,
  editionId: string,
  input: AwardEditionUpdateInput
) {
  const response = await api.patch<AwardEdition>(
    `/award-genres/${encodeURIComponent(genreId)}/editions/${encodeURIComponent(editionId)}`,
    input
  );
  return response.data;
}

export async function replaceAwardEditionDiscs(
  genreId: string,
  editionId: string,
  discIds: string[]
): Promise<AwardEdition> {
  const response = await api.put<AwardEdition>(
    `/award-genres/${encodeURIComponent(genreId)}/editions/${encodeURIComponent(editionId)}/discs`,
    { discIds }
  );
  return response.data;
}

export async function deleteAwardEdition(genreId: string, editionId: string): Promise<void> {
  await api.delete(
    `/award-genres/${encodeURIComponent(genreId)}/editions/${encodeURIComponent(editionId)}`
  );
}
