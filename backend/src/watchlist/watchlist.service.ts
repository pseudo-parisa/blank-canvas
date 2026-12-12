import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { AddWatchlistDto } from './dto/add-watchlist.dto.js';

@Injectable()
export class WatchlistService {
  constructor(private readonly prisma: PrismaService) {}

  // return all artworks saved by this buyer
  async findMine(userId: number) {
    const savedItems = await this.prisma.watchlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        artwork: {
          include: {
            seller: {
              select: {
                id: true,
                name: true,
              },
            },
            auctions: {
              where: {
                status: {
                  in: ['UPCOMING', 'ACTIVE'],
                },
              },
              orderBy: {
                startAt: 'asc',
              },
              take: 1,
              select: {
                id: true,
                status: true,
                currentPrice: true,
                startAt: true,
                endAt: true,
              },
            },
          },
        },
      },
    });

    // do not expose drafts or archived artwork in a buyer's watchlist
    return savedItems
      .filter((item) => item.artwork.status === 'PUBLISHED')
      .map((item) => ({
        id: item.id,
        createdAt: item.createdAt,
        artwork: item.artwork,
      }));
  }

  // save a published artwork
  async add(userId: number, dto: AddWatchlistDto) {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: dto.artworkId },
      select: {
        id: true,
        status: true,
      },
    });

    if (!artwork || artwork.status !== 'PUBLISHED') {
      throw new NotFoundException('Artwork not found.');
    }

    // prevent duplicate saved entries
    const savedItem = await this.prisma.watchlist.upsert({
      where: {
        userId_artworkId: {
          userId,
          artworkId: dto.artworkId,
        },
      },
      create: {
        userId,
        artworkId: dto.artworkId,
      },
      update: {},
      include: {
        artwork: {
          include: {
            seller: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return {
      message: 'Artwork added to your watchlist.',
      item: savedItem,
    };
  }

  // remove an artwork from the buyer's watchlist
  async remove(userId: number, artworkId: number) {
    const result = await this.prisma.watchlist.deleteMany({
      where: {
        userId,
        artworkId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException(
        'This artwork is not in your watchlist.',
      );
    }

    return {
      message: 'Artwork removed from your watchlist.',
    };
  }
}