import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

import { SellerDashboardController } from './seller-dashboard.controller.js';
import { SellerDashboardService } from './seller-dashboard.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [SellerDashboardController],
  providers: [SellerDashboardService],
  exports: [SellerDashboardService],
})
export class SellerDashboardModule {}