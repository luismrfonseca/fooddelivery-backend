import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { RestaurantsService } from './restaurants.service';
import {
  CreateRestaurantDto,
  UpdateRestaurantDto,
  RestaurantQueryDto,
  RestaurantResponseDto,
  PaginatedRestaurantsResponseDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Restaurants')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a new restaurant',
    description:
      'Creates a restaurant and promotes the user to RESTAURANT_OWNER role. Each user can only own one restaurant.',
  })
  @ApiResponse({
    status: 201,
    description: 'Restaurant created successfully',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'User already owns a restaurant' })
  async create(
    @CurrentUser('id') userId: string,
    @Body() createRestaurantDto: CreateRestaurantDto,
  ) {
    return this.restaurantsService.create(userId, createRestaurantDto);
  }

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Get all restaurants',
    description:
      'Returns a paginated list of active restaurants. Supports filtering by city and searching by name or description.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of restaurants',
    type: PaginatedRestaurantsResponseDto,
  })
  async findAll(@Query() query: RestaurantQueryDto) {
    return this.restaurantsService.findAll(query);
  }

  @Get('admin')
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get all restaurants for admin',
    description:
      'Returns all restaurants including inactive ones with owner details. Admin only.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page',
  })
  @ApiResponse({
    status: 200,
    description: 'List of all restaurants',
    type: PaginatedRestaurantsResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  async getAllForAdmin(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.restaurantsService.getAllForAdmin(page || 1, limit || 20);
  }

  @Get('my-restaurant')
  @ApiBearerAuth()
  @Roles(UserRole.RESTAURANT_OWNER)
  @ApiOperation({
    summary: 'Get current user restaurant',
    description:
      'Returns the restaurant owned by the current user with all menu categories and items.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant details',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Restaurant owner only',
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async getMyRestaurant(@CurrentUser('id') userId: string) {
    return this.restaurantsService.findByOwner(userId);
  }

  @Get(':id')
  @Public()
  @ApiOperation({
    summary: 'Get restaurant by ID',
    description:
      'Returns restaurant details including menu categories, items, and recent reviews.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant details',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async findOne(@Param('id') id: string) {
    return this.restaurantsService.findOne(id);
  }

  @Put(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update restaurant',
    description:
      'Updates restaurant details. Only the owner or admin can update.',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant updated',
    type: RestaurantResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Not restaurant owner' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async update(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
    @Body() updateRestaurantDto: UpdateRestaurantDto,
  ) {
    return this.restaurantsService.update(
      id,
      userId,
      userRole,
      updateRestaurantDto,
    );
  }

  @Delete(':id')
  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Delete restaurant (Admin only)',
    description:
      'Permanently deletes a restaurant and all associated data. Admin only.',
  })
  @ApiResponse({ status: 200, description: 'Restaurant deleted' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin only' })
  @ApiResponse({ status: 404, description: 'Restaurant not found' })
  async delete(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @CurrentUser('role') userRole: UserRole,
  ) {
    return this.restaurantsService.delete(id, userId, userRole);
  }
}
