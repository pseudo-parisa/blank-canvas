export type ArtworkStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface Artwork {
  id: number;
  title: string;
  description: string;
  medium?: string | null;
  width?: number | null;
  height?: number | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  status: ArtworkStatus;
  sellerId: number;
  seller?: {
    id: number;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

// basic input for creating artwork
export interface ArtworkInput {
  title: string;
  description: string;
  medium?: string;
  width?: number;
  height?: number;
}