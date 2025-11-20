import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateReviewDto {
  @ApiProperty({ example: 'clxxx123', description: 'Order ID to review' })
  @IsString()
  orderId: string;

  @ApiProperty({
    example: 5,
    description: 'Rating from 1 to 5',
    minimum: 1,
    maximum: 5,
  })
  @IsNumber()
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating must not exceed 5' })
  rating: number;

  @ApiPropertyOptional({
    example: 'Great food and fast delivery!',
    description: 'Review comment',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Comment must not exceed 1000 characters' })
  comment?: string;
}

export class UpdateReviewDto {
  @ApiPropertyOptional({
    example: 4,
    description: 'Updated rating',
    minimum: 1,
    maximum: 5,
  })
  @IsOptional()
  @IsNumber()
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating must not exceed 5' })
  rating?: number;

  @ApiPropertyOptional({
    example: 'Updated comment',
    description: 'Updated review comment',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: 'Comment must not exceed 1000 characters' })
  comment?: string;
}

export class ReviewQueryDto {
  @ApiPropertyOptional({ example: 5, description: 'Filter by rating' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5)
  rating?: number;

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
export class ReviewResponseDto {
  @ApiProperty({ example: 'clxxx123' })
  id: string;

  @ApiProperty({ example: 'clxxx456' })
  userId: string;

  @ApiProperty({ example: 'clxxx789' })
  orderId: string;

  @ApiProperty({ example: 'clxxx012' })
  restaurantId: string;

  @ApiProperty({ example: 5 })
  rating: number;

  @ApiProperty({ example: 'Great food!', nullable: true })
  comment: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class ReviewWithUserDto extends ReviewResponseDto {
  @ApiProperty({
    example: {
      firstName: 'John',
      lastName: 'Doe',
    },
  })
  user: {
    firstName: string;
    lastName: string;
  };
}

export class PaginatedReviewsResponseDto {
  @ApiProperty({ type: [ReviewWithUserDto] })
  data: ReviewWithUserDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}

export class RestaurantRatingSummaryDto {
  @ApiProperty({ example: 4.5 })
  averageRating: number;

  @ApiProperty({ example: 150 })
  totalReviews: number;

  @ApiProperty({
    example: {
      '5': 80,
      '4': 40,
      '3': 20,
      '2': 7,
      '1': 3,
    },
    description: 'Rating distribution',
  })
  distribution: Record<number, number>;
}
