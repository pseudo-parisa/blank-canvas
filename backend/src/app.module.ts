import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ArtworksModule } from './artworks/artworks.module.js';
import { AuctionsModule } from './auctions/auctions.module.js';
import { BidsModule } from './bids/bids.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';

import { WatchlistModule } from './watchlist/watchlist.module.js';
import { SellerDashboardModule } from './seller-dashboard/seller-dashboard.module.js';
import { AdminModule } from './admin/admin.module.js';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    AuthModule,
    ArtworksModule,
    AuctionsModule,
    ScheduleModule.forRoot(),
    BidsModule,
    RealtimeModule,
    WatchlistModule,
    SellerDashboardModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}