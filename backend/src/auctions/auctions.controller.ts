import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import {
  AuctionStatus,
  Role,
} from '../generated/prisma/client.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

import { AuctionsService } from './auctions.service.js';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { UpdateAuctionDto } from './dto/update-auction.dto.js';

@Controller('auctions')
export class AuctionsController {
  constructor(
    private readonly auctionsService: AuctionsService,
  ) {}

  // view all upcoming and active auctions
  @Get()
  findAll() {
    return this.auctionsService.findAllPublic();
  }

  // view one auction
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.auctionsService.findOne(id);
  }

  // view their own auctions
  // restricted to sellers and admins only
  @Get('seller/mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  findMine(@Req() request: any) {
    return this.auctionsService.findMine(
      request.user.sub,
    );
  }

  // create an auction
  // restricted to sellers and admins only
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  create(
    @Req() request: any,
    @Body() dto: CreateAuctionDto,
  ) {
    return this.auctionsService.create(
      request.user.sub,
      request.user.role,
      dto,
    );
  }

  // edit an auction
  // restricted to owners and admins only
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: any,
    @Body() dto: UpdateAuctionDto,
  ) {
    return this.auctionsService.update(
      id,
      request.user.sub,
      request.user.role,
      dto,
    );
  }

  // cancel an auction
  // restricted to owners and admins only
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SELLER, Role.ADMIN)
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: any,
  ) {
    return this.auctionsService.cancel(
      id,
      request.user.sub,
      request.user.role,
    );
  }
}