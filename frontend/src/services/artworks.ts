import api from './api';
import type { Artwork } from '@/types/artwork';

function extractList<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];

  if (response && typeof response === 'object') {
    const result = response as Record<string, unknown>;

    if (Array.isArray(result.data)) return result.data as T[];
    if (Array.isArray(result.items)) return result.items as T[];
  }

  return [];
}

export async function getArtworks(): Promise<Artwork[]> {
  const response = await api.get('/artworks');
  return extractList<Artwork>(response.data);
}

export async function getArtworkById(id: number): Promise<Artwork> {
  const response = await api.get(`/artworks/${id}`);
  return response.data;
}

export async function getMyArtworks(): Promise<Artwork[]> {
  const response = await api.get('/artworks/mine');
  return extractList<Artwork>(response.data);
}

export async function createArtwork(artwork: Partial<Artwork>): Promise<Artwork> {
  const response = await api.post('/artworks', artwork);
  return response.data;
}

export async function updateArtwork(id: number, artwork: Partial<Artwork>): Promise<Artwork> {
  const response = await api.patch(`/artworks/${id}`, artwork);
  return response.data;
}

export async function deleteArtwork(id: number): Promise<void> {
  await api.delete(`/artworks/${id}`);
}

export async function updateArtworkStatus(id: number, status: Artwork['status']): Promise<Artwork> {
  const response = await api.patch(`/artworks/${id}/status`, { status });
  return response.data;
}

export async function uploadArtworkImage(
  artworkId: number,
  file: File,
): Promise<Artwork> {
  const formData = new FormData();

  formData.append('file', file);

  const response = await api.post<Artwork>(
    `/artworks/${artworkId}/image`,
    formData,
  );

  return response.data;
}

export async function deleteArtworkImage(id: number): Promise<Artwork> {
  const response = await api.delete(`/artworks/${id}/images`);
  return response.data;
}

export async function getArtworkImage(id: number): Promise<Blob> {
  const response = await api.get(`/artworks/${id}/images`, { responseType: 'blob' });
  return response.data;
}

export async function getArtworkImageUrl(id: number): Promise<string> {
  const response = await api.get(`/artworks/${id}/images/url`);
  return response.data.url;
}

export async function getArtworkImagePublicId(id: number): Promise<string> {
  const response = await api.get(`/artworks/${id}/images/public-id`);
  return response.data.publicId;
}

export async function getArtworkImageMetadata(id: number): Promise<{ width: number; height: number }> {
  const response = await api.get(`/artworks/${id}/images/metadata`);
  return response.data;
}

export async function getArtworkImageDimensions(id: number): Promise<{ width: number; height: number }> {
  const response = await api.get(`/artworks/${id}/images/dimensions`);
  return response.data;
}

export async function getArtworkImageSize(id: number): Promise<number> {
  const response = await api.get(`/artworks/${id}/images/size`);
  return response.data.size;
}
