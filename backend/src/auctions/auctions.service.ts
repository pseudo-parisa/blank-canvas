import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Cron, CronExpression } from '@nestjs/schedule';

import {
  AuctionStatus,
  ArtworkStatus,
  Prisma,
  Role,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';

import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { UpdateAuctionDto } from './dto/update-auction.dto.js';

import { RealtimeGateway } from '../realtime/realtime.gateway.js';

@Injectable()
export class AuctionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeGateway: RealtimeGateway
  ) {}

  // CREATE AUCTION
  async create(
    sellerId: number,
    sellerRole: Role,
    dto: CreateAuctionDto,
  ) {
    // restrict to sellers and admins only
    if (
      sellerRole !== Role.SELLER &&
      sellerRole !== Role.ADMIN
    ) {
      throw new ForbiddenException(
        'Only sellers can create auctions',
      );
    }

    // convert dates into JavaScript Date objects
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    const now = new Date();

    // validate auction schedule
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      throw new BadRequestException('Invalid auction dates');
    }

    if (startAt <= now) {
      throw new BadRequestException(
        'Auction start time must be in the future',
      );
    }

    if (endAt <= startAt) {
      throw new BadRequestException(
        'Auction end time must be after its start time',
      );
    }

    // ensure seller owns the artwork and it is published
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: dto.artworkId },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found');
    }

    if (
      sellerRole !== Role.ADMIN &&
      artwork.sellerId !== sellerId
    ) {
      throw new ForbiddenException(
        'You cannot auction artwork belonging to another seller',
      );
    }

    if (artwork.status !== ArtworkStatus.PUBLISHED) {
      throw new BadRequestException(
        'Only published artwork can be auctioned',
      );
    }

    // prevent multiple overlapping auctions for same artwork
    const overlappingAuction =
      await this.prisma.auction.findFirst({
        where: {
          artworkId: dto.artworkId,
          status: {
            in: [
              AuctionStatus.UPCOMING,
              AuctionStatus.ACTIVE,
            ],
          },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });

    if (overlappingAuction) {
      throw new BadRequestException(
        'This artwork already has an overlapping auction',
      );
    }

    const startingPrice = new Prisma.Decimal(
      dto.startingPrice.toFixed(2),
    );

    const minBidIncrement = new Prisma.Decimal(
      dto.minBidIncrement.toFixed(2),
    );

    // create auction with initial price
    return this.prisma.auction.create({
      data: {
        artworkId: dto.artworkId,
        sellerId: artwork.sellerId,
        startingPrice,
        currentPrice: startingPrice,
        minBidIncrement,
        startAt,
        endAt,
        status: AuctionStatus.UPCOMING,
      },
      include: {
        artwork: true,
        seller: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // FIND PUBLIC AUCTIONS
  async findAllPublic() {
    // synchronize statuses before returning public results
    await this.updateAuctionStatuses();

    return this.prisma.auction.findMany({
      where: {
        status: {
          in: [
            AuctionStatus.UPCOMING,
            AuctionStatus.ACTIVE,
          ],
        },
        artwork: {
          status: ArtworkStatus.PUBLISHED,
        },
      },
      orderBy: {
        startAt: 'asc',
      },
      include: {
        artwork: true,
        seller: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // FIND ONE AUCTION
  async findOne(id: number) {
    await this.updateAuctionStatuses();

    const auction = await this.prisma.auction.findUnique({
      where: { id },
      include: {
        artwork: true,
        seller: {
          select: {
            id: true,
            name: true,
          },
        },
        winner: {
          select: {
            id: true,
            name: true,
          },
        },
        bids: {
            orderBy: {
                createdAt: 'desc',
            },
            take: 5,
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
        },
        _count: {
            select: {
                bids: true,
            },
        },
      },
    });

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    if (auction.artwork.status !== ArtworkStatus.PUBLISHED) {
      throw new NotFoundException('Auction not found');
    }

    // frontend can calculate countdown from this timestamp
    return {
      ...auction,
      remainingMilliseconds: Math.max(
        0,
        auction.endAt.getTime() - Date.now(),
      ),
    };
  }

  // FIND SELLER'S AUCTIONS
  async findMine(sellerId: number) {
    await this.updateAuctionStatuses();

    return this.prisma.auction.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      include: {
        artwork: true,
      },
    });
  }

  // UPDATE AUCTION
  async update(
    id: number,
    requesterId: number,
    requesterRole: Role,
    dto: UpdateAuctionDto,
  ) {
    const auction = await this.prisma.auction.findUnique({
      where: { id },
    });

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    // restrict to admins and seller only
    if (
      requesterRole !== Role.ADMIN &&
      auction.sellerId !== requesterId
    ) {
      throw new ForbiddenException(
        'You cannot edit another seller’s auction',
      );
    }

    // once an auction has started, its core terms are locked
    if (
      auction.status !== AuctionStatus.UPCOMING ||
      auction.startAt <= new Date()
    ) {
      throw new BadRequestException(
        'Only upcoming auctions can be edited',
      );
    }

    const startAt = dto.startAt
      ? new Date(dto.startAt)
      : auction.startAt;

    const endAt = dto.endAt
      ? new Date(dto.endAt)
      : auction.endAt;

    if (startAt <= new Date()) {
      throw new BadRequestException(
        'Auction start time must be in the future',
      );
    }

    if (endAt <= startAt) {
      throw new BadRequestException(
        'Auction end time must be after its start time',
      );
    }

    // price increase or decrease not allowed after bids exist
    const updatedStartingPrice = dto.startingPrice !== undefined
      ? new Prisma.Decimal(dto.startingPrice.toFixed(2))
      : auction.startingPrice;

    const updatedIncrement = dto.minBidIncrement !== undefined
      ? new Prisma.Decimal(dto.minBidIncrement.toFixed(2))
      : auction.minBidIncrement;

    // before bidding exists, currentPrice = startingPrice
    return this.prisma.auction.update({
      where: { id },
      data: {
        startingPrice: updatedStartingPrice,
        currentPrice: updatedStartingPrice,
        minBidIncrement: updatedIncrement,
        startAt,
        endAt,
      },
      include: {
        artwork: true,
      },
    });
  }

  // CANCEL AUCTION
  async cancel(
    id: number,
    requesterId: number,
    requesterRole: Role,
  ) {
    const auction = await this.prisma.auction.findUnique({
      where: { id },
    });

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    if (
      requesterRole !== Role.ADMIN &&
      auction.sellerId !== requesterId
    ) {
      throw new ForbiddenException(
        'You cannot cancel another seller’s auction',
      );
    }

    // do not allow cancellation after an auction has begun
    if (auction.status !== AuctionStatus.UPCOMING) {
      throw new BadRequestException(
        'Only upcoming auctions can be cancelled',
      );
    }

    return this.prisma.auction.update({
      where: { id },
      data: {
        status: AuctionStatus.CANCELLED,
      },
    });
  }

  // AUTOMATIC AUCTION STATUS UPDATES
  async updateAuctionStatuses() {
    const now = new Date();

    // auctions that have reached their start time become active
    await this.prisma.auction.updateMany({
        where: {
        status: AuctionStatus.UPCOMING,
        startAt: {
            lte: now,
        },
        endAt: {
            gt: now,
        },
        },
        data: {
        status: AuctionStatus.ACTIVE,
        },
    });

    // find auctions that have reached their end time
    const expiredAuctions = await this.prisma.auction.findMany({
        where: {
        status: {
            in: [AuctionStatus.UPCOMING, AuctionStatus.ACTIVE],
        },
        endAt: {
            lte: now,
        },
        },
        select: {
        id: true,
        },
    });

    // finalize each expired auction separately inside a transaction
    for (const auction of expiredAuctions) {
      const finalized = await this.prisma.$transaction(async (tx) => {
        // recheck auction inside transaction to prevent race conditions
        const currentAuction = await tx.auction.findUnique({
          where: {
            id: auction.id,
          },
        });

        if (
            !currentAuction ||
            currentAuction.status === 'ENDED' ||
            currentAuction.status === 'CANCELLED' ||
            currentAuction.endAt > new Date()
        ) {
            return null;
        }

        // find the highest bid
        // earlier bid wins ties
        const highestBid = await tx.bid.findFirst({
          where: {
            auctionId: auction.id,
          },
            orderBy: [
            {
                amount: 'desc',
            },
            {
                createdAt: 'asc',
            },
            {
                id: 'asc',
            },
            ],
            select: {
              bidderId: true,
            },
        });

        // mark auction as ended and record winner
        await tx.auction.update({
          where: {
            id: auction.id,
          },
          data: {
            status: 'ENDED',
            winnerId: highestBid?.bidderId ?? null,
          },
        });

        return {
          winnerId: highestBid?.bidderId ?? null,
        }; 

      });

      // broadcast the final result to everyone viewing the auction
      if (finalized) {
        this.realtimeGateway.emitAuctionEnded(
          auction.id,
          finalized.winnerId,
        );
      }
    }
  }

    // run lifecycle check automatically every minute
    @Cron(CronExpression.EVERY_MINUTE)
    async handleAuctionLifecycle() {
      await this.updateAuctionStatuses();
    }
}