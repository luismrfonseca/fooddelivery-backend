import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsEmail,
  MinLength,
  MaxLength,
  Matches,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateRestaurantDto {
  @ApiProperty({ example: 'Pizza Palace', description: 'Restaurant name' })
  @IsString()
  @MinLength(2, { message: 'Restaurant name must be at least 2 characters' })
  @MaxLength(100, { message: 'Restaurant name must not exceed 100 characters' })
  name: string;

  @ApiPropertyOptional({
    example: 'Best pizza in town',
    description: 'Restaurant description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiProperty({
    example: '+1234567890',
    description: 'Restaurant phone number',
  })
  @IsString()
  @Matches(/^[+]?[\d\s\-()]{7,20}$/, {
    message: 'Please provide a valid phone number',
  })
  phone: string;

  @ApiPropertyOptional({
    example: 'info@pizzapalace.com',
    description: 'Restaurant email',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @ApiProperty({ example: '123 Main St', description: 'Street address' })
  @IsString()
  @MinLength(5, { message: 'Street address must be at least 5 characters' })
  @MaxLength(200, { message: 'Street address must not exceed 200 characters' })
  street: string;

  @ApiProperty({ example: 'New York', description: 'City name' })
  @IsString()
  @MinLength(2, { message: 'City name must be at least 2 characters' })
  @MaxLength(100, { message: 'City name must not exceed 100 characters' })
  city: string;

  @ApiProperty({ example: 'NY', description: 'State code' })
  @IsString()
  @MinLength(2, { message: 'State must be at least 2 characters' })
  @MaxLength(50, { message: 'State must not exceed 50 characters' })
  state: string;

  @ApiProperty({ example: '10001', description: 'ZIP/Postal code' })
  @IsString()
  @Matches(/^[\d\-\s]{3,10}$/, { message: 'Please provide a valid ZIP code' })
  zipCode: string;

  @ApiPropertyOptional({ example: 40.7128, description: 'Latitude coordinate' })
  @IsOptional()
  @IsNumber()
  @Min(-90, { message: 'Latitude must be between -90 and 90' })
  @Max(90, { message: 'Latitude must be between -90 and 90' })
  latitude?: number;

  @ApiPropertyOptional({
    example: -74.006,
    description: 'Longitude coordinate',
  })
  @IsOptional()
  @IsNumber()
  @Min(-180, { message: 'Longitude must be between -180 and 180' })
  @Max(180, { message: 'Longitude must be between -180 and 180' })
  longitude?: number;

  @ApiPropertyOptional({
    example: '09:00',
    description: 'Opening time in HH:MM format',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?\d|2[0-3]):([0-5]\d)$/, {
    message: 'Opening time must be in HH:MM format',
  })
  openingTime?: string;

  @ApiPropertyOptional({
    example: '22:00',
    description: 'Closing time in HH:MM format',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?\d|2[0-3]):([0-5]\d)$/, {
    message: 'Closing time must be in HH:MM format',
  })
  closingTime?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/image.jpg',
    description: 'Restaurant image URL',
  })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+/, { message: 'Image URL must be a valid URL' })
  imageUrl?: string;
}

export class UpdateRestaurantDto {
  @ApiPropertyOptional({
    example: 'Pizza Palace Updated',
    description: 'Restaurant name',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Restaurant name must be at least 2 characters' })
  @MaxLength(100, { message: 'Restaurant name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated description',
    description: 'Restaurant description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({
    example: '+0987654321',
    description: 'Restaurant phone number',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[+]?[\d\s\-()]{7,20}$/, {
    message: 'Please provide a valid phone number',
  })
  phone?: string;

  @ApiPropertyOptional({
    example: 'new@email.com',
    description: 'Restaurant email',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @ApiPropertyOptional({
    example: '456 Oak Ave',
    description: 'Street address',
  })
  @IsOptional()
  @IsString()
  @MinLength(5, { message: 'Street address must be at least 5 characters' })
  @MaxLength(200, { message: 'Street address must not exceed 200 characters' })
  street?: string;

  @ApiPropertyOptional({ example: 'Los Angeles', description: 'City name' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'City name must be at least 2 characters' })
  @MaxLength(100, { message: 'City name must not exceed 100 characters' })
  city?: string;

  @ApiPropertyOptional({ example: 'CA', description: 'State code' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'State must be at least 2 characters' })
  @MaxLength(50, { message: 'State must not exceed 50 characters' })
  state?: string;

  @ApiPropertyOptional({ example: '90001', description: 'ZIP/Postal code' })
  @IsOptional()
  @IsString()
  @Matches(/^[\d\-\s]{3,10}$/, { message: 'Please provide a valid ZIP code' })
  zipCode?: string;

  @ApiPropertyOptional({ example: 34.0522, description: 'Latitude coordinate' })
  @IsOptional()
  @IsNumber()
  @Min(-90, { message: 'Latitude must be between -90 and 90' })
  @Max(90, { message: 'Latitude must be between -90 and 90' })
  latitude?: number;

  @ApiPropertyOptional({
    example: -118.2437,
    description: 'Longitude coordinate',
  })
  @IsOptional()
  @IsNumber()
  @Min(-180, { message: 'Longitude must be between -180 and 180' })
  @Max(180, { message: 'Longitude must be between -180 and 180' })
  longitude?: number;

  @ApiPropertyOptional({ description: 'Whether the restaurant is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: '08:00',
    description: 'Opening time in HH:MM format',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?\d|2[0-3]):([0-5]\d)$/, {
    message: 'Opening time must be in HH:MM format',
  })
  openingTime?: string;

  @ApiPropertyOptional({
    example: '23:00',
    description: 'Closing time in HH:MM format',
  })
  @IsOptional()
  @IsString()
  @Matches(/^([01]?\d|2[0-3]):([0-5]\d)$/, {
    message: 'Closing time must be in HH:MM format',
  })
  closingTime?: string;

  @ApiPropertyOptional({
    example: 'https://example.com/new-image.jpg',
    description: 'Restaurant image URL',
  })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+/, { message: 'Image URL must be a valid URL' })
  imageUrl?: string;
}

export class RestaurantQueryDto {
  @ApiPropertyOptional({ description: 'Filter by city name' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Search by name or description' })
  @IsOptional()
  @IsString()
  search?: string;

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
export class RestaurantResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'clxxx456' })
  ownerId: string;

  @ApiProperty({ example: 'Pizza Palace' })
  name: string;

  @ApiProperty({ example: 'Best pizza in town', nullable: true })
  description: string | null;

  @ApiProperty({ example: '+1234567890' })
  phone: string;

  @ApiProperty({ example: 'info@pizzapalace.com', nullable: true })
  email: string | null;

  @ApiProperty({ example: '123 Main St' })
  street: string;

  @ApiProperty({ example: 'New York' })
  city: string;

  @ApiProperty({ example: 'NY' })
  state: string;

  @ApiProperty({ example: '10001' })
  zipCode: string;

  @ApiProperty({ example: 40.7128, nullable: true })
  latitude: number | null;

  @ApiProperty({ example: -74.006, nullable: true })
  longitude: number | null;

  @ApiProperty({ example: 4.5 })
  rating: number;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: '09:00', nullable: true })
  openingTime: string | null;

  @ApiProperty({ example: '22:00', nullable: true })
  closingTime: string | null;

  @ApiProperty({ example: 'https://example.com/image.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PaginatedRestaurantsResponseDto {
  @ApiProperty({ type: [RestaurantResponseDto] })
  data: RestaurantResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}
