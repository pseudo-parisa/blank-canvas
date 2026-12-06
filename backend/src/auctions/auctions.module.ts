import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';

import { AuctionsController } from './auctions.controller.js';
import { AuctionsService } from './auctions.service.js';
import { AuthModule } from '../auth/auth.module.js';

import { RealtimeModule } from '../realtime/realtime.module.js';

@Module({
  imports: [PrismaModule, AuthModule, RealtimeModule],
  controllers: [AuctionsController],
  providers: [AuctionsService],
  exports: [AuctionsService],
})
export class AuctionsModule {}