import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { Role } from '../generated/prisma/client.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

import { WatchlistService } from './watchlist.service.js';
import { AddWatchlistDto } from './dto/add-watchlist.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    sub: number;
    email: string;
    role: Role;
  };
}

@Controller('watchlist')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.BUYER)
export class WatchlistController {
  constructor(
    private readonly watchlistService: WatchlistService,
  ) {}

  // GET /watchlist
  @Get()
  findMine(@Req() request: AuthenticatedRequest) {
    return this.watchlistService.findMine(request.user.sub);
  }

  // POST /watchlist
  @Post()
  add(
    @Req() request: AuthenticatedRequest,
    @Body() dto: AddWatchlistDto,
  ) {
    return this.watchlistService.add(request.user.sub, dto);
  }

  // DELETE /watchlist/:artworkId
  @Delete(':artworkId')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('artworkId', ParseIntPipe) artworkId: number,
  ) {
    return this.watchlistService.remove(
      request.user.sub,
      artworkId,
    );
  }
}