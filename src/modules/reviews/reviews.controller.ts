import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import {
  CreateReviewDto,
  UpdateReviewDto,
  ReviewQueryDto,
  ReviewResponseDto,
  PaginatedReviewsResponseDto,
  RestaurantRatingSummaryDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a review for a delivered order' })
  @ApiResponse({
    status: 201,
    description: 'Review created',
    type: ReviewResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Order not delivered or already reviewed',
  })
  @ApiResponse({ status: 403, description: 'Cannot review another user order' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() createReviewDto: CreateReviewDto,
  ) {
    return this.reviewsService.create(userId, createReviewDto);
  }

  @Get('my-reviews')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user reviews' })
  @ApiResponse({
    status: 200,
    description: 'List of user reviews',
    type: PaginatedReviewsResponseDto,
  })
  async getMyReviews(
    @CurrentUser('id') userId: string,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewsService.findUserReviews(userId, query);
  }

  @Get('restaurant/:restaurantId')
  @Public()
  @ApiOperation({ summary: 'Get reviews for a restaurant' })
  @ApiResponse({
    status: 200,
    description: 'List of restaurant reviews',
    type: PaginatedReviewsResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getRestaurantReviews(
    @Param('restaurantId') restaurantId: string,
    @Query() query: ReviewQueryDto,
  ) {
    return this.reviewsService.findByRestaurant(restaurantId, query);
  }

  @Get('restaurant/:restaurantId/summary')
  @Public()
  @ApiOperation({ summary: 'Get rating summary for a restaurant' })
  @ApiResponse({
    status: 200,
    description: 'Restaurant rating summary',
    type: RestaurantRatingSummaryDto,
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getRestaurantRatingSummary(
    @Param('restaurantId') restaurantId: string,
  ) {
    return this.reviewsService.getRestaurantRatingSummary(restaurantId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get review by ID' })
  @ApiResponse({
    status: 200,
    description: 'Review details',
    type: ReviewResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async findOne(@Param('id') id: string) {
    return this.reviewsService.findOne(id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a review (within 24 hours of creation)' })
  @ApiResponse({
    status: 200,
    description: 'Review updated',
    type: ReviewResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Cannot update after 24 hours' })
  @ApiResponse({
    status: 403,
    description: 'Cannot update another user review',
  })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateReviewDto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(id, userId, updateReviewDto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a review' })
  @ApiResponse({ status: 200, description: 'Review deleted' })
  @ApiResponse({
    status: 403,
    description: 'Cannot delete another user review',
  })
  @ApiResponse({ status: 404, description: 'Review not found' })
  async delete(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.reviewsService.delete(id, userId);
  }
}
