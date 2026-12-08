import { useQuery } from '@tanstack/react-query';
import {
  getAuctions,
  getAuctionById,
  getAuctionBids,
  getMyAuctions,
  getMyBids,
} from '../services/auctions';

export function useAuctions() {
  return useQuery({
    queryKey: ['auctions'],
    queryFn: getAuctions,
  });
}

export function useAuction(id: number) {
  return useQuery({
    queryKey: ['auctions', id],
    queryFn: () => getAuctionById(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useAuctionBids(id: number) {
  return useQuery({
    queryKey: ['auctions', id, 'bids'],
    queryFn: () => getAuctionBids(id),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useMyAuctions() {
  return useQuery({
    queryKey: ['my-auctions'],
    queryFn: getMyAuctions,
  });
}

export function useMyBids() {
  return useQuery({
    queryKey: ['my-bids'],
    queryFn: getMyBids,
  });
}
