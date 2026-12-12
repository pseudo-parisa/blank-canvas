import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import {
  ArtworkStatus,
  AuctionStatus,
  Role,
} from '../generated/prisma/client.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

import { AdminService } from './admin.service.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    sub: number;
    email: string;
    role: Role;
  };
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // GET /admin/dashboard
  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboardSummary();
  }

  // GET /admin/users
  @Get('users')
  findUsers(
    @Query('search') search?: string,
    @Query('role', new ParseEnumPipe(Role, { optional: true }))
    role?: Role,
  ) {
    return this.adminService.findUsers(search, role);
  }

  // PATCH /admin/users/:id/role
  @Patch('users/:id/role')
  updateUserRole(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.adminService.updateUserRole(
      id,
      request.user.sub,
      dto,
    );
  }

  // GET /admin/artworks
  @Get('artworks')
  findArtworks(
    @Query('status', new ParseEnumPipe(ArtworkStatus, { optional: true }))
    status?: ArtworkStatus,
  ) {
    return this.adminService.findAllArtworks(status);
  }

  // PATCH /admin/artworks/:id/status
  @Patch('artworks/:id/status')
  moderateArtwork(
    @Param('id', ParseIntPipe) id: number,
    @Body('status', new ParseEnumPipe(ArtworkStatus))
    status: ArtworkStatus,
  ) {
    return this.adminService.moderateArtwork(id, status);
  }

  // GET /admin/auctions
  @Get('auctions')
  findAuctions(
    @Query('status', new ParseEnumPipe(AuctionStatus, { optional: true }))
    status?: AuctionStatus,
  ) {
    return this.adminService.findAllAuctions(status);
  }

  // PATCH /admin/auctions/:id/cancel
  @Patch('auctions/:id/cancel')
  cancelAuction(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.adminService.cancelAuction(id);
  }

  // GET /admin/reports
  @Get('reports')
  getReports() {
    return this.adminService.getReports();
  }
}