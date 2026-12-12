import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Bid } from '@/types/auction';

interface RealtimeBid extends Bid {
  bidder: {
    id: number;
    name: string;
  };
}

interface NewBidEvent {
  auctionId: number;
  bid: RealtimeBid;
  currentPrice: string;
}

interface AuctionEndedEvent {
  auctionId: number;
  winnerId: number | null;
  message: string;
}

interface UseAuctionRealtimeOptions {
  auctionId: number;
  initialPrice: string;
}

const SOCKET_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function useAuctionRealtime({
  auctionId,
  initialPrice,
}: UseAuctionRealtimeOptions) {
  const [currentPrice, setCurrentPrice] = useState(initialPrice);
  const [latestBid, setLatestBid] = useState<RealtimeBid | null>(null);
  const [recentBids, setRecentBids] = useState<RealtimeBid[]>([]);
  const [connected, setConnected] = useState(false);
  const [auctionEnded, setAuctionEnded] = useState(false);
  const [winnerId, setWinnerId] = useState<number | null>(null);

  useEffect(() => {
    if (!auctionId) return;

    const socket: Socket = io(`${SOCKET_URL}/auctions`, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      setConnected(true);

      // join auction room to receive updates for this specific auction
      socket.emit(
        'auction:join',
        { auctionId },
        (response: { success: boolean; message?: string }) => {
          if (!response?.success) {
            console.error(
              'Failed to join auction room:',
              response?.message,
            );
          }
        },
      );
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Auction socket connection failed:', error.message);
      setConnected(false);
    });

    // receive bids placed by anyone viewing this auction
    socket.on('bid:new', (event: NewBidEvent) => {
      if (event.auctionId !== auctionId) return;

      setCurrentPrice(event.currentPrice);
      setLatestBid(event.bid);

      // avoid showing the same bid twice
      setRecentBids((previousBids) => {
        const alreadyExists = previousBids.some(
          (bid) => bid.id === event.bid.id,
        );

        if (alreadyExists) return previousBids;

        return [event.bid, ...previousBids];
      });
    });

    socket.on('auction:ended', (event: AuctionEndedEvent) => {
      if (event.auctionId !== auctionId) return;

      setAuctionEnded(true);
      setWinnerId(event.winnerId);
    });

    return () => {
      socket.emit('auction:leave', { auctionId });
      socket.disconnect();
    };
  }, [auctionId]);

  // synchronise displayed price with latest API data
  useEffect(() => {
    setCurrentPrice(initialPrice);
  }, [initialPrice]);

  return {
    currentPrice,
    latestBid,
    recentBids,
    connected,
    auctionEnded,
    winnerId,
  };
}
