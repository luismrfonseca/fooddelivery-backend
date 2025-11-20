import { IsString, IsEnum, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryStatus } from '@prisma/client';

export class AssignDeliveryDto {
  @ApiProperty({ example: 'clxxx123' })
  @IsString()
  orderId: string;

  @ApiProperty({ example: 'clxxx456' })
  @IsString()
  driverId: string;

  @ApiPropertyOptional({
    example: 30,
    description: 'Estimated time in minutes',
  })
  @IsOptional()
  @IsNumber()
  estimatedTime?: number;
}

export class UpdateDeliveryStatusDto {
  @ApiProperty({ enum: DeliveryStatus })
  @IsEnum(DeliveryStatus)
  status: DeliveryStatus;
}

export class DeliveryQueryDto {
  @ApiPropertyOptional({ enum: DeliveryStatus })
  @IsOptional()
  @IsEnum(DeliveryStatus)
  status?: DeliveryStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  limit?: number;
}
