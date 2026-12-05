import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

import { BidsService } from './bids.service.js';
import { CreateBidDto } from './dto/create-bid.dto.js';

@Controller()
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  // view the bid history for an auction
  @Get('auctions/:id/bids')
  findByAuction(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.bidsService.findByAuction(id);
  }

  // view user's bidding history
  // restricted to authenticated users only
  @UseGuards(JwtAuthGuard)
  @Get('bids/mine')
  findMine(@Req() request: any) {
    return this.bidsService.findMine(request.user.sub);
  }

  // place a bid
  // restricted to authenticated users only
  @UseGuards(JwtAuthGuard)
  @Post('auctions/:id/bids')
  create(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: any,
    @Body() dto: CreateBidDto,
  ) {
    return this.bidsService.create(
      id,
      request.user.sub,
      dto,
    );
  }
}