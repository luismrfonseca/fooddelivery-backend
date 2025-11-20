import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { DeliveriesService } from './deliveries.service';
import {
  AssignDeliveryDto,
  UpdateDeliveryStatusDto,
  DeliveryQueryDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Deliveries')
@ApiBearerAuth()
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Post('assign')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign delivery to driver (Admin only)' })
  @ApiResponse({ status: 201, description: 'Delivery assigned' })
  async assignDelivery(@Body() assignDeliveryDto: AssignDeliveryDto) {
    return this.deliveriesService.assignDelivery(assignDeliveryDto);
  }

  @Get('my-deliveries')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver deliveries' })
  @ApiResponse({ status: 200, description: 'List of deliveries' })
  async getDriverDeliveries(
    @CurrentUser('id') userId: string,
    @Query() query: DeliveryQueryDto,
  ) {
    return this.deliveriesService.getDriverDeliveries(userId, query);
  }

  @Get('current')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get current active delivery' })
  @ApiResponse({ status: 200, description: 'Current delivery details' })
  async getCurrentDelivery(@CurrentUser('id') userId: string) {
    return this.deliveriesService.getCurrentDelivery(userId);
  }

  @Put(':id/status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update delivery status' })
  @ApiResponse({ status: 200, description: 'Delivery status updated' })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() updateStatusDto: UpdateDeliveryStatusDto,
  ) {
    return this.deliveriesService.updateStatus(id, userId, updateStatusDto);
  }

  // Admin endpoints
  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all deliveries (Admin only)' })
  @ApiResponse({ status: 200, description: 'List of all deliveries' })
  async findAll(@Query() query: DeliveryQueryDto) {
    return this.deliveriesService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get delivery by ID (Admin only)' })
  @ApiResponse({ status: 200, description: 'Delivery details' })
  async findOne(@Param('id') id: string) {
    return this.deliveriesService.findOne(id);
  }
}
