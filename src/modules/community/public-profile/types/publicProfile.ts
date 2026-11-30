/** Consolidated public response contract documented by riffvalley-app-back PERF-02a. */
export interface PublicProfileArtist {
  id: string;
  name: string;
}

export interface PublicProfileAlbum {
  discId: string;
  title: string;
  coverUrl: string | null;
  artist: PublicProfileArtist | null;
  rating: number;
}

export interface PublicProfileGenre {
  id: string;
  name: string;
  ratedDiscCount: number;
}

export type PublicProfilePeriod = number | "all";

export interface PublicProfileUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  joinedAt: string;
}

export interface PublicProfileResponse {
  user: PublicProfileUser;
  period: PublicProfilePeriod;
  summary: {
    ratedDiscCount: number;
    averageRating: number | null;
    distinctArtistCount: number;
    distinctGenreCount: number;
  };
  communityRanking: {
    position: number | null;
    eligibleUsers: number;
  };
  favoriteAlbums: PublicProfileAlbum[];
  favoriteGenres: PublicProfileGenre[];
  recentRatings: Array<PublicProfileAlbum & { lastActivityAt: string }>;
}
