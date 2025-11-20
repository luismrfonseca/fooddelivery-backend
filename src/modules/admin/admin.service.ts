import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminStatsResponseDto } from './dto';
import { UserRole, OrderStatus, DriverStatus } from '@prisma/client';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private prisma: PrismaService) {}

  async getDashboardStats(): Promise<AdminStatsResponseDto> {
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Fetch all stats in parallel
    const [
      orderStats,
      todayOrders,
      weekOrders,
      monthOrders,
      totalRevenue,
      platformFees,
      userCounts,
      newUsersThisMonth,
      restaurantStats,
      driverStats,
    ] = await Promise.all([
      // Order counts by status
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { id: true },
      }),

      // Today's orders
      this.prisma.order.aggregate({
        where: {
          createdAt: { gte: startOfToday },
          status: OrderStatus.DELIVERED,
        },
        _sum: { total: true },
      }),

      // Week's orders
      this.prisma.order.aggregate({
        where: {
          createdAt: { gte: startOfWeek },
          status: OrderStatus.DELIVERED,
        },
        _sum: { total: true },
      }),

      // Month's orders
      this.prisma.order.aggregate({
        where: {
          createdAt: { gte: startOfMonth },
          status: OrderStatus.DELIVERED,
        },
        _sum: { total: true },
      }),

      // Total revenue from delivered orders
      this.prisma.order.aggregate({
        where: { status: OrderStatus.DELIVERED },
        _sum: { total: true },
      }),

      // Platform fees
      this.prisma.delivery.aggregate({
        where: {
          status: 'DELIVERED',
        },
        _sum: { platformFee: true },
      }),

      // User counts by role
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { id: true },
      }),

      // New users this month
      this.prisma.user.count({
        where: {
          createdAt: { gte: startOfMonth },
        },
      }),

      // Restaurant stats
      this.prisma.restaurant.groupBy({
        by: ['isActive'],
        _count: { id: true },
      }),

      // Driver stats
      this.prisma.driverProfile.groupBy({
        by: ['status', 'isVerified'],
        _count: { id: true },
      }),
    ]);

    // Process order stats
    const orderStatsMap = orderStats.reduce(
      (acc, stat) => {
        acc[stat.status] = stat._count.id;
        return acc;
      },
      {} as Record<string, number>,
    );

    const totalOrders = Object.values(orderStatsMap).reduce(
      (a: number, b: number) => a + b,
      0,
    );
    const inProgressStatuses = [
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
      OrderStatus.READY_FOR_PICKUP,
      OrderStatus.OUT_FOR_DELIVERY,
    ];
    const inProgressCount = inProgressStatuses.reduce(
      (sum, status) => sum + (orderStatsMap[status] || 0),
      0,
    );

    // Process user stats
    const userStatsMap = userCounts.reduce(
      (acc, stat) => {
        acc[stat.role] = stat._count.id;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Process restaurant stats
    const activeRestaurants =
      restaurantStats.find((s) => s.isActive === true)?._count.id || 0;
    const inactiveRestaurants =
      restaurantStats.find((s) => s.isActive === false)?._count.id || 0;

    // Process driver stats
    let availableDrivers = 0;
    let busyDrivers = 0;
    let offlineDrivers = 0;
    let pendingVerification = 0;

    driverStats.forEach((stat) => {
      if (!stat.isVerified) {
        pendingVerification += stat._count.id;
      }
      if (stat.status === DriverStatus.AVAILABLE) {
        availableDrivers += stat._count.id;
      } else if (stat.status === DriverStatus.BUSY) {
        busyDrivers += stat._count.id;
      } else if (stat.status === DriverStatus.OFFLINE) {
        offlineDrivers += stat._count.id;
      }
    });

    const totalDrivers = availableDrivers + busyDrivers + offlineDrivers;

    return {
      orders: {
        total: totalOrders,
        pending: orderStatsMap[OrderStatus.PENDING] || 0,
        inProgress: inProgressCount,
        delivered: orderStatsMap[OrderStatus.DELIVERED] || 0,
        cancelled: orderStatsMap[OrderStatus.CANCELLED] || 0,
      },
      revenue: {
        totalRevenue: Number(totalRevenue._sum.total) || 0,
        todayRevenue: Number(todayOrders._sum.total) || 0,
        weekRevenue: Number(weekOrders._sum.total) || 0,
        monthRevenue: Number(monthOrders._sum.total) || 0,
        platformFees: Number(platformFees._sum.platformFee) || 0,
      },
      users: {
        totalUsers: Object.values(userStatsMap).reduce(
          (a: number, b: number) => a + b,
          0,
        ),
        customers: userStatsMap[UserRole.CUSTOMER] || 0,
        restaurantOwners: userStatsMap[UserRole.RESTAURANT_OWNER] || 0,
        drivers: userStatsMap[UserRole.DRIVER] || 0,
        admins: userStatsMap[UserRole.ADMIN] || 0,
        newUsersThisMonth,
      },
      restaurants: {
        total: activeRestaurants + inactiveRestaurants,
        active: activeRestaurants,
        pendingApproval: inactiveRestaurants,
      },
      drivers: {
        total: totalDrivers,
        available: availableDrivers,
        busy: busyDrivers,
        offline: offlineDrivers,
        pendingVerification,
      },
    };
  }

  async approveRestaurant(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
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
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    if (restaurant.isActive) {
      throw new BadRequestException('Restaurant is already approved');
    }

    const updatedRestaurant = await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { isActive: true },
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
    });

    this.logger.log(`Restaurant ${restaurant.name} (${restaurantId}) approved`);

    return {
      message: 'Restaurant approved successfully',
      restaurant: updatedRestaurant,
    };
  }

  async rejectRestaurant(restaurantId: string, reason?: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    // For now, we just deactivate. In production, you might want to delete or mark as rejected
    const updatedRestaurant = await this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { isActive: false },
    });

    this.logger.log(
      `Restaurant ${restaurant.name} (${restaurantId}) rejected. Reason: ${reason || 'Not specified'}`,
    );

    return {
      message: 'Restaurant rejected',
      restaurant: updatedRestaurant,
    };
  }

  async approveDriver(driverId: string) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (driver.isVerified) {
      throw new BadRequestException('Driver is already verified');
    }

    const updatedDriver = await this.prisma.driverProfile.update({
      where: { id: driverId },
      data: { isVerified: true },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    this.logger.log(
      `Driver ${driver.user.firstName} ${driver.user.lastName} (${driverId}) approved`,
    );

    return {
      message: 'Driver approved successfully',
      driver: updatedDriver,
    };
  }

  async rejectDriver(driverId: string, reason?: string) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
      include: {
        user: true,
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Set to not verified
    const updatedDriver = await this.prisma.driverProfile.update({
      where: { id: driverId },
      data: { isVerified: false },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(
      `Driver ${driver.user.firstName} ${driver.user.lastName} (${driverId}) rejected. Reason: ${reason || 'Not specified'}`,
    );

    return {
      message: 'Driver rejected',
      driver: updatedDriver,
    };
  }

  async getPendingApprovals() {
    const [pendingRestaurants, pendingDrivers] = await Promise.all([
      this.prisma.restaurant.findMany({
        where: { isActive: false },
        include: {
          owner: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.driverProfile.findMany({
        where: { isVerified: false },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      restaurants: pendingRestaurants,
      drivers: pendingDrivers,
    };
  }
}
