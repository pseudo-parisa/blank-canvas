export interface Auction {
  id: number;
  artworkId: number;
  sellerId: number;
  startingPrice: string | number;
  currentPrice: string | number;
  minBidIncrement: string | number;
  startAt: string;
  endAt: string;
  status: 'UPCOMING' | 'ACTIVE' | 'ENDED' | 'CANCELLED';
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

export interface Bid {
  id: number;
  auctionId: number;
  bidderId: number;
  amount: string | number;
  createdAt: string;
  bidder?: {
    id: number;
    name: string;
  };
}