export type TopStatus = "scheduled" | "published";

export interface TopDiscProjection {
  id: string;
  name: string;
  artistName: string | null;
  image: string | null;
}

export interface AdministrativeTop {
  id: string;
  title: string;
  date: string;
  editionYear: number;
  status: TopStatus;
  discId: string;
  disc: TopDiscProjection;
  articleUrl: string | null;
  instagramUrl: string | null;
  reelCoverUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TopWriteInput {
  title: string;
  discId: string;
  editionYear: number;
  date: string;
  articleUrl?: string | null;
  instagramUrl?: string | null;
  isPublished?: boolean;
}

export type CreateTopInput = Pick<TopWriteInput, "title" | "discId" | "editionYear" | "date"> &
  Partial<Pick<TopWriteInput, "articleUrl" | "instagramUrl">>;

export type UpdateTopInput = Partial<TopWriteInput>;

export interface TopListFilters {
  year: number;
}

export interface FindTopsParams {
  year: number;
}
