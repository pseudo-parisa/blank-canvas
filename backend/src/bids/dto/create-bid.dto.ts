import { Type } from 'class-transformer';
import {
  IsNumber,
  Max,
  Min,
} from 'class-validator';

export class CreateBidDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99999999.99)
  amount: number;
}