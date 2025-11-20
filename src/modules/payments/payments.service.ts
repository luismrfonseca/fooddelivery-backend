import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePayoutDto,
  UpdatePayoutStatusDto,
  PayoutQueryDto,
  CommissionRateDto,
} from './dto';
import { PayoutStatus, DeliveryStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  // Payout methods
  async createPayout(createPayoutDto: CreatePayoutDto) {
    const { driverId, periodStart, periodEnd } = createPayoutDto;

    // Verify driver exists
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    // Calculate total earnings for the period
    const deliveries = await this.prisma.delivery.findMany({
      where: {
        driverId,
        status: DeliveryStatus.DELIVERED,
        deliveredTime: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    if (deliveries.length === 0) {
      throw new BadRequestException('No deliveries found for this period');
    }

    const amount = deliveries.reduce(
      (sum, delivery) => sum + Number(delivery.driverEarnings),
      0,
    );

    return this.prisma.payout.create({
      data: {
        driverId,
        amount,
        periodStart: startDate,
        periodEnd: endDate,
        status: PayoutStatus.PENDING,
      },
      include: {
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async updatePayoutStatus(
    payoutId: string,
    updateStatusDto: UpdatePayoutStatusDto,
  ) {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
    });

    if (!payout) {
      throw new NotFoundException('Payout not found');
    }

    const updateData: {
      status: PayoutStatus;
      transactionId?: string;
      processedAt?: Date;
    } = {
      status: updateStatusDto.status,
    };

    if (updateStatusDto.transactionId) {
      updateData.transactionId = updateStatusDto.transactionId;
    }

    if (updateStatusDto.status === PayoutStatus.COMPLETED) {
      updateData.processedAt = new Date();
    }

    return this.prisma.payout.update({
      where: { id: payoutId },
      data: updateData,
      include: {
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async getPayouts(query: PayoutQueryDto) {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: { status?: PayoutStatus } = {};

    if (status) {
      where.status = status;
    }

    const [payouts, total] = await Promise.all([
      this.prisma.payout.findMany({
        where,
        skip,
        take: limit,
        include: {
          driver: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payout.count({ where }),
    ]);

    return {
      data: payouts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getDriverPayouts(userId: string, query: PayoutQueryDto) {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const driver = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new NotFoundException('Driver profile not found');
    }

    const where: { driverId: string; status?: PayoutStatus } = {
      driverId: driver.id,
    };

    if (status) {
      where.status = status;
    }

    const [payouts, total] = await Promise.all([
      this.prisma.payout.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payout.count({ where }),
    ]);

    return {
      data: payouts,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getPayout(payoutId: string) {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
      include: {
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!payout) {
      throw new NotFoundException('Payout not found');
    }

    return payout;
  }

  // Commission rate methods
  async createCommissionRate(commissionRateDto: CommissionRateDto) {
    return this.prisma.commissionRate.create({
      data: commissionRateDto,
    });
  }

  async getCommissionRates() {
    return this.prisma.commissionRate.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async updateCommissionRate(
    rateId: string,
    commissionRateDto: Partial<CommissionRateDto>,
  ) {
    const rate = await this.prisma.commissionRate.findUnique({
      where: { id: rateId },
    });

    if (!rate) {
      throw new NotFoundException('Commission rate not found');
    }

    return this.prisma.commissionRate.update({
      where: { id: rateId },
      data: commissionRateDto,
    });
  }

  // Analytics
  async getPayoutSummary() {
    const [totalPaid, totalPending, totalProcessing] = await Promise.all([
      this.prisma.payout.aggregate({
        where: { status: PayoutStatus.COMPLETED },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.payout.aggregate({
        where: { status: PayoutStatus.PENDING },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.payout.aggregate({
        where: { status: PayoutStatus.PROCESSING },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      totalPaid: {
        amount: totalPaid._sum.amount || 0,
        count: totalPaid._count,
      },
      totalPending: {
        amount: totalPending._sum.amount || 0,
        count: totalPending._count,
      },
      totalProcessing: {
        amount: totalProcessing._sum.amount || 0,
        count: totalProcessing._count,
      },
    };
  }

  async getPlatformEarnings(startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const deliveries = await this.prisma.delivery.aggregate({
      where: {
        status: DeliveryStatus.DELIVERED,
        deliveredTime: {
          gte: start,
          lte: end,
        },
      },
      _sum: {
        platformFee: true,
        driverEarnings: true,
      },
      _count: true,
    });

    return {
      platformEarnings: deliveries._sum.platformFee || 0,
      driverPayouts: deliveries._sum.driverEarnings || 0,
      totalDeliveries: deliveries._count,
      period: { startDate, endDate },
    };
  }

  /**
   * Get detailed income report with breakdown
   */
  async getDetailedIncomeReport(
    startDate: string,
    endDate: string,
    breakdown: 'daily' | 'weekly' | 'monthly' = 'daily',
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Get all completed orders in the period
    const orders = await this.prisma.order.findMany({
      where: {
        status: { in: ['DELIVERED'] },
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      include: {
        delivery: true,
        restaurant: {
          select: {
            id: true,
            name: true,
            rating: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    // Calculate totals
    const totalRevenue = orders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );
    const platformEarnings = orders.reduce(
      (sum, order) =>
        sum + (order.delivery ? Number(order.delivery.platformFee) : 0),
      0,
    );
    const driverPayouts = orders.reduce(
      (sum, order) =>
        sum + (order.delivery ? Number(order.delivery.driverEarnings) : 0),
      0,
    );
    const restaurantPayouts = orders.reduce(
      (sum, order) =>
        sum +
        (Number(order.subtotal) + Number(order.tax) - Number(order.deliveryFee)),
      0,
    );

    // Generate breakdown
    const breakdownData = this.generateIncomeBreakdown(orders, breakdown);

    // Get top drivers
    const topDrivers = await this.getTopDrivers(start, end, 5);

    // Get top restaurants
    const topRestaurants = await this.getTopRestaurants(start, end, 5);

    return {
      totalRevenue,
      platformEarnings,
      driverPayouts,
      restaurantPayouts,
      totalOrders: orders.length,
      breakdown: breakdownData,
      topDrivers,
      topRestaurants,
      startDate,
      endDate,
    };
  }

  /**
   * Get detailed driver earnings
   */
  async getDriverEarnings(driverId: string, startDate: string, endDate: string) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const deliveries = await this.prisma.delivery.findMany({
      where: {
        driverId,
        status: DeliveryStatus.DELIVERED,
        deliveredTime: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { deliveredTime: 'asc' },
    });

    const totalEarnings = deliveries.reduce(
      (sum, d) => sum + Number(d.driverEarnings),
      0,
    );

    const averageEarningsPerDelivery =
      deliveries.length > 0 ? totalEarnings / deliveries.length : 0;

    // Generate daily breakdown
    const dailyMap = new Map<string, { earnings: number; deliveries: number }>();

    deliveries.forEach((delivery) => {
      const dateKey = delivery.deliveredTime
        .toISOString()
        .split('T')[0];
      const existing = dailyMap.get(dateKey) || { earnings: 0, deliveries: 0 };
      dailyMap.set(dateKey, {
        earnings: existing.earnings + Number(delivery.driverEarnings),
        deliveries: existing.deliveries + 1,
      });
    });

    const dailyBreakdown = Array.from(dailyMap.entries())
      .map(([date, data]) => ({
        date,
        earnings: data.earnings,
        deliveries: data.deliveries,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      totalEarnings,
      totalDeliveries: deliveries.length,
      averageEarningsPerDelivery,
      rating: Number(driver.rating),
      dailyBreakdown,
    };
  }

  /**
   * Get restaurant earnings for a period
   */
  async getRestaurantEarnings(
    restaurantId: string,
    startDate: string,
    endDate: string,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const orders = await this.prisma.order.findMany({
      where: {
        restaurantId,
        status: { in: ['DELIVERED'] },
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const totalRevenue = orders.reduce(
      (sum, order) =>
        sum +
        (Number(order.subtotal) + Number(order.tax) - Number(order.deliveryFee)),
      0,
    );

    const averageOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    // Generate daily breakdown
    const dailyMap = new Map<string, { revenue: number; orders: number }>();

    orders.forEach((order) => {
      const dateKey = order.createdAt.toISOString().split('T')[0];
      const existing = dailyMap.get(dateKey) || { revenue: 0, orders: 0 };
      const orderRevenue =
        Number(order.subtotal) + Number(order.tax) - Number(order.deliveryFee);
      dailyMap.set(dateKey, {
        revenue: existing.revenue + orderRevenue,
        orders: existing.orders + 1,
      });
    });

    const dailyBreakdown = Array.from(dailyMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders,
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      totalRevenue,
      totalOrders: orders.length,
      averageOrderValue,
      rating: Number(restaurant.rating),
      dailyBreakdown,
    };
  }

  /**
   * Generate income breakdown by period
   */
  private generateIncomeBreakdown(
    orders: any[],
    breakdown: 'daily' | 'weekly' | 'monthly',
  ) {
    const breakdownMap = new Map<
      string,
      {
        revenue: number;
        orders: number;
        platformEarnings: number;
        driverPayouts: number;
      }
    >();

    orders.forEach((order) => {
      let periodKey: string;

      if (breakdown === 'daily') {
        periodKey = order.createdAt.toISOString().split('T')[0];
      } else if (breakdown === 'weekly') {
        const date = new Date(order.createdAt);
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        periodKey = weekStart.toISOString().split('T')[0];
      } else {
        // monthly
        const date = new Date(order.createdAt);
        periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      const existing = breakdownMap.get(periodKey) || {
        revenue: 0,
        orders: 0,
        platformEarnings: 0,
        driverPayouts: 0,
      };

      breakdownMap.set(periodKey, {
        revenue: existing.revenue + Number(order.total),
        orders: existing.orders + 1,
        platformEarnings:
          existing.platformEarnings +
          (order.delivery ? Number(order.delivery.platformFee) : 0),
        driverPayouts:
          existing.driverPayouts +
          (order.delivery ? Number(order.delivery.driverEarnings) : 0),
      });
    });

    return Array.from(breakdownMap.entries())
      .map(([period, data]) => ({
        period,
        revenue: data.revenue,
        orders: data.orders,
        platformEarnings: data.platformEarnings,
        driverPayouts: data.driverPayouts,
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  }

  /**
   * Get top performing drivers
   */
  private async getTopDrivers(start: Date, end: Date, limit: number) {
    const drivers = await this.prisma.driverProfile.findMany({
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
        deliveries: {
          where: {
            status: DeliveryStatus.DELIVERED,
            deliveredTime: {
              gte: start,
              lte: end,
            },
          },
        },
      },
    });

    return drivers
      .map((driver) => ({
        id: driver.id,
        name: `${driver.user.firstName} ${driver.user.lastName}`,
        totalEarnings: driver.deliveries.reduce(
          (sum, d) => sum + Number(d.driverEarnings),
          0,
        ),
        totalDeliveries: driver.deliveries.length,
        rating: Number(driver.rating),
      }))
      .filter((d) => d.totalDeliveries > 0)
      .sort((a, b) => b.totalEarnings - a.totalEarnings)
      .slice(0, limit);
  }

  /**
   * Get top performing restaurants
   */
  private async getTopRestaurants(start: Date, end: Date, limit: number) {
    const restaurants = await this.prisma.restaurant.findMany({
      include: {
        orders: {
          where: {
            status: { in: ['DELIVERED'] },
            createdAt: {
              gte: start,
              lte: end,
            },
          },
        },
      },
    });

    return restaurants
      .map((restaurant) => ({
        id: restaurant.id,
        name: restaurant.name,
        totalRevenue: restaurant.orders.reduce(
          (sum, order) =>
            sum +
            (Number(order.subtotal) +
              Number(order.tax) -
              Number(order.deliveryFee)),
          0,
        ),
        totalOrders: restaurant.orders.length,
        rating: Number(restaurant.rating),
      }))
      .filter((r) => r.totalOrders > 0)
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);
  }
}
