import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from './admin.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('AdminService', () => {
  let service: AdminService;

  const mockPrismaService = {
    order: {
      groupBy: jest.fn(),
      aggregate: jest.fn(),
    },
    user: {
      groupBy: jest.fn(),
      count: jest.fn(),
    },
    restaurant: {
      groupBy: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    driverProfile: {
      groupBy: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    delivery: {
      aggregate: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboardStats', () => {
    it('should return dashboard statistics', async () => {
      // Mock all the parallel queries
      mockPrismaService.order.groupBy.mockResolvedValue([
        { status: 'PENDING', _count: { id: 10 } },
        { status: 'DELIVERED', _count: { id: 50 } },
      ]);
      mockPrismaService.order.aggregate.mockResolvedValue({
        _sum: { total: 1000 },
      });
      mockPrismaService.delivery.aggregate.mockResolvedValue({
        _sum: { platformFee: 100 },
      });
      mockPrismaService.user.groupBy.mockResolvedValue([
        { role: 'CUSTOMER', _count: { id: 100 } },
        { role: 'ADMIN', _count: { id: 5 } },
      ]);
      mockPrismaService.user.count.mockResolvedValue(20);
      mockPrismaService.restaurant.groupBy.mockResolvedValue([
        { isActive: true, _count: { id: 20 } },
        { isActive: false, _count: { id: 5 } },
      ]);
      mockPrismaService.driverProfile.groupBy.mockResolvedValue([
        { status: 'AVAILABLE', isVerified: true, _count: { id: 10 } },
        { status: 'BUSY', isVerified: true, _count: { id: 5 } },
        { status: 'OFFLINE', isVerified: false, _count: { id: 3 } },
      ]);

      const result = await service.getDashboardStats();

      expect(result).toHaveProperty('orders');
      expect(result).toHaveProperty('revenue');
      expect(result).toHaveProperty('users');
      expect(result).toHaveProperty('restaurants');
      expect(result).toHaveProperty('drivers');
    });
  });

  describe('approveRestaurant', () => {
    it('should approve a restaurant', async () => {
      const restaurantId = 'restaurant-1';
      const mockRestaurant = {
        id: restaurantId,
        name: 'Test Restaurant',
        isActive: false,
        owner: { id: 'owner-1', email: 'owner@test.com' },
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockPrismaService.restaurant.update.mockResolvedValue({
        ...mockRestaurant,
        isActive: true,
      });

      const result = await service.approveRestaurant(restaurantId);

      expect(result.message).toBe('Restaurant approved successfully');
      expect(result.restaurant.isActive).toBe(true);
    });

    it('should throw NotFoundException if restaurant not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.approveRestaurant('nonexistent-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if already approved', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        isActive: true,
      });

      await expect(service.approveRestaurant('restaurant-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('rejectRestaurant', () => {
    it('should reject a restaurant', async () => {
      const restaurantId = 'restaurant-1';
      const mockRestaurant = {
        id: restaurantId,
        name: 'Test Restaurant',
        isActive: false,
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockPrismaService.restaurant.update.mockResolvedValue(mockRestaurant);

      const result = await service.rejectRestaurant(
        restaurantId,
        'Incomplete docs',
      );

      expect(result.message).toBe('Restaurant rejected');
    });

    it('should throw NotFoundException if restaurant not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.rejectRestaurant('nonexistent-id', 'reason'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('approveDriver', () => {
    it('should approve a driver', async () => {
      const driverId = 'driver-1';
      const mockDriver = {
        id: driverId,
        isVerified: false,
        user: { id: 'user-1', firstName: 'John', lastName: 'Doe' },
      };

      mockPrismaService.driverProfile.findUnique.mockResolvedValue(mockDriver);
      mockPrismaService.driverProfile.update.mockResolvedValue({
        ...mockDriver,
        isVerified: true,
      });

      const result = await service.approveDriver(driverId);

      expect(result.message).toBe('Driver approved successfully');
      expect(result.driver.isVerified).toBe(true);
    });

    it('should throw NotFoundException if driver not found', async () => {
      mockPrismaService.driverProfile.findUnique.mockResolvedValue(null);

      await expect(service.approveDriver('nonexistent-id')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if already verified', async () => {
      mockPrismaService.driverProfile.findUnique.mockResolvedValue({
        id: 'driver-1',
        isVerified: true,
        user: { firstName: 'John', lastName: 'Doe' },
      });

      await expect(service.approveDriver('driver-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('rejectDriver', () => {
    it('should reject a driver', async () => {
      const driverId = 'driver-1';
      const mockDriver = {
        id: driverId,
        isVerified: false,
        user: { id: 'user-1', firstName: 'John', lastName: 'Doe' },
      };

      mockPrismaService.driverProfile.findUnique.mockResolvedValue(mockDriver);
      mockPrismaService.driverProfile.update.mockResolvedValue(mockDriver);

      const result = await service.rejectDriver(driverId, 'Invalid license');

      expect(result.message).toBe('Driver rejected');
    });

    it('should throw NotFoundException if driver not found', async () => {
      mockPrismaService.driverProfile.findUnique.mockResolvedValue(null);

      await expect(
        service.rejectDriver('nonexistent-id', 'reason'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending restaurants and drivers', async () => {
      mockPrismaService.restaurant.findMany.mockResolvedValue([
        { id: 'r1', name: 'Restaurant 1', isActive: false },
      ]);
      mockPrismaService.driverProfile.findMany.mockResolvedValue([
        { id: 'd1', isVerified: false, user: { firstName: 'John' } },
      ]);

      const result = await service.getPendingApprovals();

      expect(result.restaurants).toHaveLength(1);
      expect(result.drivers).toHaveLength(1);
    });
  });
});
