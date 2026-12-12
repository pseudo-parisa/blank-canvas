import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { CreateBidDto } from './dto/create-bid.dto.js';

import { RealtimeGateway } from '../realtime/realtime.gateway.js';

@Injectable()
export class BidsService {
  constructor(
    private prisma: PrismaService, 
    private readonly realtimeGateway: RealtimeGateway
  ) {}

  // place a bid
  async create(
    auctionId: number,
    bidderId: number,
    dto: CreateBidDto,
  ) {
    // retry a small number of times if concurrent transactions conflict
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await this.prisma.$transaction(
          async (tx) => {
            const now = new Date();

            // find auction inside the transaction
            const auction = await tx.auction.findUnique({
              where: { id: auctionId },
              include: {
                artwork: true,
              },
            });

            if (!auction) {
              throw new NotFoundException('Auction not found.');
            }

            // only published artworks can accept bids
            if (auction.artwork.status !== 'PUBLISHED') {
              throw new BadRequestException(
                'This artwork is not available.',
              );
            }

            // seller cannot bid on their own auction
            if (auction.sellerId === bidderId) {
              throw new ForbiddenException(
                'You cannot bid on your own auction.',
              );
            }

            // check auction's time window
            if (
              (auction.status !== 'ACTIVE' &&
                auction.status !== 'UPCOMING') ||
              auction.startAt > now ||
              auction.endAt <= now
            ) {
              throw new BadRequestException(
                'This auction is not currently accepting bids.',
              );
            }

            // activate upcoming auction immediately when its start time arrives
            if (auction.status === 'UPCOMING') {
              await tx.auction.update({
                where: { id: auctionId },
                data: { status: 'ACTIVE' },
              });
            }

            // calculate minimum acceptable bid
            const minimumBid = new Prisma.Decimal(
              auction.currentPrice,
            ).add(new Prisma.Decimal(auction.minBidIncrement));

            const submittedBid = new Prisma.Decimal(dto.amount);

            if (submittedBid.lessThan(minimumBid)) {
              throw new BadRequestException(
                `Your bid must be at least ${minimumBid.toString()}.`,
              );
            }

            // save bid
            const bid = await tx.bid.create({
              data: {
                auctionId,
                bidderId,
                amount: submittedBid,
              },
              include: {
                bidder: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            });

            // update auction's current price
            await tx.auction.update({
              where: { id: auctionId },
              data: {
                currentPrice: submittedBid,
              },
            });

            return {
              message: 'Bid placed successfully.',
              bid,
              currentPrice: submittedBid,
            };
          },
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel.Serializable,
          },
        );
        
        // broadcast only after transaction has successfully committed
        this.realtimeGateway.emitNewBid(
          auctionId,
          result.bid,
          result.currentPrice,
        );

        return result;

      } catch (error) {
        // retry concurrent transactions that were rejected
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034' &&
          attempt < maxAttempts
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new BadRequestException(
      'Unable to place your bid. Please try again.',
    );
  }

  // retrieve public bid history for one auction
  async findByAuction(auctionId: number) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
      include: {
        artwork: true,
      },
    });

    if (!auction || auction.artwork.status !== 'PUBLISHED') {
      throw new NotFoundException('Auction not found.');
    }

    return this.prisma.bid.findMany({
      where: { auctionId },
      orderBy: [
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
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
      },
    });
  }

  // retrieve authenticated user's bidding history
  async findMine(bidderId: number) {
    return this.prisma.bid.findMany({
      where: { bidderId },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        auction: {
          include: {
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
  }
}