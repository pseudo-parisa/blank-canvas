import { useQuery } from '@tanstack/react-query';
import {
  getArtworks,
  getArtworkById,
  getMyArtworks,
} from '../services/artworks';

export function useArtworks() {
  return useQuery({
    queryKey: ['artworks'],
    queryFn: getArtworks,
  });
}

export function useArtwork(id: number) {
  return useQuery({
    queryKey: ['artworks', id],
    queryFn: () => getArtworkById(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useMyArtworks() {
  return useQuery({
    queryKey: ['my-artworks'],
    queryFn: getMyArtworks,
  });
}
