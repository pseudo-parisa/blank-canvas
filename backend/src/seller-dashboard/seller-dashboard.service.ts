import { Injectable } from '@nestjs/common';

import {
  AuctionStatus,
  Prisma,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SellerDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  // summary statistics for the authenticated seller
  async getSummary(sellerId: number) {
    const auctions = await this.prisma.auction.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      include: {
        artwork: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
          },
        },
        _count: {
          select: {
            bids: true,
          },
        },
      },
    });

    const totalAuctions = auctions.length;

    const activeAuctions = auctions.filter(
      (auction) => auction.status === AuctionStatus.ACTIVE,
    ).length;

    const upcomingAuctions = auctions.filter(
      (auction) => auction.status === AuctionStatus.UPCOMING,
    ).length;

    const completedAuctions = auctions.filter(
      (auction) => auction.status === AuctionStatus.ENDED,
    ).length;

    const cancelledAuctions = auctions.filter(
      (auction) => auction.status === AuctionStatus.CANCELLED,
    ).length;

    const totalBids = auctions.reduce(
      (total, auction) => total + auction._count.bids,
      0,
    );

    const averageBidsPerAuction =
      totalAuctions > 0
        ? Number((totalBids / totalAuctions).toFixed(2))
        : 0;

    const topAuctions = [...auctions]
      .sort((a, b) => b._count.bids - a._count.bids)
      .slice(0, 5)
      .map((auction) => ({
        id: auction.id,
        artwork: auction.artwork,
        status: auction.status,
        currentPrice: auction.currentPrice,
        bidCount: auction._count.bids,
      }));

    return {
      statistics: {
        totalAuctions,
        activeAuctions,
        upcomingAuctions,
        completedAuctions,
        cancelledAuctions,
        totalBids,
        averageBidsPerAuction,
      },
      topAuctions,
    };
  }

  // recent bids received across all of this seller's auctions
  async getBidActivity(sellerId: number) {
    const bids = await this.prisma.bid.findMany({
      where: {
        auction: {
          sellerId,
        },
      },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      take: 50,
      select: {
        id: true,
        amount: true,
        createdAt: true,
        bidder: {
          select: {
            id: true,
            name: true,
          },
        },
        auction: {
          select: {
            id: true,
            status: true,
            currentPrice: true,
            artwork: {
              select: {
                id: true,
                title: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    });

    return bids;
  }
}