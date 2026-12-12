export type AuctionStatus =
  | 'UPCOMING'
  | 'ACTIVE'
  | 'ENDED'
  | 'CANCELLED';

export interface Bid {
  id: number;
  // These are not included in every backend bid response.
  auctionId?: number;
  bidderId?: number;
  amount: string | number;
  createdAt: string;
  bidder?: {
    id: number;
    name: string;
  };
}

export interface Auction {
  id: number;
  artworkId: number;
  sellerId: number;
  startingPrice: string | number;
  currentPrice: string | number;
  minBidIncrement: string | number;
  startAt: string;
  endAt: string;
  status: AuctionStatus;
  winnerId?: number | null;
  artwork?: {
    id: number;
    title: string;
    description: string;
    imageUrl?: string | null;
    medium?: string | null;
  };
  seller?: {
    id: number;
    name: string;
  };
  winner?: {
    id: number;
    name: string;
  } | null;
  remainingMilliseconds?: number;
  bids?: Bid[];
  _count?: {
    bids: number;
  };
  createdAt: string;
  updatedAt: string;
}