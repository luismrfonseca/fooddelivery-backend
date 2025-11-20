import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AssignDeliveryDto,
  UpdateDeliveryStatusDto,
  DeliveryQueryDto,
} from './dto';
import { DeliveryStatus, OrderStatus, DriverStatus } from '@prisma/client';

@Injectable()
export class DeliveriesService {
  private readonly DRIVER_COMMISSION_RATE = 0.8; // 80% of delivery fee
  private readonly PLATFORM_COMMISSION_RATE = 0.2; // 20% of delivery fee

  constructor(private prisma: PrismaService) {}

  async assignDelivery(assignDeliveryDto: AssignDeliveryDto) {
    const { orderId, driverId, estimatedTime } = assignDeliveryDto;

    // Check if order exists and is ready for pickup
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.READY_FOR_PICKUP) {
      throw new BadRequestException('Order is not ready for pickup');
    }

    // Check if delivery already exists
    const existingDelivery = await this.prisma.delivery.findUnique({
      where: { orderId },
    });

    if (existingDelivery) {
      throw new BadRequestException('Delivery already assigned for this order');
    }

    // Check if driver exists and is available
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (!driver.isVerified) {
      throw new BadRequestException('Driver is not verified');
    }

    if (driver.status !== DriverStatus.AVAILABLE) {
      throw new BadRequestException('Driver is not available');
    }

    // Calculate earnings
    const deliveryFee = Number(order.deliveryFee);
    const driverEarnings = deliveryFee * this.DRIVER_COMMISSION_RATE;
    const platformFee = deliveryFee * this.PLATFORM_COMMISSION_RATE;

    // Create delivery and update order status
    const [delivery] = await this.prisma.$transaction([
      this.prisma.delivery.create({
        data: {
          orderId,
          driverId,
          estimatedTime: estimatedTime || 30,
          driverEarnings,
          platformFee,
        },
        include: {
          order: {
            include: {
              restaurant: true,
              deliveryAddress: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.OUT_FOR_DELIVERY },
      }),
      this.prisma.driverProfile.update({
        where: { id: driverId },
        data: { status: DriverStatus.BUSY },
      }),
    ]);

    return delivery;
  }

  async updateStatus(
    deliveryId: string,
    userId: string,
    updateStatusDto: UpdateDeliveryStatusDto,
  ) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: {
        driver: true,
        order: true,
      },
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    // Check if user is the assigned driver
    if (delivery.driver.userId !== userId) {
      throw new ForbiddenException('Not authorized to update this delivery');
    }

    const updateData: {
      status: DeliveryStatus;
      pickupTime?: Date;
      deliveredTime?: Date;
    } = {
      status: updateStatusDto.status,
    };

    // Set timestamps based on status
    if (updateStatusDto.status === DeliveryStatus.PICKED_UP) {
      updateData.pickupTime = new Date();
    }

    if (updateStatusDto.status === DeliveryStatus.DELIVERED) {
      updateData.deliveredTime = new Date();

      // Update order status to delivered
      await this.prisma.order.update({
        where: { id: delivery.orderId },
        data: { status: OrderStatus.DELIVERED },
      });

      // Update driver stats and set to available
      await this.prisma.driverProfile.update({
        where: { id: delivery.driverId },
        data: {
          status: DriverStatus.AVAILABLE,
          totalDeliveries: { increment: 1 },
        },
      });
    }

    return this.prisma.delivery.update({
      where: { id: deliveryId },
      data: updateData,
      include: {
        order: {
          include: {
            restaurant: true,
            deliveryAddress: true,
          },
        },
      },
    });
  }

  async getDriverDeliveries(userId: string, query: DeliveryQueryDto) {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const driver = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new NotFoundException('Driver profile not found');
    }

    const where: { driverId: string; status?: DeliveryStatus } = {
      driverId: driver.id,
    };

    if (status) {
      where.status = status;
    }

    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        skip,
        take: limit,
        include: {
          order: {
            include: {
              restaurant: {
                select: {
                  id: true,
                  name: true,
                  street: true,
                  city: true,
                },
              },
              deliveryAddress: true,
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.delivery.count({ where }),
    ]);

    return {
      data: deliveries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCurrentDelivery(userId: string) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new NotFoundException('Driver profile not found');
    }

    return this.prisma.delivery.findFirst({
      where: {
        driverId: driver.id,
        status: {
          in: [
            DeliveryStatus.ASSIGNED,
            DeliveryStatus.PICKED_UP,
            DeliveryStatus.IN_TRANSIT,
          ],
        },
      },
      include: {
        order: {
          include: {
            restaurant: true,
            deliveryAddress: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
              },
            },
            items: {
              include: {
                menuItem: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  // Admin methods
  async findAll(query: DeliveryQueryDto) {
    const { status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: { status?: DeliveryStatus } = {};

    if (status) {
      where.status = status;
    }

    const [deliveries, total] = await Promise.all([
      this.prisma.delivery.findMany({
        where,
        skip,
        take: limit,
        include: {
          order: {
            select: {
              orderNumber: true,
              total: true,
              status: true,
            },
          },
          driver: {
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
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.delivery.count({ where }),
    ]);

    return {
      data: deliveries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: {
        order: {
          include: {
            restaurant: true,
            deliveryAddress: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
              },
            },
            items: {
              include: {
                menuItem: true,
              },
            },
          },
        },
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!delivery) {
      throw new NotFoundException('Delivery not found');
    }

    return delivery;
  }
}
