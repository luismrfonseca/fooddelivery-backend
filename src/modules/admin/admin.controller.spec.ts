import { Test, TestingModule } from '@nestjs/testing';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminStatsResponseDto } from './dto';

describe('AdminController', () => {
  let controller: AdminController;

  const mockAdminService = {
    getDashboardStats: jest.fn(),
    getPendingApprovals: jest.fn(),
    approveRestaurant: jest.fn(),
    rejectRestaurant: jest.fn(),
    approveDriver: jest.fn(),
    rejectDriver: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
      ],
    }).compile();

    controller = module.get<AdminController>(AdminController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getDashboardStats', () => {
    it('should return dashboard statistics', async () => {
      const mockStats: AdminStatsResponseDto = {
        orders: {
          total: 100,
          pending: 10,
          inProgress: 20,
          delivered: 60,
          cancelled: 10,
        },
        revenue: {
          totalRevenue: 15000,
          todayRevenue: 500,
          weekRevenue: 3500,
          monthRevenue: 12000,
          platformFees: 1500,
        },
        users: {
          totalUsers: 500,
          customers: 400,
          restaurantOwners: 50,
          drivers: 45,
          admins: 5,
          newUsersThisMonth: 30,
        },
        restaurants: {
          total: 50,
          active: 45,
          pendingApproval: 5,
        },
        drivers: {
          total: 45,
          available: 20,
          busy: 15,
          offline: 10,
          pendingVerification: 3,
        },
      };

      mockAdminService.getDashboardStats.mockResolvedValue(mockStats);

      const result = await controller.getDashboardStats();

      expect(result).toEqual(mockStats);
      expect(mockAdminService.getDashboardStats).toHaveBeenCalledTimes(1);
    });
  });

  describe('getPendingApprovals', () => {
    it('should return pending approvals', async () => {
      const mockApprovals = {
        restaurants: [{ id: '1', name: 'Test Restaurant', isActive: false }],
        drivers: [{ id: '1', isVerified: false, user: { firstName: 'John' } }],
      };

      mockAdminService.getPendingApprovals.mockResolvedValue(mockApprovals);

      const result = await controller.getPendingApprovals();

      expect(result).toEqual(mockApprovals);
      expect(mockAdminService.getPendingApprovals).toHaveBeenCalledTimes(1);
    });
  });

  describe('approveRestaurant', () => {
    it('should approve a restaurant', async () => {
      const restaurantId = 'restaurant-1';
      const mockResponse = {
        message: 'Restaurant approved successfully',
        restaurant: { id: restaurantId, isActive: true },
      };

      mockAdminService.approveRestaurant.mockResolvedValue(mockResponse);

      const result = await controller.approveRestaurant(restaurantId);

      expect(result).toEqual(mockResponse);
      expect(mockAdminService.approveRestaurant).toHaveBeenCalledWith(
        restaurantId,
      );
    });
  });

  describe('rejectRestaurant', () => {
    it('should reject a restaurant with reason', async () => {
      const restaurantId = 'restaurant-1';
      const reason = 'Incomplete documentation';
      const mockResponse = {
        message: 'Restaurant rejected',
        restaurant: { id: restaurantId, isActive: false },
      };

      mockAdminService.rejectRestaurant.mockResolvedValue(mockResponse);

      const result = await controller.rejectRestaurant(restaurantId, {
        reason,
      });

      expect(result).toEqual(mockResponse);
      expect(mockAdminService.rejectRestaurant).toHaveBeenCalledWith(
        restaurantId,
        reason,
      );
    });
  });

  describe('approveDriver', () => {
    it('should approve a driver', async () => {
      const driverId = 'driver-1';
      const mockResponse = {
        message: 'Driver approved successfully',
        driver: { id: driverId, isVerified: true },
      };

      mockAdminService.approveDriver.mockResolvedValue(mockResponse);

      const result = await controller.approveDriver(driverId);

      expect(result).toEqual(mockResponse);
      expect(mockAdminService.approveDriver).toHaveBeenCalledWith(driverId);
    });
  });

  describe('rejectDriver', () => {
    it('should reject a driver with reason', async () => {
      const driverId = 'driver-1';
      const reason = 'Invalid license';
      const mockResponse = {
        message: 'Driver rejected',
        driver: { id: driverId, isVerified: false },
      };

      mockAdminService.rejectDriver.mockResolvedValue(mockResponse);

      const result = await controller.rejectDriver(driverId, { reason });

      expect(result).toEqual(mockResponse);
      expect(mockAdminService.rejectDriver).toHaveBeenCalledWith(
        driverId,
        reason,
      );
    });
  });
});
