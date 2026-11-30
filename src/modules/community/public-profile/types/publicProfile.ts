/** Public response contracts documented by riffvalley-app-back PERF-02a/02b. */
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

export interface PublicProfileResponse {
  user: {
    id: string;
    displayName: string;
    avatarUrl: string | null;
    joinedAt: string;
  };
  summary: {
    ratedDiscCount: number;
    averageRating: number | null;
    distinctArtistCount: number;
    distinctGenreCount: number;
  };
  allTimeFavoriteAlbums: PublicProfileAlbum[];
  favoriteGenres: PublicProfileGenre[];
  recentRatings: Array<PublicProfileAlbum & { lastActivityAt: string }>;
}

export interface PublicProfileAlbumRankingResponse {
  year: number;
  items: PublicProfileAlbum[];
}
