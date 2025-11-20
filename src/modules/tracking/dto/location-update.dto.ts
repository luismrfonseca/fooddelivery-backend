import { IsNumber, IsString, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LocationUpdateDto {
  @ApiProperty({
    example: 40.7128,
    description: 'Latitude coordinate (-90 to 90)',
  })
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({
    example: -74.006,
    description: 'Longitude coordinate (-180 to 180)',
  })
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;
}

export class OrderSubscriptionDto {
  @ApiProperty({
    example: 'clxxx123',
    description: 'Order ID to subscribe to',
  })
  @IsString()
  orderId: string;
}
