import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { Injectable } from '@nestjs/common';

import { Server, Socket } from 'socket.io';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface JoinAuctionPayload {
  auctionId: number;
}

@WebSocketGateway({
  namespace: '/auctions',
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    credentials: true,
  },
})
@Injectable()
export class RealtimeGateway {
  @WebSocketServer()
  server: Server;

  constructor(private readonly prisma: PrismaService) {}

  // keep each auction's viewers in a separate room
  private getAuctionRoom(auctionId: number) {
    return `auction:${auctionId}`;
  }

  // a client can subscribe to a public auction
  @SubscribeMessage('auction:join')
  async handleJoinAuction(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinAuctionPayload,
  ) {
    const auctionId = Number(payload?.auctionId);

    if (!Number.isInteger(auctionId) || auctionId < 1) {
      return {
        success: false,
        message: 'Invalid auction ID.',
      };
    }

    // do not let clients subscribe to nonexistent or unpublished auctions
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        artwork: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!auction || auction.artwork.status !== 'PUBLISHED') {
      return {
        success: false,
        message: 'Auction not found.',
      };
    }

    await client.join(this.getAuctionRoom(auctionId));

    return {
      success: true,
      auctionId,
      message: 'Joined auction room.',
    };
  }

  // leave auction room when the viewer leaves its page
  @SubscribeMessage('auction:leave')
  async handleLeaveAuction(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinAuctionPayload,
  ) {
    const auctionId = Number(payload?.auctionId);

    if (!Number.isInteger(auctionId) || auctionId < 1) {
      return {
        success: false,
        message: 'Invalid auction ID.',
      };
    }

    await client.leave(this.getAuctionRoom(auctionId));

    return {
      success: true,
      auctionId,
    };
  }

  // broadcast a successfully committed bid to everyone viewing the auction
  emitNewBid(
    auctionId: number,
    bid: {
      id: number;
      amount: Prisma.Decimal;
      createdAt: Date;
      bidder: {
        id: number;
        name: string;
      };
    },
    currentPrice: Prisma.Decimal,
  ) {
    this.server
      .to(this.getAuctionRoom(auctionId))
      .emit('bid:new', {
        auctionId,
        bid: {
          ...bid,
          amount: bid.amount.toString(),
        },
        currentPrice: currentPrice.toString(),
      });
  }

  // broadcast the final result when auction ends
  emitAuctionEnded(
    auctionId: number,
    winnerId: number | null,
  ) {
    this.server
      .to(this.getAuctionRoom(auctionId))
      .emit('auction:ended', {
        auctionId,
        winnerId,
        message: winnerId
          ? 'The auction has ended.'
          : 'The auction ended without any bids.',
      });
  }
}