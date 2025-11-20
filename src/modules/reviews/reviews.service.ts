import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReviewDto, UpdateReviewDto, ReviewQueryDto } from './dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(private prisma: PrismaService) {}

  async create(userId: string, createReviewDto: CreateReviewDto) {
    const { orderId, rating, comment } = createReviewDto;

    // Check if order exists
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { restaurant: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check if user owns the order
    if (order.userId !== userId) {
      throw new ForbiddenException('You can only review your own orders');
    }

    // Check if order is delivered
    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('You can only review delivered orders');
    }

    // Check if review already exists
    const existingReview = await this.prisma.review.findUnique({
      where: { orderId },
    });

    if (existingReview) {
      throw new BadRequestException('You have already reviewed this order');
    }

    // Create review
    const review = await this.prisma.review.create({
      data: {
        userId,
        orderId,
        restaurantId: order.restaurantId,
        rating,
        comment,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        restaurant: {
          select: {
            name: true,
          },
        },
      },
    });

    // Update restaurant rating
    await this.updateRestaurantRating(order.restaurantId);

    this.logger.log(
      `Review created for order ${order.orderNumber} by user ${userId}`,
    );

    return review;
  }

  async findByRestaurant(restaurantId: string, query: ReviewQueryDto) {
    const { rating, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    // Check if restaurant exists
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const where: { restaurantId: string; rating?: number } = { restaurantId };

    if (rating) {
      where.rating = rating;
    }

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.count({ where }),
    ]);

    return {
      data: reviews,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findUserReviews(userId: string, query: ReviewQueryDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          restaurant: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
            },
          },
          order: {
            select: {
              orderNumber: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.count({ where: { userId } }),
    ]);

    return {
      data: reviews,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        restaurant: {
          select: {
            id: true,
            name: true,
          },
        },
        order: {
          select: {
            orderNumber: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return review;
  }

  async update(
    reviewId: string,
    userId: string,
    updateReviewDto: UpdateReviewDto,
  ) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    if (review.userId !== userId) {
      throw new ForbiddenException('You can only update your own reviews');
    }

    // Check if review is within 24 hours
    const reviewAge = Date.now() - review.createdAt.getTime();
    const twentyFourHours = 24 * 60 * 60 * 1000;

    if (reviewAge > twentyFourHours) {
      throw new BadRequestException(
        'Reviews can only be updated within 24 hours of creation',
      );
    }

    const updatedReview = await this.prisma.review.update({
      where: { id: reviewId },
      data: updateReviewDto,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Update restaurant rating if rating changed
    if (updateReviewDto.rating && updateReviewDto.rating !== review.rating) {
      await this.updateRestaurantRating(review.restaurantId);
    }

    this.logger.log(`Review ${reviewId} updated by user ${userId}`);

    return updatedReview;
  }

  async delete(reviewId: string, userId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    if (review.userId !== userId) {
      throw new ForbiddenException('You can only delete your own reviews');
    }

    await this.prisma.review.delete({
      where: { id: reviewId },
    });

    // Update restaurant rating
    await this.updateRestaurantRating(review.restaurantId);

    this.logger.log(`Review ${reviewId} deleted by user ${userId}`);

    return { message: 'Review deleted successfully' };
  }

  async getRestaurantRatingSummary(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const [aggregation, distribution] = await Promise.all([
      this.prisma.review.aggregate({
        where: { restaurantId },
        _avg: { rating: true },
        _count: true,
      }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { restaurantId },
        _count: true,
      }),
    ]);

    const ratingDistribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    distribution.forEach((item) => {
      ratingDistribution[item.rating] = item._count;
    });

    return {
      averageRating: aggregation._avg.rating || 0,
      totalReviews: aggregation._count,
      distribution: ratingDistribution,
    };
  }

  private async updateRestaurantRating(restaurantId: string) {
    const aggregation = await this.prisma.review.aggregate({
      where: { restaurantId },
      _avg: { rating: true },
    });

    const newRating = aggregation._avg.rating || 5.0;

    await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { rating: Math.round(newRating * 10) / 10 }, // Round to 1 decimal
    });

    this.logger.log(
      `Restaurant ${restaurantId} rating updated to ${newRating.toFixed(1)}`,
    );
  }
}
