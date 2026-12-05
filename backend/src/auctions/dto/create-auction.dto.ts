import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { Type } from 'class-transformer';

export class CreateAuctionDto {
  // artwork being auctioned
  @Type(() => Number)
  @IsInt()
  @Min(1)
  artworkId: number;

  // initial price > 0
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999.99)
  startingPrice: number;

  // minimum increase required for new bid
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999.99)
  minBidIncrement: number;

  // scheduled start time
  @IsDateString()
  startAt: string;

  // scheduled end time
  @IsDateString()
  endAt: string;

  // optional description 
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}