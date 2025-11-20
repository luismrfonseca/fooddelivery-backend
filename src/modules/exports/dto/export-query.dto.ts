import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, OrderType } from '@prisma/client';

export class ExportQueryDto {
  @ApiProperty({
    example: '2025-11-01',
    description: 'Start date for export (YYYY-MM-DD)',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    example: '2025-11-30',
    description: 'End date for export (YYYY-MM-DD)',
  })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Filter by order status',
  })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({
    enum: OrderType,
    description: 'Filter by order type',
  })
  @IsOptional()
  @IsEnum(OrderType)
  type?: OrderType;
}

export class PayoutExportQueryDto {
  @ApiProperty({
    example: '2025-11-01',
    description: 'Start date for export (YYYY-MM-DD)',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    example: '2025-11-30',
    description: 'End date for export (YYYY-MM-DD)',
  })
  @IsDateString()
  endDate: string;
}
