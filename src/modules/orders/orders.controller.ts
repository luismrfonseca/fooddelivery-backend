import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  UpdateOrderStatusDto,
  OrderQueryDto,
  OrderResponseDto,
  PaginatedOrdersResponseDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new order',
    description:
      'Creates an immediate order or preorder. Validates menu items, calculates totals including tax and delivery fee.',
  })
  @ApiResponse({
    status: 201,
    description: 'Order created successfully',
    type: OrderResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error or menu items unavailable',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Restaurant or address not found' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(userId, createOrderDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get current user orders',
    description:
      'Returns paginated list of orders for the current user. Supports filtering by status and type.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of orders',
    type: PaginatedOrdersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: OrderQueryDto,
  ) {
    return this.ordersService.findAll(userId, query);
  }

  @Get('admin')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get all orders (Admin only)',
    description:
      'Returns all orders across all users. Supports filtering by status and type.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all orders',
    type: PaginatedOrdersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async getAllOrders(@Query() query: OrderQueryDto) {
    return this.ordersService.getAllOrders(query);
  }

  @Get('preorders')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get preorders for a specific date',
    description: 'Returns all preorders scheduled for the specified date.',
  })
  @ApiQuery({
    name: 'date',
    required: true,
    type: String,
    description: 'Date in YYYY-MM-DD format',
  })
  @ApiResponse({ status: 200, description: 'List of preorders' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async getPreorders(@Query('date') date: string) {
    return this.ordersService.getPreorders(date);
  }

  @Get('restaurant/:restaurantId')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get restaurant orders' })
  @ApiResponse({ status: 200, description: 'List of restaurant orders' })
  async getRestaurantOrders(
    @Param('restaurantId') restaurantId: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Query() query: OrderQueryDto,
  ) {
    return this.ordersService.getRestaurantOrders(
      restaurantId,
      userId,
      userRole,
      query,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get order by ID',
    description:
      'Returns detailed order information including items, restaurant, delivery address, and delivery status.',
  })
  @ApiResponse({
    status: 200,
    description: 'Order details',
    type: OrderResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Not authorized to view this order',
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.ordersService.findOne(id, userId, userRole);
  }

  @Get(':id/track')
  @ApiOperation({
    summary: 'Track order status',
    description:
      'Returns real-time order tracking information including status progress, driver details, current location, and estimated delivery time.',
  })
  @ApiResponse({
    status: 200,
    description: 'Order tracking information',
    schema: {
      type: 'object',
      properties: {
        orderId: { type: 'string' },
        orderNumber: { type: 'string' },
        status: {
          type: 'string',
          enum: [
            'PENDING',
            'CONFIRMED',
            'PREPARING',
            'READY_FOR_PICKUP',
            'OUT_FOR_DELIVERY',
            'DELIVERED',
            'CANCELLED',
          ],
        },
        statusHistory: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              label: { type: 'string' },
              completed: { type: 'boolean' },
              current: { type: 'boolean' },
            },
          },
        },
        driver: {
          type: 'object',
          nullable: true,
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            phone: { type: 'string' },
            currentLocation: {
              type: 'object',
              nullable: true,
              properties: {
                latitude: { type: 'number' },
                longitude: { type: 'number' },
              },
            },
            vehicleType: { type: 'string' },
            vehiclePlate: { type: 'string' },
            rating: { type: 'number' },
          },
        },
        estimatedDeliveryTime: {
          type: 'string',
          format: 'date-time',
          nullable: true,
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Not authorized to track this order',
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async trackOrder(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.ordersService.trackOrder(id, userId);
  }

  @Put(':id/status')
  @Roles(UserRole.RESTAURANT_OWNER, UserRole.DRIVER, UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update order status',
    description:
      'Updates order status following valid transitions. PENDING -> CONFIRMED -> PREPARING -> READY_FOR_PICKUP -> OUT_FOR_DELIVERY -> DELIVERED',
  })
  @ApiResponse({
    status: 200,
    description: 'Order status updated',
    type: OrderResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Not authorized to update this order',
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async updateStatus(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() updateStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(
      id,
      userId,
      userRole,
      updateStatusDto,
    );
  }

  @Put(':id/cancel')
  @ApiOperation({
    summary: 'Cancel an order',
    description:
      'Cancels an order. Can only cancel orders in PENDING or CONFIRMED status.',
  })
  @ApiResponse({ status: 200, description: 'Order cancelled' })
  @ApiResponse({
    status: 400,
    description: 'Order cannot be cancelled at this stage',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Cannot cancel another user order',
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async cancelOrder(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.ordersService.cancelOrder(id, userId);
  }
}
