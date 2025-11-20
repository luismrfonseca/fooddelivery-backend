import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateRestaurantDto,
  UpdateRestaurantDto,
  RestaurantQueryDto,
} from './dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class RestaurantsService {
  constructor(private prisma: PrismaService) {}

  async create(ownerId: string, createRestaurantDto: CreateRestaurantDto) {
    // Check if user already has a restaurant
    const existingRestaurant = await this.prisma.restaurant.findUnique({
      where: { ownerId },
    });

    if (existingRestaurant) {
      throw new ConflictException('User already owns a restaurant');
    }

    // Update user role to RESTAURANT_OWNER
    await this.prisma.user.update({
      where: { id: ownerId },
      data: { role: UserRole.RESTAURANT_OWNER },
    });

    return this.prisma.restaurant.create({
      data: {
        ...createRestaurantDto,
        ownerId,
      },
      include: {
        categories: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  async findAll(query: RestaurantQueryDto) {
    const { city, search, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: {
      isActive: boolean;
      city?: { contains: string; mode: 'insensitive' };
      OR?: Array<{
        name?: { contains: string; mode: 'insensitive' };
        description?: { contains: string; mode: 'insensitive' };
      }>;
    } = {
      isActive: true,
    };

    if (city) {
      where.city = { contains: city, mode: 'insensitive' };
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [restaurants, total] = await Promise.all([
      this.prisma.restaurant.findMany({
        where,
        skip,
        take: limit,
        include: {
          categories: {
            where: { isActive: true },
            orderBy: { sortOrder: 'asc' },
          },
        },
        orderBy: { rating: 'desc' },
      }),
      this.prisma.restaurant.count({ where }),
    ]);

    return {
      data: restaurants,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              where: { isAvailable: true },
              orderBy: { name: 'asc' },
            },
          },
        },
        reviews: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    return restaurant;
  }

  async findByOwner(ownerId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { ownerId },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              orderBy: { name: 'asc' },
            },
          },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    return restaurant;
  }

  async update(
    id: string,
    userId: string,
    userRole: UserRole,
    updateRestaurantDto: UpdateRestaurantDto,
  ) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    // Only owner or admin can update
    if (restaurant.ownerId !== userId && userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Not authorized to update this restaurant');
    }

    return this.prisma.restaurant.update({
      where: { id },
      data: updateRestaurantDto,
      include: {
        categories: {
          include: {
            items: true,
          },
        },
      },
    });
  }

  async delete(id: string, userId: string, userRole: UserRole) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    // Only admin can delete
    if (userRole !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can delete restaurants');
    }

    await this.prisma.restaurant.delete({ where: { id } });

    return { message: 'Restaurant deleted successfully' };
  }

  async getAllForAdmin(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [restaurants, total] = await Promise.all([
      this.prisma.restaurant.findMany({
        skip,
        take: limit,
        include: {
          owner: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.restaurant.count(),
    ]);

    return {
      data: restaurants,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
