import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DriversService } from './drivers.service';
import {
  CreateDriverProfileDto,
  UpdateDriverProfileDto,
  UpdateDriverStatusDto,
  UpdateDriverLocationDto,
  AdminUpdateDriverDto,
  DriverQueryDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Drivers')
@ApiBearerAuth()
@Controller('drivers')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Post('profile')
  @ApiOperation({ summary: 'Create driver profile' })
  @ApiResponse({ status: 201, description: 'Profile created' })
  async createProfile(
    @CurrentUser('id') userId: string,
    @Body() createDriverDto: CreateDriverProfileDto,
  ) {
    return this.driversService.createProfile(userId, createDriverDto);
  }

  @Get('profile')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get current driver profile' })
  @ApiResponse({ status: 200, description: 'Driver profile' })
  async getMyProfile(@CurrentUser('id') userId: string) {
    return this.driversService.getMyProfile(userId);
  }

  @Put('profile')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() updateDriverDto: UpdateDriverProfileDto,
  ) {
    return this.driversService.updateProfile(userId, updateDriverDto);
  }

  @Put('status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver status (online/offline)' })
  @ApiResponse({ status: 200, description: 'Status updated' })
  async updateStatus(
    @CurrentUser('id') userId: string,
    @Body() updateStatusDto: UpdateDriverStatusDto,
  ) {
    return this.driversService.updateStatus(userId, updateStatusDto);
  }

  @Put('location')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver location' })
  @ApiResponse({ status: 200, description: 'Location updated' })
  async updateLocation(
    @CurrentUser('id') userId: string,
    @Body() locationDto: UpdateDriverLocationDto,
  ) {
    return this.driversService.updateLocation(userId, locationDto);
  }

  @Get('stats')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver statistics' })
  @ApiResponse({ status: 200, description: 'Driver stats' })
  async getDriverStats(@CurrentUser('id') userId: string) {
    return this.driversService.getDriverStats(userId);
  }

  // Admin endpoints
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all drivers (Admin only)' })
  @ApiResponse({ status: 200, description: 'List of drivers' })
  async findAll(@Query() query: DriverQueryDto) {
    return this.driversService.findAll(query);
  }

  @Get('available')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get available drivers' })
  @ApiResponse({ status: 200, description: 'List of available drivers' })
  async getAvailableDrivers() {
    return this.driversService.getAvailableDrivers();
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get driver by ID (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver details' })
  async findOne(@Param('id') id: string) {
    return this.driversService.findOne(id);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update driver (Admin only)' })
  @ApiResponse({ status: 200, description: 'Driver updated' })
  async adminUpdate(
    @Param('id') id: string,
    @Body() adminUpdateDto: AdminUpdateDriverDto,
  ) {
    return this.driversService.adminUpdate(id, adminUpdateDto);
  }
}
