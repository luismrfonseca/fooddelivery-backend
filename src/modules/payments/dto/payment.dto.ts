import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PayoutStatus } from '@prisma/client';

export class CreatePayoutDto {
  @ApiProperty({ example: 'clxxx123' })
  @IsString()
  driverId: string;

  @ApiProperty({ example: '2025-11-01' })
  @IsDateString()
  periodStart: string;

  @ApiProperty({ example: '2025-11-15' })
  @IsDateString()
  periodEnd: string;
}

export class UpdatePayoutStatusDto {
  @ApiProperty({ enum: PayoutStatus })
  @IsEnum(PayoutStatus)
  status: PayoutStatus;

  @ApiPropertyOptional({ example: 'txn_123456' })
  @IsOptional()
  @IsString()
  transactionId?: string;
}

export class PayoutQueryDto {
  @ApiPropertyOptional({ enum: PayoutStatus })
  @IsOptional()
  @IsEnum(PayoutStatus)
  status?: PayoutStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  limit?: number;
}

export class CommissionRateDto {
  @ApiProperty({ example: 'driver_delivery' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Commission rate for driver deliveries' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 0.15, description: 'Rate as decimal (0.15 = 15%)' })
  @IsNumber()
  rate: number;
}
