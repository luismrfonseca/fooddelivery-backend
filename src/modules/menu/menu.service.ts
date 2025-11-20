import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateMenuItemDto,
  UpdateMenuItemDto,
} from './dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  // Category methods
  async createCategory(
    restaurantId: string,
    userId: string,
    userRole: UserRole,
    createCategoryDto: CreateCategoryDto,
  ) {
    await this.verifyRestaurantOwnership(restaurantId, userId, userRole);

    return this.prisma.menuCategory.create({
      data: {
        ...createCategoryDto,
        restaurantId,
      },
      include: {
        items: true,
      },
    });
  }

  async getCategories(restaurantId: string) {
    return this.prisma.menuCategory.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  async updateCategory(
    categoryId: string,
    userId: string,
    userRole: UserRole,
    updateCategoryDto: UpdateCategoryDto,
  ) {
    const category = await this.prisma.menuCategory.findUnique({
      where: { id: categoryId },
      include: { restaurant: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    await this.verifyRestaurantOwnership(
      category.restaurantId,
      userId,
      userRole,
    );

    return this.prisma.menuCategory.update({
      where: { id: categoryId },
      data: updateCategoryDto,
      include: {
        items: true,
      },
    });
  }

  async deleteCategory(categoryId: string, userId: string, userRole: UserRole) {
    const category = await this.prisma.menuCategory.findUnique({
      where: { id: categoryId },
      include: { restaurant: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    await this.verifyRestaurantOwnership(
      category.restaurantId,
      userId,
      userRole,
    );

    await this.prisma.menuCategory.delete({ where: { id: categoryId } });

    return { message: 'Category deleted successfully' };
  }

  // Menu Item methods
  async createMenuItem(
    categoryId: string,
    userId: string,
    userRole: UserRole,
    createMenuItemDto: CreateMenuItemDto,
  ) {
    const category = await this.prisma.menuCategory.findUnique({
      where: { id: categoryId },
      include: { restaurant: true },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    await this.verifyRestaurantOwnership(
      category.restaurantId,
      userId,
      userRole,
    );

    return this.prisma.menuItem.create({
      data: {
        ...createMenuItemDto,
        categoryId,
      },
    });
  }

  async getMenuItems(categoryId: string) {
    return this.prisma.menuItem.findMany({
      where: { categoryId },
      orderBy: { name: 'asc' },
    });
  }

  async getMenuItem(itemId: string) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id: itemId },
      include: {
        category: {
          include: {
            restaurant: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    return item;
  }

  async updateMenuItem(
    itemId: string,
    userId: string,
    userRole: UserRole,
    updateMenuItemDto: UpdateMenuItemDto,
  ) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id: itemId },
      include: {
        category: {
          include: { restaurant: true },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    await this.verifyRestaurantOwnership(
      item.category.restaurantId,
      userId,
      userRole,
    );

    return this.prisma.menuItem.update({
      where: { id: itemId },
      data: updateMenuItemDto,
    });
  }

  async deleteMenuItem(itemId: string, userId: string, userRole: UserRole) {
    const item = await this.prisma.menuItem.findUnique({
      where: { id: itemId },
      include: {
        category: {
          include: { restaurant: true },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Menu item not found');
    }

    await this.verifyRestaurantOwnership(
      item.category.restaurantId,
      userId,
      userRole,
    );

    await this.prisma.menuItem.delete({ where: { id: itemId } });

    return { message: 'Menu item deleted successfully' };
  }

  // Helper method
  private async verifyRestaurantOwnership(
    restaurantId: string,
    userId: string,
    userRole: UserRole,
  ) {
    if (userRole === UserRole.ADMIN) {
      return true;
    }

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.ownerId !== userId) {
      throw new ForbiddenException('Not authorized to modify this restaurant');
    }

    return true;
  }
}
