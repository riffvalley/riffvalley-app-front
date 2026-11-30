import type { PublicProfileResponse } from "../../types/publicProfile";

const currentYear = new Date().getUTCFullYear();

export const publicProfileFixture: PublicProfileResponse = {
  user: {
    id: "profile-a",
    displayName: "listener_a",
    avatarUrl: null,
    joinedAt: "2021-06-18T00:00:00.000Z",
  },
  period: currentYear,
  summary: {
    ratedDiscCount: 42,
    averageRating: 7.25,
    distinctArtistCount: 31,
    distinctGenreCount: 9,
  },
  communityRanking: { position: 15, eligibleUsers: 128 },
  favoriteAlbums: [
    {
      discId: "album-a",
      title: "The Great Record",
      coverUrl: "/fixture-cover.svg",
      artist: { id: "artist-a", name: "Example Artist" },
      rating: 10,
    },
    {
      discId: "album-b",
      title: "Another Record",
      coverUrl: null,
      artist: null,
      rating: 0,
    },
  ],
  favoriteGenres: [{ id: "genre-a", name: "Rock", ratedDiscCount: 14 }],
  recentRatings: [
    {
      discId: "album-b",
      title: "Another Record",
      coverUrl: null,
      artist: null,
      rating: 0,
      lastActivityAt: "2026-11-20T18:42:10.000Z",
    },
  ],
};

export const publicProfileEmptyFixture: PublicProfileResponse = {
  user: {
    id: "profile-empty",
    displayName: "listener_empty",
    avatarUrl: null,
    joinedAt: "2026-11-01T00:00:00.000Z",
  },
  period: currentYear,
  summary: {
    ratedDiscCount: 0,
    averageRating: null,
    distinctArtistCount: 0,
    distinctGenreCount: 0,
  },
  communityRanking: { position: null, eligibleUsers: 128 },
  favoriteAlbums: [],
  favoriteGenres: [],
  recentRatings: [],
};
