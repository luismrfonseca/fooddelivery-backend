import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderStatus, DeliveryStatus } from '@prisma/client';

export interface OrderStatusUpdate {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  timestamp: Date;
}

export interface DriverLocationUpdate {
  orderId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
}

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Update driver location in database
   */
  async updateDriverLocation(
    driverId: string,
    latitude: number,
    longitude: number,
  ) {
    const driver = await this.prisma.driverProfile.update({
      where: { id: driverId },
      data: {
        currentLatitude: latitude,
        currentLongitude: longitude,
      },
    });

    this.logger.log(`Driver ${driverId} location updated`);
    return driver;
  }

  /**
   * Get active delivery for a driver
   */
  async getActiveDelivery(driverId: string) {
    return this.prisma.delivery.findFirst({
      where: {
        driverId,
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
            restaurant: {
              select: {
                name: true,
                street: true,
                city: true,
                latitude: true,
                longitude: true,
              },
            },
            deliveryAddress: true,
          },
        },
      },
    });
  }

  /**
   * Get order tracking information
   */
  async getOrderTracking(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: {
          select: {
            name: true,
            latitude: true,
            longitude: true,
          },
        },
        deliveryAddress: {
          select: {
            latitude: true,
            longitude: true,
          },
        },
        delivery: {
          include: {
            driver: {
              select: {
                currentLatitude: true,
                currentLongitude: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return null;
    }

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      restaurant: order.restaurant,
      deliveryAddress: order.deliveryAddress,
      driverLocation: order.delivery?.driver
        ? {
            latitude: order.delivery.driver.currentLatitude,
            longitude: order.delivery.driver.currentLongitude,
          }
        : null,
    };
  }
}
