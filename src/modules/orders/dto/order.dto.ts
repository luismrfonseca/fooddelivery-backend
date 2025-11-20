import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Max,
  IsDateString,
  ArrayMinSize,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderType, OrderStatus, ServiceType } from '@prisma/client';

export class OrderItemDto {
  @ApiProperty({ example: 'clxxx123', description: 'Menu item ID' })
  @IsString()
  menuItemId: string;

  @ApiProperty({ example: 2, description: 'Quantity ordered' })
  @IsNumber()
  @Min(1, { message: 'Quantity must be at least 1' })
  @Max(99, { message: 'Quantity must not exceed 99' })
  quantity: number;

  @ApiPropertyOptional({
    example: 'No onions please',
    description: 'Special notes for this item',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Notes must not exceed 200 characters' })
  notes?: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'clxxx456', description: 'Restaurant ID' })
  @IsString()
  restaurantId: string;

  @ApiProperty({ example: 'clxxx789', description: 'Delivery address ID' })
  @IsString()
  addressId: string;

  @ApiProperty({
    enum: OrderType,
    default: OrderType.IMMEDIATE,
    description: 'Order type',
  })
  @IsEnum(OrderType, { message: 'Invalid order type' })
  type: OrderType;

  @ApiPropertyOptional({
    example: '2025-11-20T18:00:00Z',
    description: 'Required for PREORDER type. Must be within 7 days from now.',
  })
  @IsOptional()
  @IsDateString({}, { message: 'scheduledFor must be a valid ISO date string' })
  scheduledFor?: string;

  @ApiProperty({
    enum: ServiceType,
    default: ServiceType.DELIVERY,
    description: 'Service type (delivery, takeaway, or dine-in)',
  })
  @IsEnum(ServiceType, { message: 'Invalid service type' })
  serviceType: ServiceType;

  @ApiPropertyOptional({
    example: 'Table 5',
    description: 'Required for DINE_IN service type',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: 'Table number must not exceed 50 characters' })
  tableNumber?: string;

  @ApiProperty({ type: [OrderItemDto], description: 'Items to order' })
  @IsArray()
  @ArrayMinSize(1, { message: 'Order must contain at least one item' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @ApiPropertyOptional({
    example: 'Please ring the doorbell',
    description: 'Special delivery instructions',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, {
    message: 'Special instructions must not exceed 500 characters',
  })
  specialInstructions?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, description: 'New order status' })
  @IsEnum(OrderStatus, { message: 'Invalid order status' })
  status: OrderStatus;
}

export class OrderQueryDto {
  @ApiPropertyOptional({
    enum: OrderStatus,
    description: 'Filter by order status',
  })
  @IsOptional()
  @IsEnum(OrderStatus, { message: 'Invalid order status' })
  status?: OrderStatus;

  @ApiPropertyOptional({ enum: OrderType, description: 'Filter by order type' })
  @IsOptional()
  @IsEnum(OrderType, { message: 'Invalid order type' })
  type?: OrderType;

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

// Response DTOs for Swagger documentation
export class OrderItemResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'clxxx456' })
  orderId: string;

  @ApiProperty({ example: 'clxxx789' })
  menuItemId: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 12.99 })
  unitPrice: number;

  @ApiProperty({ example: 25.98 })
  totalPrice: number;

  @ApiProperty({ example: 'No onions', nullable: true })
  notes: string | null;
}

export class OrderResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'ORD202511190001' })
  orderNumber: string;

  @ApiProperty({ example: 'clxxx456' })
  userId: string;

  @ApiProperty({ example: 'clxxx789' })
  restaurantId: string;

  @ApiProperty({ example: 'clxxx012' })
  addressId: string;

  @ApiProperty({ enum: OrderType })
  type: OrderType;

  @ApiProperty({ enum: OrderStatus })
  status: OrderStatus;

  @ApiProperty({ enum: ServiceType })
  serviceType: ServiceType;

  @ApiProperty({ example: 'Table 5', nullable: true })
  tableNumber: string | null;

  @ApiProperty({ example: '2025-11-20T18:00:00Z', nullable: true })
  scheduledFor: Date | null;

  @ApiProperty({ example: 25.98 })
  subtotal: number;

  @ApiProperty({ example: 4.99 })
  deliveryFee: number;

  @ApiProperty({ example: 2.08 })
  tax: number;

  @ApiProperty({ example: 33.05 })
  total: number;

  @ApiProperty({ example: 'Ring doorbell', nullable: true })
  specialInstructions: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PaginatedOrdersResponseDto {
  @ApiProperty({ type: [OrderResponseDto] })
  data: OrderResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}
