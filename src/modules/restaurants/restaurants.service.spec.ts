import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { RestaurantsService } from './restaurants.service';
import { PrismaService } from '../../prisma/prisma.service';
import { UserRole } from '@prisma/client';

describe('RestaurantsService', () => {
  let service: RestaurantsService;

  const mockPrismaService = {
    restaurant: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RestaurantsService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<RestaurantsService>(RestaurantsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createRestaurantDto = {
      name: 'Test Restaurant',
      phone: '+1234567890',
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
    };

    it('should create a restaurant successfully', async () => {
      const mockRestaurant = {
        id: 'restaurant-1',
        ownerId: 'user-1',
        ...createRestaurantDto,
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);
      mockPrismaService.user.update.mockResolvedValue({});
      mockPrismaService.restaurant.create.mockResolvedValue(mockRestaurant);

      const result = await service.create('user-1', createRestaurantDto);

      expect(result).toHaveProperty('name', 'Test Restaurant');
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { role: UserRole.RESTAURANT_OWNER },
      });
    });

    it('should throw ConflictException if user already has a restaurant', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'existing',
      });

      await expect(
        service.create('user-1', createRestaurantDto),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAll', () => {
    it('should return paginated restaurants', async () => {
      const mockRestaurants = [
        { id: 'restaurant-1', name: 'Restaurant 1', isActive: true },
        { id: 'restaurant-2', name: 'Restaurant 2', isActive: true },
      ];

      mockPrismaService.restaurant.findMany.mockResolvedValue(mockRestaurants);
      mockPrismaService.restaurant.count.mockResolvedValue(2);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by city', async () => {
      mockPrismaService.restaurant.findMany.mockResolvedValue([]);
      mockPrismaService.restaurant.count.mockResolvedValue(0);

      await service.findAll({ city: 'New York', page: 1, limit: 20 });

      expect(mockPrismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            city: { contains: 'New York', mode: 'insensitive' },
          }) as object,
        }) as object,
      );
    });

    it('should search by name or description', async () => {
      mockPrismaService.restaurant.findMany.mockResolvedValue([]);
      mockPrismaService.restaurant.count.mockResolvedValue(0);

      await service.findAll({ search: 'pizza', page: 1, limit: 20 });

      expect(mockPrismaService.restaurant.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array) as unknown[],
          }) as object,
        }) as object,
      );
    });
  });

  describe('findOne', () => {
    it('should return a restaurant', async () => {
      const mockRestaurant = {
        id: 'restaurant-1',
        name: 'Test Restaurant',
        isActive: true,
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);

      const result = await service.findOne('restaurant-1');

      expect(result).toHaveProperty('name', 'Test Restaurant');
    });

    it('should throw NotFoundException if restaurant not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByOwner', () => {
    it('should return restaurant by owner', async () => {
      const mockRestaurant = {
        id: 'restaurant-1',
        ownerId: 'user-1',
        name: 'Test Restaurant',
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);

      const result = await service.findByOwner('user-1');

      expect(result).toHaveProperty('name', 'Test Restaurant');
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(service.findByOwner('user-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    const updateDto = { name: 'Updated Restaurant' };

    it('should update restaurant for owner', async () => {
      const mockRestaurant = {
        id: 'restaurant-1',
        ownerId: 'user-1',
        name: 'Test Restaurant',
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockPrismaService.restaurant.update.mockResolvedValue({
        ...mockRestaurant,
        ...updateDto,
      });

      const result = await service.update(
        'restaurant-1',
        'user-1',
        UserRole.RESTAURANT_OWNER,
        updateDto,
      );

      expect(result).toHaveProperty('name', 'Updated Restaurant');
    });

    it('should update restaurant for admin', async () => {
      const mockRestaurant = {
        id: 'restaurant-1',
        ownerId: 'other-user',
        name: 'Test Restaurant',
      };

      mockPrismaService.restaurant.findUnique.mockResolvedValue(mockRestaurant);
      mockPrismaService.restaurant.update.mockResolvedValue({
        ...mockRestaurant,
        ...updateDto,
      });

      const result = await service.update(
        'restaurant-1',
        'admin-1',
        UserRole.ADMIN,
        updateDto,
      );

      expect(result).toHaveProperty('name', 'Updated Restaurant');
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.update(
          'nonexistent',
          'user-1',
          UserRole.RESTAURANT_OWNER,
          updateDto,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        ownerId: 'other-user',
      });

      await expect(
        service.update(
          'restaurant-1',
          'user-1',
          UserRole.RESTAURANT_OWNER,
          updateDto,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('delete', () => {
    it('should delete restaurant for admin', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        ownerId: 'user-1',
      });
      mockPrismaService.restaurant.delete.mockResolvedValue({});

      const result = await service.delete(
        'restaurant-1',
        'admin-1',
        UserRole.ADMIN,
      );

      expect(result).toEqual({ message: 'Restaurant deleted successfully' });
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue(null);

      await expect(
        service.delete('nonexistent', 'admin-1', UserRole.ADMIN),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-admin', async () => {
      mockPrismaService.restaurant.findUnique.mockResolvedValue({
        id: 'restaurant-1',
        ownerId: 'user-1',
      });

      await expect(
        service.delete('restaurant-1', 'user-1', UserRole.RESTAURANT_OWNER),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getAllForAdmin', () => {
    it('should return all restaurants for admin', async () => {
      const mockRestaurants = [
        { id: 'restaurant-1', name: 'Restaurant 1' },
        { id: 'restaurant-2', name: 'Restaurant 2' },
      ];

      mockPrismaService.restaurant.findMany.mockResolvedValue(mockRestaurants);
      mockPrismaService.restaurant.count.mockResolvedValue(2);

      const result = await service.getAllForAdmin(1, 20);

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
    });
  });
});
