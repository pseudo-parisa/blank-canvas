import { useEffect, useState } from 'react';

import { io, Socket } from 'socket.io-client';

interface Bid {
  id: number;
  amount: string;
  createdAt: string;
  bidder: {
    id: number;
    name: string;
  };
}

interface NewBidEvent {
  auctionId: number;
  bid: Bid;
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
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export function useAuctionRealtime({
  auctionId,
  initialPrice,
}: UseAuctionRealtimeOptions) {
  const [currentPrice, setCurrentPrice] = useState(initialPrice);
  const [latestBid, setLatestBid] = useState<Bid | null>(null);
  const [recentBids, setRecentBids] = useState<Bid[]>([]);
  const [connected, setConnected] = useState(false);
  const [auctionEnded, setAuctionEnded] = useState(false);
  const [winnerId, setWinnerId] = useState<number | null>(null);

  useEffect(() => {
    // connect to auction-specific Socket.IO namespace
    const socket: Socket = io(`${SOCKET_URL}/auctions`, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setConnected(true);

      // join room for auction
      socket.emit(
        'auction:join',
        { auctionId },
        (response: { success: boolean }) => {
          if (!response?.success) {
            console.error('Could not join auction room.');
          }
        },
      );
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // receive new bid from backend
    socket.on('bid:new', (event: NewBidEvent) => {
      if (event.auctionId !== auctionId) return;

      setCurrentPrice(event.currentPrice);
      setLatestBid(event.bid);
      setRecentBids((prevBids) => [event.bid, ...prevBids]);
    });

    // receive final auction result
    socket.on('auction:ended', (event: AuctionEndedEvent) => {
      if (event.auctionId !== auctionId) return;

      setAuctionEnded(true);
      setWinnerId(event.winnerId);
    });

    return () => {
      // leave room and disconnect when page is unmounted
      socket.emit('auction:leave', { auctionId });
      socket.disconnect();
    };
  }, [auctionId]);

  // keep displayed price in sync with initial API response
  useEffect(() => {
    setCurrentPrice(initialPrice);
  }, [initialPrice]);

  return {
    currentPrice,
    latestBid,
    connected,
    auctionEnded,
    winnerId,
    recentBids,
  };
}