import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  Min,
  Max,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Category DTOs
export class CreateCategoryDto {
  @ApiProperty({ example: 'Pizzas', description: 'Category name' })
  @IsString()
  @MinLength(2, { message: 'Category name must be at least 2 characters' })
  @MaxLength(50, { message: 'Category name must not exceed 50 characters' })
  name: string;

  @ApiPropertyOptional({
    example: 'Our delicious pizza selection',
    description: 'Category description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Description must not exceed 200 characters' })
  description?: string;

  @ApiPropertyOptional({ example: 0, description: 'Sort order for display' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    example: 'Updated Pizzas',
    description: 'Category name',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Category name must be at least 2 characters' })
  @MaxLength(50, { message: 'Category name must not exceed 50 characters' })
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated description',
    description: 'Category description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'Description must not exceed 200 characters' })
  description?: string;

  @ApiPropertyOptional({ example: 1, description: 'Sort order for display' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ description: 'Whether the category is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

// Menu Item DTOs
export class CreateMenuItemDto {
  @ApiProperty({ example: 'Margherita Pizza', description: 'Menu item name' })
  @IsString()
  @MinLength(2, { message: 'Item name must be at least 2 characters' })
  @MaxLength(100, { message: 'Item name must not exceed 100 characters' })
  name: string;

  @ApiPropertyOptional({
    example: 'Classic tomato and mozzarella',
    description: 'Item description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiProperty({ example: 12.99, description: 'Item price' })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Price must have at most 2 decimal places' },
  )
  @Min(0.01, { message: 'Price must be at least $0.01' })
  @Max(9999.99, { message: 'Price must not exceed $9999.99' })
  price: number;

  @ApiPropertyOptional({
    example: 'https://example.com/pizza.jpg',
    description: 'Item image URL',
  })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+/, { message: 'Image URL must be a valid URL' })
  imageUrl?: string;

  @ApiPropertyOptional({
    example: 20,
    description: 'Preparation time in minutes',
  })
  @IsOptional()
  @IsNumber()
  @Min(1, { message: 'Prep time must be at least 1 minute' })
  @Max(180, { message: 'Prep time must not exceed 180 minutes' })
  prepTime?: number;
}

export class UpdateMenuItemDto {
  @ApiPropertyOptional({
    example: 'Updated Pizza Name',
    description: 'Menu item name',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Item name must be at least 2 characters' })
  @MaxLength(100, { message: 'Item name must not exceed 100 characters' })
  name?: string;

  @ApiPropertyOptional({
    example: 'Updated description',
    description: 'Item description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Description must not exceed 500 characters' })
  description?: string;

  @ApiPropertyOptional({ example: 15.99, description: 'Item price' })
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Price must have at most 2 decimal places' },
  )
  @Min(0.01, { message: 'Price must be at least $0.01' })
  @Max(9999.99, { message: 'Price must not exceed $9999.99' })
  price?: number;

  @ApiPropertyOptional({
    example: 'https://example.com/new-pizza.jpg',
    description: 'Item image URL',
  })
  @IsOptional()
  @IsString()
  @Matches(/^https?:\/\/.+/, { message: 'Image URL must be a valid URL' })
  imageUrl?: string;

  @ApiPropertyOptional({ description: 'Whether the item is available' })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    example: 25,
    description: 'Preparation time in minutes',
  })
  @IsOptional()
  @IsNumber()
  @Min(1, { message: 'Prep time must be at least 1 minute' })
  @Max(180, { message: 'Prep time must not exceed 180 minutes' })
  prepTime?: number;
}

// Response DTOs for Swagger documentation
export class MenuCategoryResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'clxxx456' })
  restaurantId: string;

  @ApiProperty({ example: 'Pizzas' })
  name: string;

  @ApiProperty({ example: 'Our delicious pizza selection', nullable: true })
  description: string | null;

  @ApiProperty({ example: 0 })
  sortOrder: number;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class MenuItemResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'clxxx456' })
  categoryId: string;

  @ApiProperty({ example: 'Margherita Pizza' })
  name: string;

  @ApiProperty({ example: 'Classic tomato and mozzarella', nullable: true })
  description: string | null;

  @ApiProperty({ example: 12.99 })
  price: number;

  @ApiProperty({ example: 'https://example.com/pizza.jpg', nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: 20, nullable: true })
  prepTime: number | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class CategoryWithItemsResponseDto extends MenuCategoryResponseDto {
  @ApiProperty({ type: [MenuItemResponseDto] })
  items: MenuItemResponseDto[];
}
