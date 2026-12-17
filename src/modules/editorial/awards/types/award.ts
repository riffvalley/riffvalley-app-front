export interface AwardEditionSummary {
  id: string;
  year: number;
  isPublished: boolean;
  discCount: number;
}

export interface AwardGenre {
  id: string;
  title: string;
  description: string;
  editions: AwardEditionSummary[];
}

export interface AwardEditionDisc {
  id: string;
  name: string;
  image: string | null;
  link: string | null;
  position: number;
  artist: {
    id: string;
    name: string;
    country: { id: string; name: string; isoCode: string | null } | null;
  } | null;
}

export interface AwardEdition {
  id: string;
  awardGenreId: string;
  year: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  discs: AwardEditionDisc[];
}

export interface AwardGenreInput {
  title: string;
  description: string;
}

export interface AwardEditionInput {
  year: number;
}

export interface AwardEditionUpdateInput {
  year?: number;
  isPublished?: boolean;
}
