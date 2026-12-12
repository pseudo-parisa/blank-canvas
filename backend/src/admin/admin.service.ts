import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  ArtworkStatus,
  AuctionStatus,
  Role,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // Admin Dashboard
  async getDashboardSummary() {
    const [
      totalUsers,
      totalBuyers,
      totalSellers,
      totalAdmins,
      totalArtworks,
      publishedArtworks,
      draftArtworks,
      archivedArtworks,
      totalAuctions,
      activeAuctions,
      upcomingAuctions,
      completedAuctions,
      cancelledAuctions,
      totalBids,
    ] = await Promise.all([
      this.prisma.user.count(),

      this.prisma.user.count({
        where: { role: Role.BUYER },
      }),

      this.prisma.user.count({
        where: { role: Role.SELLER },
      }),

      this.prisma.user.count({
        where: { role: Role.ADMIN },
      }),

      this.prisma.artwork.count(),

      this.prisma.artwork.count({
        where: { status: ArtworkStatus.PUBLISHED },
      }),

      this.prisma.artwork.count({
        where: { status: ArtworkStatus.DRAFT },
      }),

      this.prisma.artwork.count({
        where: { status: ArtworkStatus.ARCHIVED },
      }),

      this.prisma.auction.count(),

      this.prisma.auction.count({
        where: { status: AuctionStatus.ACTIVE },
      }),

      this.prisma.auction.count({
        where: { status: AuctionStatus.UPCOMING },
      }),

      this.prisma.auction.count({
        where: { status: AuctionStatus.ENDED },
      }),

      this.prisma.auction.count({
        where: { status: AuctionStatus.CANCELLED },
      }),

      this.prisma.bid.count(),
    ]);

    return {
      users: {
        total: totalUsers,
        buyers: totalBuyers,
        sellers: totalSellers,
        admins: totalAdmins,
      },
      artworks: {
        total: totalArtworks,
        published: publishedArtworks,
        drafts: draftArtworks,
        archived: archivedArtworks,
      },
      auctions: {
        total: totalAuctions,
        active: activeAuctions,
        upcoming: upcomingAuctions,
        completed: completedAuctions,
        cancelled: cancelledAuctions,
      },
      bids: {
        total: totalBids,
      },
    };
  }

  // User Management
  async findUsers(search?: string, role?: Role) {
    const where: {
      role?: Role;
      OR?: Array<{
        name?: { contains: string; mode: 'insensitive' };
        email?: { contains: string; mode: 'insensitive' };
      }>;
    } = {};

    if (role) {
      where.role = role;
    }

    if (search?.trim()) {
      const term = search.trim();

      where.OR = [
        {
          name: {
            contains: term,
            mode: 'insensitive',
          },
        },
        {
          email: {
            contains: term,
            mode: 'insensitive',
          },
        },
      ];
    }

    return this.prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            artworks: true,
            bids: true,
            createdAuctions: true,
          },
        },
      },
    });
  }

  async updateUserRole(
    userId: number,
    adminId: number,
    dto: UpdateUserRoleDto,
  ) {
    if (userId === adminId) {
      throw new BadRequestException(
        'You cannot change your own administrator role.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        role: dto.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // Artwork Moderation
  async findAllArtworks(status?: ArtworkStatus) {
    return this.prisma.artwork.findMany({
      where: status ? { status } : {},
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            auctions: true,
          },
        },
      },
    });
  }

  async moderateArtwork(
    artworkId: number,
    status: ArtworkStatus,
  ) {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: artworkId },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found.');
    }

    return this.prisma.artwork.update({
      where: { id: artworkId },
      data: { status },
      include: {
        seller: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Auction Management
  async findAllAuctions(status?: AuctionStatus) {
    return this.prisma.auction.findMany({
      where: status ? { status } : {},
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        artwork: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            status: true,
          },
        },
        seller: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        winner: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            bids: true,
          },
        },
      },
    });
  }

  async cancelAuction(auctionId: number) {
    const auction = await this.prisma.auction.findUnique({
      where: { id: auctionId },
    });

    if (!auction) {
      throw new NotFoundException('Auction not found.');
    }

    if (auction.status !== AuctionStatus.UPCOMING) {
      throw new BadRequestException(
        'Only upcoming auctions can be cancelled.',
      );
    }

    return this.prisma.auction.update({
      where: { id: auctionId },
      data: {
        status: AuctionStatus.CANCELLED,
      },
    });
  }

  // Reports
  async getReports() {
    const [
      totalBids,
      bidAggregate,
      recentBids,
      mostActiveAuctions,
    ] = await Promise.all([
      this.prisma.bid.count(),

      this.prisma.bid.aggregate({
        _sum: {
          amount: true,
        },
        _avg: {
          amount: true,
        },
      }),

      this.prisma.bid.findMany({
        orderBy: [
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
        take: 20,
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
              artwork: {
                select: {
                  id: true,
                  title: true,
                },
              },
              seller: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      }),

      this.prisma.auction.findMany({
        orderBy: {
          bids: {
            _count: 'desc',
          },
        },
        take: 10,
        select: {
          id: true,
          status: true,
          currentPrice: true,
          artwork: {
            select: {
              id: true,
              title: true,
            },
          },
          seller: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              bids: true,
            },
          },
        },
      }),
    ]);

    return {
      bidding: {
        totalBids,
        totalBidValue: bidAggregate._sum.amount ?? 0,
        averageBidAmount: bidAggregate._avg.amount ?? 0,
      },
      recentBids,
      mostActiveAuctions,
    };
  }
}