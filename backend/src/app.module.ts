import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module.js";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { AuthModule } from './auth/auth.module.js';
import { ArtworksModule } from './artworks/artworks.module.js';
import { AuctionsModule } from './auctions/auctions.module.js';
import { ScheduleModule } from '@nestjs/schedule';
import { BidsModule } from './bids/bids.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';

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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}