import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateDriverProfileDto,
  UpdateDriverProfileDto,
  UpdateDriverStatusDto,
  UpdateDriverLocationDto,
  AdminUpdateDriverDto,
  DriverQueryDto,
} from './dto';
import { UserRole, DriverStatus } from '@prisma/client';

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async createProfile(userId: string, createDriverDto: CreateDriverProfileDto) {
    // Check if profile already exists
    const existingProfile = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException('Driver profile already exists');
    }

    // Update user role to DRIVER
    await this.prisma.user.update({
      where: { id: userId },
      data: { role: UserRole.DRIVER },
    });

    return this.prisma.driverProfile.create({
      data: {
        ...createDriverDto,
        userId,
      },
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
  }

  async getMyProfile(userId: string) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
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
        deliveries: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            order: {
              select: {
                orderNumber: true,
                total: true,
              },
            },
          },
        },
        payouts: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Driver profile not found');
    }

    return profile;
  }

  async updateProfile(userId: string, updateDriverDto: UpdateDriverProfileDto) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Driver profile not found');
    }

    return this.prisma.driverProfile.update({
      where: { userId },
      data: updateDriverDto,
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
  }

  async updateStatus(userId: string, updateStatusDto: UpdateDriverStatusDto) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Driver profile not found');
    }

    if (
      !profile.isVerified &&
      updateStatusDto.status === DriverStatus.AVAILABLE
    ) {
      throw new ForbiddenException('Driver must be verified to go online');
    }

    return this.prisma.driverProfile.update({
      where: { userId },
      data: { status: updateStatusDto.status },
    });
  }

  async updateLocation(userId: string, locationDto: UpdateDriverLocationDto) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Driver profile not found');
    }

    return this.prisma.driverProfile.update({
      where: { userId },
      data: {
        currentLatitude: locationDto.latitude,
        currentLongitude: locationDto.longitude,
      },
    });
  }

  // Admin methods
  async findAll(query: DriverQueryDto) {
    const { status, isVerified, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: { status?: DriverStatus; isVerified?: boolean } = {};

    if (status) {
      where.status = status;
    }

    if (isVerified !== undefined) {
      where.isVerified = isVerified;
    }

    const [drivers, total] = await Promise.all([
      this.prisma.driverProfile.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              phone: true,
              isActive: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.driverProfile.count({ where }),
    ]);

    return {
      data: drivers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(driverId: string) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
            createdAt: true,
          },
        },
        deliveries: {
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: {
            order: {
              select: {
                orderNumber: true,
                total: true,
                status: true,
              },
            },
          },
        },
        payouts: {
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async adminUpdate(driverId: string, adminUpdateDto: AdminUpdateDriverDto) {
    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return this.prisma.driverProfile.update({
      where: { id: driverId },
      data: adminUpdateDto,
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
  }

  async getAvailableDrivers() {
    return this.prisma.driverProfile.findMany({
      where: {
        status: DriverStatus.AVAILABLE,
        isVerified: true,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: { rating: 'desc' },
    });
  }

  async getDriverStats(userId: string) {
    const profile = await this.prisma.driverProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Driver profile not found');
    }

    const [totalEarnings, completedDeliveries, pendingPayout] =
      await Promise.all([
        this.prisma.delivery.aggregate({
          where: { driverId: profile.id },
          _sum: { driverEarnings: true },
        }),
        this.prisma.delivery.count({
          where: {
            driverId: profile.id,
            status: 'DELIVERED',
          },
        }),
        this.prisma.payout.aggregate({
          where: {
            driverId: profile.id,
            status: 'PENDING',
          },
          _sum: { amount: true },
        }),
      ]);

    return {
      totalEarnings: totalEarnings._sum.driverEarnings || 0,
      completedDeliveries,
      pendingPayout: pendingPayout._sum.amount || 0,
      rating: profile.rating,
      totalDeliveries: profile.totalDeliveries,
    };
  }
}
