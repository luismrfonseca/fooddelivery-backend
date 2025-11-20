import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { PrismaService } from '../../prisma/prisma.service';
import { OrderType, OrderStatus, UserRole } from '@prisma/client';

describe('OrdersService', () => {
  let service: OrdersService;

  const mockPrismaService = {
    order: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    restaurant: {
      findUnique: jest.fn(),
    },
    address: {
      findFirst: jest.fn(),
    },
    menuItem: {
      findMany: jest.fn(),
    },
    driverProfile: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    delivery: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createOrderDto = {
      restaurantId: 'restaurant-1',
      addressId: 'address-1',
      type: OrderType.IMMEDIATE,
      items: [{ menuItemId: 'item-1', quantity: 2 }],
    };

    it('should create an order successfully', async () => {
      const mockRestaurant = { id: 'restaurant-1', isActive: true };
      const mockAddress = { id: 'address-1', userId: 'user-1' };
      const mockMenuItem = {
        id: 'item-1',
        price: 10.0,
        isAvailable: true,
        category: { restaurantId: 'restaurant-1' },
      };
      const mockOrder = {
        id: 'order-1',
        orderNumber: 'ORD202311190001',
        userId: 'user-1',
        status: OrderStatus.PENDING,
        total: 25.59,
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockPrismaService.address.findFirst.mockResolvedValue(mockAddress);
      mockPrismaService.menuItem.findMany.mockResolvedValue([mockMenuItem]);
      mockPrismaService.order.count.mockResolvedValue(0);
      mockPrismaService.order.create.mockResolvedValue(mockOrder);

      const result = await service.create('user-1', createOrderDto);

      expect(result).toHaveProperty('orderNumber');
      expect(mockPrismaService.order.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if restaurant not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.create('user-1', createOrderDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if address not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        isActive: true,
      });
      mockPrismaService.address.findFirst.mockResolvedValue(null);

      await expect(service.create('user-1', createOrderDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException for preorder without scheduledFor', async () => {
      const preorderDto = {
        ...createOrderDto,
        type: OrderType.PREORDER,
      };

      await expect(service.create('user-1', preorderDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if menu items not available', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        isActive: true,
      });
      mockPrismaService.address.findFirst.mockResolvedValue({
        id: 'address-1',
        userId: 'user-1',
      });
      mockPrismaService.menuItem.findMany.mockResolvedValue([]);

      await expect(service.create('user-1', createOrderDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated orders', async () => {
      const mockOrders = [
        { id: 'order-1', status: OrderStatus.PENDING },
        { id: 'order-2', status: OrderStatus.DELIVERED },
      ];

      mockPrismaService.order.findMany.mockResolvedValue(mockOrders);
      mockPrismaService.order.count.mockResolvedValue(2);

      const result = await service.findAll('user-1', { page: 1, limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });

    it('should filter by status', async () => {
      mockPrismaService.order.findMany.mockResolvedValue([]);
      mockPrismaService.order.count.mockResolvedValue(0);

      await service.findAll('user-1', {
        status: OrderStatus.PENDING,
        page: 1,
        limit: 10,
      });

      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: OrderStatus.PENDING,
          }) as object,
        }) as object,
      );
    });
  });

  describe('findOne', () => {
    const mockOrder = {
      id: 'order-1',
      userId: 'user-1',
      restaurant: { ownerId: 'owner-1' },
      items: [],
      deliveryAddress: {},
      delivery: null,
      user: { id: 'user-1', firstName: 'John' },
    };

    it('should return order for owner', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      const result = await service.findOne(
        'order-1',
        'user-1',
        UserRole.CUSTOMER,
      );

      expect(result).toHaveProperty('id', 'order-1');
    });

    it('should return order for admin', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      const result = await service.findOne(
        'order-1',
        'admin-1',
        UserRole.ADMIN,
      );

      expect(result).toHaveProperty('id', 'order-1');
    });

    it('should return order for restaurant owner', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      const result = await service.findOne(
        'order-1',
        'owner-1',
        UserRole.RESTAURANT_OWNER,
      );

      expect(result).toHaveProperty('id', 'order-1');
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(
        service.findOne('nonexistent', 'user-1', UserRole.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.findOne('order-1', 'other-user', UserRole.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('updateStatus', () => {
    const mockOrder = {
      id: 'order-1',
      userId: 'user-1',
      status: OrderStatus.PENDING,
      restaurant: { ownerId: 'owner-1' },
    };

    it('should update order status', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.order.update.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.CONFIRMED,
      });

      const result = await service.updateStatus(
        'order-1',
        'owner-1',
        UserRole.RESTAURANT_OWNER,
        { status: OrderStatus.CONFIRMED },
      );

      expect(result.status).toBe(OrderStatus.CONFIRMED);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus(
          'nonexistent',
          'owner-1',
          UserRole.RESTAURANT_OWNER,
          {
            status: OrderStatus.CONFIRMED,
          },
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.updateStatus('order-1', 'user-1', UserRole.CUSTOMER, {
          status: OrderStatus.CONFIRMED,
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException for invalid status transition', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      await expect(
        service.updateStatus('order-1', 'owner-1', UserRole.RESTAURANT_OWNER, {
          status: OrderStatus.DELIVERED,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancelOrder', () => {
    it('should cancel a pending order', async () => {
      const mockOrder = {
        id: 'order-1',
        userId: 'user-1',
        status: OrderStatus.PENDING,
      };

      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);
      mockPrismaService.order.update.mockResolvedValue({
        ...mockOrder,
        status: OrderStatus.CANCELLED,
      });

      const result = await service.cancelOrder('order-1', 'user-1');

      expect(result.status).toBe(OrderStatus.CANCELLED);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(
        service.cancelOrder('nonexistent', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for wrong user', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue({
        id: 'order-1',
        userId: 'other-user',
        status: OrderStatus.PENDING,
      });

      await expect(service.cancelOrder('order-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException for non-cancellable order', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue({
        id: 'order-1',
        userId: 'user-1',
        status: OrderStatus.OUT_FOR_DELIVERY,
      });

      await expect(service.cancelOrder('order-1', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('trackOrder', () => {
    it('should return tracking info', async () => {
      const mockOrder = {
        id: 'order-1',
        orderNumber: 'ORD202311190001',
        userId: 'user-1',
        status: OrderStatus.OUT_FOR_DELIVERY,
        restaurant: { id: 'restaurant-1', name: 'Test Restaurant' },
        deliveryAddress: { street: '123 Main St' },
        delivery: {
          status: 'IN_TRANSIT',
          estimatedTime: 30,
          driver: {
            id: 'driver-1',
            user: { firstName: 'John', lastName: 'Doe', phone: '+1234567890' },
            currentLatitude: 40.7128,
            currentLongitude: -74.006,
            vehicleType: 'CAR',
            vehiclePlate: 'ABC123',
            rating: 4.5,
          },
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.order.findUnique.mockResolvedValue(mockOrder);

      const result = await service.trackOrder('order-1', 'user-1');

      expect(result).toHaveProperty('orderId', 'order-1');
      expect(result).toHaveProperty('status', OrderStatus.OUT_FOR_DELIVERY);
      expect(result).toHaveProperty('statusHistory');
      expect(result).toHaveProperty('driver');
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue(null);

      await expect(service.trackOrder('nonexistent', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException for wrong user', async () => {
      mockPrismaService.order.findUnique.mockResolvedValue({
        id: 'order-1',
        userId: 'other-user',
      });

      await expect(service.trackOrder('order-1', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders for admin', async () => {
      const mockOrders = [
        { id: 'order-1', status: OrderStatus.PENDING },
        { id: 'order-2', status: OrderStatus.DELIVERED },
      ];

      mockPrismaService.order.findMany.mockResolvedValue(mockOrders);
      mockPrismaService.order.count.mockResolvedValue(2);

      const result = await service.getAllOrders({ page: 1, limit: 20 });

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });

  describe('getPreorders', () => {
    it('should return preorders for a specific date', async () => {
      const mockPreorders = [
        {
          id: 'order-1',
          type: OrderType.PREORDER,
          scheduledFor: new Date('2023-11-20T18:00:00Z'),
        },
      ];

      mockPrismaService.order.findMany.mockResolvedValue(mockPreorders);

      const result = await service.getPreorders('2023-11-20');

      expect(result).toHaveLength(1);
      expect(mockPrismaService.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            type: OrderType.PREORDER,
          }) as object,
        }) as object,
      );
    });
  });
});
