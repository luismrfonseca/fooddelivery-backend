import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto, UpdateOrderStatusDto, OrderQueryDto } from './dto';
import {
  OrderType,
  OrderStatus,
  ServiceType,
  UserRole,
  DriverStatus,
  DeliveryStatus,
} from '@prisma/client';
import { TrackingGateway } from '../tracking/tracking.gateway';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  private readonly TAX_RATE = 0.08; // 8% tax
  private readonly DELIVERY_FEE = 4.99;
  private readonly DRIVER_COMMISSION_RATE = 0.8; // 80% of delivery fee
  private readonly PLATFORM_COMMISSION_RATE = 0.2; // 20% of delivery fee
  private readonly DEFAULT_ESTIMATED_TIME = 30; // minutes

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => TrackingGateway))
    private trackingGateway: TrackingGateway,
  ) {}

  async create(userId: string, createOrderDto: CreateOrderDto) {
    const {
      restaurantId,
      addressId,
      type,
      scheduledFor,
      items,
      specialInstructions,
      serviceType,
      tableNumber,
    } = createOrderDto;

    // Validate service type requirements
    if (serviceType === ServiceType.DINE_IN && !tableNumber) {
      throw new BadRequestException(
        'Table number is required for dine-in orders',
      );
    }

    // Validate preorder
    if (type === OrderType.PREORDER) {
      if (!scheduledFor) {
        throw new BadRequestException('scheduledFor is required for preorders');
      }

      const scheduledDate = new Date(scheduledFor);
      const now = new Date();
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 7);

      if (scheduledDate <= now) {
        throw new BadRequestException('Scheduled time must be in the future');
      }

      if (scheduledDate > maxDate) {
        throw new BadRequestException(
          'Cannot schedule orders more than 7 days in advance',
        );
      }
    }

    // Verify restaurant exists and is active
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant || !restaurant.isActive) {
      throw new NotFoundException('Restaurant not found or inactive');
    }

    // Verify address belongs to user
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // Fetch menu items and calculate prices
    const menuItemIds = items.map((item) => item.menuItemId);
    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        id: { in: menuItemIds },
        isAvailable: true,
        category: {
          restaurantId,
        },
      },
    });

    if (menuItems.length !== items.length) {
      throw new BadRequestException('Some menu items are not available');
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = items.map((item) => {
      const menuItem = menuItems.find((mi) => mi.id === item.menuItemId);
      if (!menuItem) {
        throw new BadRequestException(`Menu item ${item.menuItemId} not found`);
      }
      const unitPrice = Number(menuItem.price);
      const totalPrice = unitPrice * item.quantity;
      subtotal += totalPrice;

      return {
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
        notes: item.notes,
      };
    });

    // Calculate delivery fee based on service type
    const deliveryFee =
      serviceType === ServiceType.DELIVERY ? this.DELIVERY_FEE : 0;

    const tax = subtotal * this.TAX_RATE;
    const total = subtotal + tax + deliveryFee;

    // Generate order number
    const orderNumber = await this.generateOrderNumber();

    // Create order with items
    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        userId,
        restaurantId,
        addressId,
        type,
        serviceType,
        tableNumber,
        status: OrderStatus.PENDING,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        subtotal,
        deliveryFee,
        tax,
        total,
        specialInstructions,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        restaurant: {
          select: {
            id: true,
            name: true,
            phone: true,
            street: true,
            city: true,
          },
        },
        deliveryAddress: true,
      },
    });

    this.logger.log(`Order created: ${order.orderNumber} for user ${userId}`);

    return order;
  }

  async findAll(userId: string, query: OrderQueryDto) {
    const { status, type, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: { userId: string; status?: OrderStatus; type?: OrderType } = {
      userId,
    };

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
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
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(orderId: string, userId: string, userRole: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        restaurant: true,
        deliveryAddress: true,
        delivery: {
          include: {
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
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check authorization
    if (
      userRole !== UserRole.ADMIN &&
      order.userId !== userId &&
      order.restaurant.ownerId !== userId
    ) {
      throw new ForbiddenException('Not authorized to view this order');
    }

    return order;
  }

  async updateStatus(
    orderId: string,
    userId: string,
    userRole: UserRole,
    updateStatusDto: UpdateOrderStatusDto,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { restaurant: true },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Check authorization (admin, restaurant owner, or driver can update)
    if (
      userRole !== UserRole.ADMIN &&
      order.restaurant.ownerId !== userId &&
      userRole !== UserRole.DRIVER
    ) {
      throw new ForbiddenException('Not authorized to update this order');
    }

    // Validate status transition
    this.validateStatusTransition(order.status, updateStatusDto.status);

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: updateStatusDto.status },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        restaurant: true,
        deliveryAddress: true,
        delivery: {
          include: {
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
        },
      },
    });

    this.logger.log(
      `Order ${order.orderNumber} status updated: ${order.status} -> ${updateStatusDto.status}`,
    );

    // Broadcast status update via WebSocket
    this.trackingGateway.broadcastOrderStatusUpdate(
      orderId,
      order.orderNumber,
      updateStatusDto.status,
    );

    // Automatically assign a driver when order is ready for pickup (only for delivery orders)
    if (
      updateStatusDto.status === OrderStatus.READY_FOR_PICKUP &&
      order.serviceType === ServiceType.DELIVERY
    ) {
      const assignmentResult = await this.autoAssignDriver(orderId);
      if (assignmentResult) {
        // Re-fetch order with delivery info
        const orderWithDelivery = await this.prisma.order.findUnique({
          where: { id: orderId },
          include: {
            items: {
              include: {
                menuItem: true,
              },
            },
            restaurant: true,
            deliveryAddress: true,
            delivery: {
              include: {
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
            },
          },
        });
        return orderWithDelivery;
      }
    }

    return updatedOrder;
  }

  /**
   * Automatically assign an available driver to the order
   * Finds the nearest available driver or one with highest rating
   */
  private async autoAssignDriver(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: true,
        delivery: true,
      },
    });

    if (!order) {
      return null;
    }

    // Check if already assigned
    if (order.delivery) {
      this.logger.log(
        `Order ${order.orderNumber} already has a delivery assigned`,
      );
      return null;
    }

    // Find available verified driver
    // Prioritize by rating, could add distance calculation in production
    const availableDriver = await this.prisma.driverProfile.findFirst({
      where: {
        status: DriverStatus.AVAILABLE,
        isVerified: true,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: [{ rating: 'desc' }, { totalDeliveries: 'desc' }],
    });

    if (!availableDriver) {
      this.logger.warn(`No available drivers for order ${order.orderNumber}`);
      return null;
    }

    // Calculate earnings
    const deliveryFee = Number(order.deliveryFee);
    const driverEarnings = deliveryFee * this.DRIVER_COMMISSION_RATE;
    const platformFee = deliveryFee * this.PLATFORM_COMMISSION_RATE;

    // Calculate estimated time based on distance (simplified)
    // In production, use actual distance calculation
    const estimatedTime = this.DEFAULT_ESTIMATED_TIME;

    // Create delivery and update driver status
    const [delivery] = await this.prisma.$transaction([
      this.prisma.delivery.create({
        data: {
          orderId,
          driverId: availableDriver.id,
          estimatedTime,
          driverEarnings,
          platformFee,
          status: DeliveryStatus.ASSIGNED,
        },
      }),
      this.prisma.driverProfile.update({
        where: { id: availableDriver.id },
        data: { status: DriverStatus.BUSY },
      }),
    ]);

    this.logger.log(
      `Auto-assigned driver ${availableDriver.id} to order ${order.orderNumber}`,
    );

    // Broadcast driver assignment via WebSocket
    this.trackingGateway.broadcastDeliveryAssignment(
      orderId,
      availableDriver.id,
      `${availableDriver.user.firstName} ${availableDriver.user.lastName}`,
    );

    return delivery;
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== userId) {
      throw new ForbiddenException('Not authorized to cancel this order');
    }

    // Can only cancel pending or confirmed orders
    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new BadRequestException('Order cannot be cancelled at this stage');
    }

    const cancelledOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.CANCELLED },
    });

    this.logger.log(`Order ${order.orderNumber} cancelled by user ${userId}`);

    return cancelledOrder;
  }

  // Restaurant orders
  async getRestaurantOrders(
    restaurantId: string,
    userId: string,
    userRole: UserRole,
    query: OrderQueryDto,
  ) {
    // Verify ownership
    if (userRole !== UserRole.ADMIN) {
      const restaurant = await this.prisma.restaurant.findUnique({
        where: { id: restaurantId },
      });

      if (!restaurant || restaurant.ownerId !== userId) {
        throw new ForbiddenException('Not authorized');
      }
    }

    const { status, type, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: {
      restaurantId: string;
      status?: OrderStatus;
      type?: OrderType;
    } = { restaurantId };

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        include: {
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
          deliveryAddress: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Admin: Get all orders
  async getAllOrders(query: OrderQueryDto) {
    const { status, type, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: { status?: OrderStatus; type?: OrderType } = {};

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          restaurant: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Get preorders for a specific date
  async getPreorders(date: string) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return this.prisma.order.findMany({
      where: {
        type: OrderType.PREORDER,
        scheduledFor: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        restaurant: true,
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        deliveryAddress: true,
      },
      orderBy: { scheduledFor: 'asc' },
    });
  }

  /**
   * Track order status for customer
   * Returns order status, driver info, and estimated delivery time
   */
  async trackOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            phone: true,
            street: true,
            city: true,
            latitude: true,
            longitude: true,
          },
        },
        deliveryAddress: true,
        delivery: {
          include: {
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
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Only the order owner can track their order
    if (order.userId !== userId) {
      throw new ForbiddenException('Not authorized to track this order');
    }

    // Calculate estimated delivery time
    let estimatedDeliveryTime: Date | null = null;
    if (order.delivery && order.delivery.estimatedTime) {
      if (order.status === OrderStatus.READY_FOR_PICKUP) {
        // Estimate from now
        estimatedDeliveryTime = new Date();
        estimatedDeliveryTime.setMinutes(
          estimatedDeliveryTime.getMinutes() + order.delivery.estimatedTime,
        );
      } else if (order.delivery.pickupTime) {
        // Estimate from pickup time
        estimatedDeliveryTime = new Date(order.delivery.pickupTime);
        estimatedDeliveryTime.setMinutes(
          estimatedDeliveryTime.getMinutes() + order.delivery.estimatedTime,
        );
      }
    }

    // Build tracking response
    const tracking = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      statusHistory: this.getStatusProgress(order.status),
      restaurant: order.restaurant,
      deliveryAddress: order.deliveryAddress,
      driver: order.delivery
        ? {
            id: order.delivery.driver.id,
            name: `${order.delivery.driver.user.firstName} ${order.delivery.driver.user.lastName}`,
            phone: order.delivery.driver.user.phone,
            currentLocation: order.delivery.driver.currentLatitude
              ? {
                  latitude: order.delivery.driver.currentLatitude,
                  longitude: order.delivery.driver.currentLongitude,
                }
              : null,
            vehicleType: order.delivery.driver.vehicleType,
            vehiclePlate: order.delivery.driver.vehiclePlate,
            rating: order.delivery.driver.rating,
          }
        : null,
      delivery: order.delivery
        ? {
            status: order.delivery.status,
            estimatedTime: order.delivery.estimatedTime,
            pickupTime: order.delivery.pickupTime,
            deliveredTime: order.delivery.deliveredTime,
          }
        : null,
      estimatedDeliveryTime,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };

    return tracking;
  }

  /**
   * Get status progress for UI display
   */
  private getStatusProgress(currentStatus: OrderStatus) {
    const statusFlow = [
      { status: OrderStatus.PENDING, label: 'Order Placed', completed: false },
      {
        status: OrderStatus.CONFIRMED,
        label: 'Restaurant Confirmed',
        completed: false,
      },
      { status: OrderStatus.PREPARING, label: 'Preparing', completed: false },
      {
        status: OrderStatus.READY_FOR_PICKUP,
        label: 'Ready for Pickup',
        completed: false,
      },
      {
        status: OrderStatus.OUT_FOR_DELIVERY,
        label: 'Out for Delivery',
        completed: false,
      },
      { status: OrderStatus.DELIVERED, label: 'Delivered', completed: false },
    ];

    let foundCurrent = false;
    return statusFlow.map((step) => {
      if (step.status === currentStatus) {
        foundCurrent = true;
        return { ...step, completed: true, current: true };
      }
      if (!foundCurrent) {
        return { ...step, completed: true, current: false };
      }
      return { ...step, current: false };
    });
  }

  private async generateOrderNumber(): Promise<string> {
    const date = new Date();
    const prefix = `ORD${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;

    const count = await this.prisma.order.count({
      where: {
        orderNumber: {
          startsWith: prefix,
        },
      },
    });

    return `${prefix}${String(count + 1).padStart(4, '0')}`;
  }

  private validateStatusTransition(
    currentStatus: OrderStatus,
    newStatus: OrderStatus,
  ) {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
      [OrderStatus.PREPARING]: [OrderStatus.READY_FOR_PICKUP],
      [OrderStatus.READY_FOR_PICKUP]: [OrderStatus.OUT_FOR_DELIVERY],
      [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED],
      [OrderStatus.DELIVERED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }
}
