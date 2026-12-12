import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class AddWatchlistDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  artworkId!: number;
}