import { ApiProperty } from '@nestjs/swagger';

export class OrderStatsDto {
  @ApiProperty({ description: 'Total number of orders', example: 150 })
  total: number;

  @ApiProperty({ description: 'Number of pending orders', example: 10 })
  pending: number;

  @ApiProperty({ description: 'Number of orders in progress', example: 25 })
  inProgress: number;

  @ApiProperty({ description: 'Number of delivered orders', example: 100 })
  delivered: number;

  @ApiProperty({ description: 'Number of cancelled orders', example: 15 })
  cancelled: number;
}

export class RevenueStatsDto {
  @ApiProperty({ description: 'Total revenue', example: 15000.5 })
  totalRevenue: number;

  @ApiProperty({ description: 'Revenue today', example: 500.25 })
  todayRevenue: number;

  @ApiProperty({ description: 'Revenue this week', example: 3500.75 })
  weekRevenue: number;

  @ApiProperty({ description: 'Revenue this month', example: 12000.0 })
  monthRevenue: number;

  @ApiProperty({ description: 'Platform fees earned', example: 1500.0 })
  platformFees: number;
}

export class UserStatsDto {
  @ApiProperty({ description: 'Total number of users', example: 500 })
  totalUsers: number;

  @ApiProperty({ description: 'Number of customers', example: 400 })
  customers: number;

  @ApiProperty({ description: 'Number of restaurant owners', example: 50 })
  restaurantOwners: number;

  @ApiProperty({ description: 'Number of drivers', example: 45 })
  drivers: number;

  @ApiProperty({ description: 'Number of admins', example: 5 })
  admins: number;

  @ApiProperty({ description: 'New users this month', example: 30 })
  newUsersThisMonth: number;
}

export class RestaurantStatsDto {
  @ApiProperty({ description: 'Total number of restaurants', example: 50 })
  total: number;

  @ApiProperty({ description: 'Number of active restaurants', example: 45 })
  active: number;

  @ApiProperty({
    description: 'Number of pending approval restaurants',
    example: 5,
  })
  pendingApproval: number;
}

export class DriverStatsDto {
  @ApiProperty({ description: 'Total number of drivers', example: 45 })
  total: number;

  @ApiProperty({ description: 'Number of available drivers', example: 20 })
  available: number;

  @ApiProperty({ description: 'Number of busy drivers', example: 15 })
  busy: number;

  @ApiProperty({ description: 'Number of offline drivers', example: 10 })
  offline: number;

  @ApiProperty({ description: 'Number of pending verification', example: 3 })
  pendingVerification: number;
}

export class AdminStatsResponseDto {
  @ApiProperty({ type: OrderStatsDto })
  orders: OrderStatsDto;

  @ApiProperty({ type: RevenueStatsDto })
  revenue: RevenueStatsDto;

  @ApiProperty({ type: UserStatsDto })
  users: UserStatsDto;

  @ApiProperty({ type: RestaurantStatsDto })
  restaurants: RestaurantStatsDto;

  @ApiProperty({ type: DriverStatsDto })
  drivers: DriverStatsDto;
}
