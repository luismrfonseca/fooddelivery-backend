import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum IncomeBreakdown {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export class IncomeReportQueryDto {
  @ApiProperty({
    example: '2025-11-01',
    description: 'Start date for income report (YYYY-MM-DD)',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    example: '2025-11-30',
    description: 'End date for income report (YYYY-MM-DD)',
  })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({
    enum: IncomeBreakdown,
    default: IncomeBreakdown.DAILY,
    description: 'Breakdown granularity',
  })
  @IsOptional()
  @IsEnum(IncomeBreakdown)
  breakdown?: IncomeBreakdown;
}

export class DriverEarningsQueryDto {
  @ApiProperty({
    example: '2025-11-01',
    description: 'Start date (YYYY-MM-DD)',
  })
  @IsDateString()
  startDate: string;

  @ApiProperty({
    example: '2025-11-30',
    description: 'End date (YYYY-MM-DD)',
  })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;
}

// Response DTOs

export class IncomeBreakdownItem {
  @ApiProperty({ example: '2025-11-20' })
  period: string;

  @ApiProperty({ example: 1234.56 })
  revenue: number;

  @ApiProperty({ example: 45 })
  orders: number;

  @ApiProperty({ example: 987.65 })
  platformEarnings: number;

  @ApiProperty({ example: 246.91 })
  driverPayouts: number;
}

export class TopDriver {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 1234.56 })
  totalEarnings: number;

  @ApiProperty({ example: 145 })
  totalDeliveries: number;

  @ApiProperty({ example: 4.8 })
  rating: number;
}

export class TopRestaurant {
  @ApiProperty({ example: 'clxxx456' })
  id: string;

  @ApiProperty({ example: 'Pizza Palace' })
  name: string;

  @ApiProperty({ example: 12345.67 })
  totalRevenue: number;

  @ApiProperty({ example: 523 })
  totalOrders: number;

  @ApiProperty({ example: 4.5 })
  rating: number;
}

export class IncomeReportResponseDto {
  @ApiProperty({ example: 45678.90 })
  totalRevenue: number;

  @ApiProperty({ example: 9135.78 })
  platformEarnings: number;

  @ApiProperty({ example: 7543.12 })
  driverPayouts: number;

  @ApiProperty({ example: 29000.00 })
  restaurantPayouts: number;

  @ApiProperty({ example: 567 })
  totalOrders: number;

  @ApiProperty({ type: [IncomeBreakdownItem] })
  breakdown: IncomeBreakdownItem[];

  @ApiProperty({ type: [TopDriver] })
  topDrivers: TopDriver[];

  @ApiProperty({ type: [TopRestaurant] })
  topRestaurants: TopRestaurant[];

  @ApiProperty({ example: '2025-11-01' })
  startDate: string;

  @ApiProperty({ example: '2025-11-30' })
  endDate: string;
}

export class DriverEarningsResponseDto {
  @ApiProperty({ example: 2345.67 })
  totalEarnings: number;

  @ApiProperty({ example: 145 })
  totalDeliveries: number;

  @ApiProperty({ example: 16.18 })
  averageEarningsPerDelivery: number;

  @ApiProperty({ example: 4.8 })
  rating: number;

  @ApiProperty({
    example: [
      { date: '2025-11-20', earnings: 145.50, deliveries: 12 },
      { date: '2025-11-19', earnings: 132.25, deliveries: 10 },
    ],
  })
  dailyBreakdown: Array<{
    date: string;
    earnings: number;
    deliveries: number;
  }>;
}

export class RestaurantEarningsResponseDto {
  @ApiProperty({ example: 12345.67 })
  totalRevenue: number;

  @ApiProperty({ example: 523 })
  totalOrders: number;

  @ApiProperty({ example: 23.61 })
  averageOrderValue: number;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({
    example: [
      { date: '2025-11-20', revenue: 876.50, orders: 34 },
      { date: '2025-11-19', revenue: 765.25, orders: 29 },
    ],
  })
  dailyBreakdown: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
}
