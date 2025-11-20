import { Test, TestingModule } from '@nestjs/testing';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { CreateOrderDto, UpdateOrderStatusDto, OrderQueryDto } from './dto';
import { UserRole, OrderStatus, OrderType } from '@prisma/client';

describe('OrdersController', () => {
  let controller: OrdersController;

  const mockOrdersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    getAllOrders: jest.fn(),
    getPreorders: jest.fn(),
    getRestaurantOrders: jest.fn(),
    findOne: jest.fn(),
    trackOrder: jest.fn(),
    updateStatus: jest.fn(),
    cancelOrder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: OrdersService,
          useValue: mockOrdersService,
        },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new order', async () => {
      const userId = 'user-1';
      const createOrderDto: CreateOrderDto = {
        restaurantId: 'restaurant-1',
        addressId: 'address-1',
        type: OrderType.IMMEDIATE,
        items: [{ menuItemId: 'item-1', quantity: 2 }],
      };

      const mockOrder = {
        id: 'order-1',
        userId,
        ...createOrderDto,
        status: OrderStatus.PENDING,
        total: 25.99,
      };

      mockOrdersService.create.mockResolvedValue(mockOrder);

      const result = await controller.create(userId, createOrderDto);

      expect(result).toEqual(mockOrder);
      expect(mockOrdersService.create).toHaveBeenCalledWith(
        userId,
        createOrderDto,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated orders for user', async () => {
      const userId = 'user-1';
      const query: OrderQueryDto = { page: 1, limit: 10 };

      const mockResponse = {
        data: [
          { id: 'order-1', userId, status: OrderStatus.PENDING },
          { id: 'order-2', userId, status: OrderStatus.DELIVERED },
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      mockOrdersService.findAll.mockResolvedValue(mockResponse);

      const result = await controller.findAll(userId, query);

      expect(result).toEqual(mockResponse);
      expect(mockOrdersService.findAll).toHaveBeenCalledWith(userId, query);
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders for admin', async () => {
      const query: OrderQueryDto = { page: 1, limit: 20 };

      const mockResponse = {
        data: [
          { id: 'order-1', status: OrderStatus.PENDING },
          { id: 'order-2', status: OrderStatus.DELIVERED },
        ],
        total: 100,
        page: 1,
        limit: 20,
        totalPages: 5,
      };

      mockOrdersService.getAllOrders.mockResolvedValue(mockResponse);

      const result = await controller.getAllOrders(query);

      expect(result).toEqual(mockResponse);
      expect(mockOrdersService.getAllOrders).toHaveBeenCalledWith(query);
    });
  });

  describe('findOne', () => {
    it('should return order by id', async () => {
      const orderId = 'order-1';
      const userId = 'user-1';
      const userRole = UserRole.CUSTOMER;

      const mockOrder = {
        id: orderId,
        userId,
        status: OrderStatus.PENDING,
        total: 25.99,
      };

      mockOrdersService.findOne.mockResolvedValue(mockOrder);

      const result = await controller.findOne(orderId, userId, userRole);

      expect(result).toEqual(mockOrder);
      expect(mockOrdersService.findOne).toHaveBeenCalledWith(
        orderId,
        userId,
        userRole,
      );
    });
  });

  describe('trackOrder', () => {
    it('should return order tracking info', async () => {
      const orderId = 'order-1';
      const userId = 'user-1';

      const mockTrackingInfo = {
        orderId,
        orderNumber: 'ORD202511190001',
        status: OrderStatus.OUT_FOR_DELIVERY,
        statusHistory: [
          {
            status: OrderStatus.PENDING,
            label: 'Order Placed',
            completed: true,
            current: false,
          },
          {
            status: OrderStatus.CONFIRMED,
            label: 'Confirmed',
            completed: true,
            current: false,
          },
          {
            status: OrderStatus.PREPARING,
            label: 'Preparing',
            completed: true,
            current: false,
          },
          {
            status: OrderStatus.OUT_FOR_DELIVERY,
            label: 'Out for Delivery',
            completed: true,
            current: true,
          },
        ],
        driver: {
          id: 'driver-1',
          name: 'John Driver',
          phone: '+1234567890',
        },
        estimatedDeliveryTime: new Date().toISOString(),
      };

      mockOrdersService.trackOrder.mockResolvedValue(mockTrackingInfo);

      const result = await controller.trackOrder(orderId, userId);

      expect(result).toEqual(mockTrackingInfo);
      expect(mockOrdersService.trackOrder).toHaveBeenCalledWith(
        orderId,
        userId,
      );
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      const orderId = 'order-1';
      const userId = 'user-1';
      const userRole = UserRole.RESTAURANT_OWNER;
      const updateStatusDto: UpdateOrderStatusDto = {
        status: OrderStatus.CONFIRMED,
      };

      const mockOrder = {
        id: orderId,
        status: OrderStatus.CONFIRMED,
      };

      mockOrdersService.updateStatus.mockResolvedValue(mockOrder);

      const result = await controller.updateStatus(
        orderId,
        userId,
        userRole,
        updateStatusDto,
      );

      expect(result).toEqual(mockOrder);
      expect(mockOrdersService.updateStatus).toHaveBeenCalledWith(
        orderId,
        userId,
        userRole,
        updateStatusDto,
      );
    });
  });

  describe('cancelOrder', () => {
    it('should cancel an order', async () => {
      const orderId = 'order-1';
      const userId = 'user-1';

      const mockResponse = {
        id: orderId,
        status: OrderStatus.CANCELLED,
      };

      mockOrdersService.cancelOrder.mockResolvedValue(mockResponse);

      const result = await controller.cancelOrder(orderId, userId);

      expect(result).toEqual(mockResponse);
      expect(mockOrdersService.cancelOrder).toHaveBeenCalledWith(
        orderId,
        userId,
      );
    });
  });
});
