import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AdminStatsResponseDto } from './dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Admin')
@ApiBearerAuth()
@Controller('admin')
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({
    summary: 'Get dashboard statistics',
    description:
      'Returns comprehensive statistics for the admin dashboard including orders, revenue, users, restaurants, and drivers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard statistics',
    type: AdminStatsResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async getDashboardStats(): Promise<AdminStatsResponseDto> {
    return this.adminService.getDashboardStats();
  }

  @Get('pending-approvals')
  @ApiOperation({
    summary: 'Get pending approvals',
    description: 'Returns all pending restaurant and driver approvals.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of pending approvals',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async getPendingApprovals() {
    return this.adminService.getPendingApprovals();
  }

  @Post('restaurants/:id/approve')
  @ApiOperation({
    summary: 'Approve a restaurant',
    description:
      'Approves a pending restaurant, making it active and visible to customers.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant approved successfully',
  })
  @ApiResponse({ status: 400, description: 'Restaurant is already approved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async approveRestaurant(@Param('id') id: string) {
    return this.adminService.approveRestaurant(id);
  }

  @Post('restaurants/:id/reject')
  @ApiOperation({
    summary: 'Reject a restaurant',
    description: 'Rejects a restaurant application.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant rejected',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async rejectRestaurant(
    @Param('id') id: string,
    @Body() body: { reason?: string },
  ) {
    return this.adminService.rejectRestaurant(id, body.reason);
  }

  @Post('drivers/:id/approve')
  @ApiOperation({
    summary: 'Approve a driver',
    description: 'Verifies a driver, allowing them to accept deliveries.',
  })
  @ApiResponse({
    status: 200,
    description: 'Driver approved successfully',
  })
  @ApiResponse({ status: 400, description: 'Driver is already verified' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Driver not found' })
  async approveDriver(@Param('id') id: string) {
    return this.adminService.approveDriver(id);
  }

  @Post('drivers/:id/reject')
  @ApiOperation({
    summary: 'Reject a driver',
    description: 'Rejects a driver application.',
  })
  @ApiResponse({
    status: 200,
    description: 'Driver rejected',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Driver not found' })
  async rejectDriver(
    @Param('id') id: string,
    @Body() body: { reason?: string },
  ) {
    return this.adminService.rejectDriver(id, body.reason);
  }
}
