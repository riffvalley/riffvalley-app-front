import api from "@services/api/api";
import type { PublicProfilePeriod, PublicProfileResponse } from "../types/publicProfile";

export const PUBLIC_PROFILE_ALBUM_LIMIT = 5;
export const PUBLIC_PROFILE_GENRE_LIMIT = 6;
export const PUBLIC_PROFILE_FIRST_PERIOD = 2025;

export function isPublicProfilePeriod(value: unknown): value is PublicProfilePeriod {
  if (value === "all") return true;
  const currentYear = new Date().getUTCFullYear();
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= PUBLIC_PROFILE_FIRST_PERIOD &&
    value <= currentYear
  );
}

export async function getPublicProfile(
  userId: string,
  period: PublicProfilePeriod,
  signal?: AbortSignal
): Promise<PublicProfileResponse> {
  if (!isPublicProfilePeriod(period)) {
    throw new RangeError(
      `El periodo debe ser «all» o un año entre 2025 y ${new Date().getUTCFullYear()}.`
    );
  }

  const { data } = await api.get<PublicProfileResponse>(
    `/users/${encodeURIComponent(userId)}/public-profile`,
    {
      params: {
        period,
        albumLimit: PUBLIC_PROFILE_ALBUM_LIMIT,
        genreLimit: PUBLIC_PROFILE_GENRE_LIMIT,
      },
      signal,
    }
  );
  return data;
}
