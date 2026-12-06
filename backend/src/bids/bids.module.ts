import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';

import { BidsController } from './bids.controller.js';
import { BidsService } from './bids.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { RealtimeModule } from '../realtime/realtime.module.js';

@Module({
  imports: [PrismaModule, AuthModule, RealtimeModule],
  controllers: [BidsController],
  providers: [BidsService],
  exports: [BidsService],
})
export class BidsModule {}