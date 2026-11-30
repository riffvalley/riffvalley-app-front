import type {
  PublicProfileAlbumRankingResponse,
  PublicProfileResponse,
} from "../../types/publicProfile";
import mareaBajaCover from "./fixtures/marea-baja.svg";
import satelitesCover from "./fixtures/satelites.svg";
import ruidoBlancoCover from "./fixtures/ruido-blanco.svg";
import casaInviernoCover from "./fixtures/casa-invierno.svg";
import nocheSigueCover from "./fixtures/noche-sigue.svg";

const artist = (id: string, name: string) => ({ id, name });

export const publicProfilePreview: PublicProfileResponse = {
  user: {
    id: "preview-listener",
    displayName: "nocturna_del_norte",
    avatarUrl: null,
    joinedAt: "2021-06-18T00:00:00.000Z",
  },
  summary: {
    ratedDiscCount: 184,
    averageRating: 7.82,
    distinctArtistCount: 137,
    distinctGenreCount: 24,
  },
  allTimeFavoriteAlbums: [
    {
      discId: "all-1",
      title: "Marea baja",
      coverUrl: mareaBajaCover,
      artist: artist("artist-1", "Línea de costa"),
      rating: 10,
    },
    {
      discId: "all-2",
      title: "Los satélites",
      coverUrl: satelitesCover,
      artist: artist("artist-2", "Casa orbital"),
      rating: 9.5,
    },
    {
      discId: "all-3",
      title: "Ruido blanco",
      coverUrl: ruidoBlancoCover,
      artist: artist("artist-3", "Aguja roja"),
      rating: 9.5,
    },
    {
      discId: "all-4",
      title: "Casa de invierno",
      coverUrl: casaInviernoCover,
      artist: artist("artist-4", "Luz del norte"),
      rating: 9,
    },
    {
      discId: "all-5",
      title: "La noche que sigue",
      coverUrl: nocheSigueCover,
      artist: artist("artist-5", "El último tren"),
      rating: 9,
    },
  ],
  favoriteGenres: [
    { id: "genre-1", name: "Rock alternativo", ratedDiscCount: 36 },
    { id: "genre-2", name: "Indie rock", ratedDiscCount: 29 },
    { id: "genre-3", name: "Post-punk", ratedDiscCount: 21 },
    { id: "genre-4", name: "Trip hop", ratedDiscCount: 17 },
    { id: "genre-5", name: "Pop electrónico", ratedDiscCount: 13 },
    { id: "genre-6", name: "Shoegaze", ratedDiscCount: 10 },
    { id: "genre-7", name: "Jazz", ratedDiscCount: 4 },
  ],
  recentRatings: [
    {
      discId: "recent-1",
      title: "La noche que sigue",
      coverUrl: nocheSigueCover,
      artist: artist("recent-artist-1", "El último tren"),
      rating: 8.5,
      lastActivityAt: "2026-11-23T18:42:10.000Z",
    },
    {
      discId: "recent-2",
      title: "Relojes de sal",
      coverUrl: satelitesCover,
      artist: artist("recent-artist-2", "Casa orbital"),
      rating: 8,
      lastActivityAt: "2026-11-20T10:15:00.000Z",
    },
    {
      discId: "recent-3",
      title: "Aguas quietas",
      coverUrl: mareaBajaCover,
      artist: artist("recent-artist-3", "Línea de costa"),
      rating: 9,
      lastActivityAt: "2026-11-18T08:00:00.000Z",
    },
    {
      discId: "recent-4",
      title:
        "Un disco con un título extraordinariamente largo para comprobar la lectura en pantallas pequeñas",
      coverUrl: null,
      artist: null,
      rating: 0,
      lastActivityAt: "2026-11-12T09:30:00.000Z",
    },
    {
      discId: "recent-5",
      title: "Ruido blanco",
      coverUrl: ruidoBlancoCover,
      artist: artist("recent-artist-5", "Aguja roja"),
      rating: 7.5,
      lastActivityAt: "2026-11-01T12:00:00.000Z",
    },
  ],
};

const annualAlbums: PublicProfileAlbumRankingResponse["items"] = [
  {
    discId: "annual-1",
    title: "Marea baja",
    coverUrl: mareaBajaCover,
    artist: artist("annual-artist-1", "Línea de costa"),
    rating: 9.5,
  },
  {
    discId: "annual-2",
    title: "Relojes de sal",
    coverUrl: satelitesCover,
    artist: artist("annual-artist-2", "Casa orbital"),
    rating: 9,
  },
  {
    discId: "annual-3",
    title: "Aguas quietas",
    coverUrl: mareaBajaCover,
    artist: artist("annual-artist-3", "Línea de costa"),
    rating: 8.5,
  },
  {
    discId: "annual-4",
    title: "Luz de febrero",
    coverUrl: casaInviernoCover,
    artist: artist("annual-artist-4", "Luz del norte"),
    rating: 8,
  },
  {
    discId: "annual-5",
    title: "La noche que sigue",
    coverUrl: nocheSigueCover,
    artist: artist("annual-artist-5", "El último tren"),
    rating: 7.5,
  },
];

export const publicProfileAnnualPreview: PublicProfileAlbumRankingResponse = {
  year: new Date().getUTCFullYear(),
  items: annualAlbums,
};

export const publicProfileEmptyPreview: PublicProfileResponse = {
  user: {
    id: "preview-new-listener",
    displayName: "escucha_nueva",
    avatarUrl: null,
    joinedAt: "2026-11-01T00:00:00.000Z",
  },
  summary: {
    ratedDiscCount: 0,
    averageRating: null,
    distinctArtistCount: 0,
    distinctGenreCount: 0,
  },
  allTimeFavoriteAlbums: [],
  favoriteGenres: [],
  recentRatings: [],
};
