import {
  Controller,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { Role } from '../generated/prisma/client.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

import { SellerDashboardService } from './seller-dashboard.service.js';

interface AuthenticatedRequest extends Request {
  user: {
    sub: number;
    email: string;
    role: Role;
  };
}

@Controller('seller-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER, Role.ADMIN)
export class SellerDashboardController {
  constructor(
    private readonly dashboardService: SellerDashboardService,
  ) {}

  // GET /seller-dashboard/summary
  @Get('summary')
  getSummary(@Req() request: AuthenticatedRequest) {
    return this.dashboardService.getSummary(request.user.sub);
  }

  // GET /seller-dashboard/bid-activity
  @Get('bid-activity')
  getBidActivity(@Req() request: AuthenticatedRequest) {
    return this.dashboardService.getBidActivity(request.user.sub);
  }
}