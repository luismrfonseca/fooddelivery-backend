import { Controller, Get, Post, Put, Body, Param, Query, Req, Headers, RawBodyRequest } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { StripeService } from './stripe.service';
import {
  CreatePayoutDto,
  UpdatePayoutStatusDto,
  PayoutQueryDto,
  CommissionRateDto,
  CreateStripeConnectAccountDto,
  StripeConnectAccountResponseDto,
  StripeAccountStatusResponseDto,
  StripeDashboardLinkResponseDto,
  StripeOnboardingLinkResponseDto,
  IncomeReportQueryDto,
  DriverEarningsQueryDto,
  IncomeReportResponseDto,
  DriverEarningsResponseDto,
  RestaurantEarningsResponseDto,
} from './dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly stripeService: StripeService,
  ) {}

  // Driver endpoints
  @Get('my-payouts')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver payouts' })
  @ApiResponse({ status: 200, description: 'List of payouts' })
  async getDriverPayouts(
    @CurrentUser('id') userId: string,
    @Query() query: PayoutQueryDto,
  ) {
    return this.paymentsService.getDriverPayouts(userId, query);
  }

  // Admin payout endpoints
  @Post('payouts')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create payout for driver' })
  @ApiResponse({ status: 201, description: 'Payout created' })
  async createPayout(@Body() createPayoutDto: CreatePayoutDto) {
    return this.paymentsService.createPayout(createPayoutDto);
  }

  @Get('payouts')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all payouts' })
  @ApiResponse({ status: 200, description: 'List of payouts' })
  async getPayouts(@Query() query: PayoutQueryDto) {
    return this.paymentsService.getPayouts(query);
  }

  @Get('payouts/summary')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payout summary' })
  @ApiResponse({ status: 200, description: 'Payout summary' })
  async getPayoutSummary() {
    return this.paymentsService.getPayoutSummary();
  }

  @Get('payouts/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get payout by ID' })
  @ApiResponse({ status: 200, description: 'Payout details' })
  async getPayout(@Param('id') id: string) {
    return this.paymentsService.getPayout(id);
  }

  @Put('payouts/:id/status')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update payout status' })
  @ApiResponse({ status: 200, description: 'Payout status updated' })
  async updatePayoutStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdatePayoutStatusDto,
  ) {
    return this.paymentsService.updatePayoutStatus(id, updateStatusDto);
  }

  // Commission rate endpoints
  @Post('commission-rates')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create commission rate' })
  @ApiResponse({ status: 201, description: 'Commission rate created' })
  async createCommissionRate(@Body() commissionRateDto: CommissionRateDto) {
    return this.paymentsService.createCommissionRate(commissionRateDto);
  }

  @Get('commission-rates')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get commission rates' })
  @ApiResponse({ status: 200, description: 'List of commission rates' })
  async getCommissionRates() {
    return this.paymentsService.getCommissionRates();
  }

  @Put('commission-rates/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update commission rate' })
  @ApiResponse({ status: 200, description: 'Commission rate updated' })
  async updateCommissionRate(
    @Param('id') id: string,
    @Body() commissionRateDto: Partial<CommissionRateDto>,
  ) {
    return this.paymentsService.updateCommissionRate(id, commissionRateDto);
  }

  // Analytics
  @Get('earnings')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get platform earnings' })
  @ApiResponse({ status: 200, description: 'Platform earnings' })
  async getPlatformEarnings(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.paymentsService.getPlatformEarnings(startDate, endDate);
  }

  @Get('income-report')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get detailed income report with breakdown',
    description:
      'Retrieve comprehensive income analytics with daily/weekly/monthly breakdown, top performers, and earnings distribution',
  })
  @ApiResponse({
    status: 200,
    description: 'Detailed income report',
    type: IncomeReportResponseDto,
  })
  async getIncomeReport(@Query() query: IncomeReportQueryDto) {
    const { startDate, endDate, breakdown } = query;
    return this.paymentsService.getDetailedIncomeReport(
      startDate,
      endDate,
      breakdown,
    );
  }

  @Get('driver-earnings/:driverId')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({
    summary: 'Get driver earnings for a period',
    description:
      'Retrieve detailed earnings breakdown for a specific driver including daily breakdown and statistics',
  })
  @ApiResponse({
    status: 200,
    description: 'Driver earnings details',
    type: DriverEarningsResponseDto,
  })
  async getDriverEarnings(
    @Param('driverId') driverId: string,
    @Query() query: DriverEarningsQueryDto,
  ) {
    const { startDate, endDate } = query;
    return this.paymentsService.getDriverEarnings(driverId, startDate, endDate);
  }

  @Get('restaurant-earnings/:restaurantId')
  @Roles(UserRole.ADMIN, UserRole.RESTAURANT_OWNER)
  @ApiOperation({
    summary: 'Get restaurant earnings for a period',
    description:
      'Retrieve detailed revenue breakdown for a specific restaurant including daily breakdown and statistics',
  })
  @ApiResponse({
    status: 200,
    description: 'Restaurant earnings details',
    type: RestaurantEarningsResponseDto,
  })
  async getRestaurantEarnings(
    @Param('restaurantId') restaurantId: string,
    @Query() query: DriverEarningsQueryDto,
  ) {
    const { startDate, endDate } = query;
    return this.paymentsService.getRestaurantEarnings(
      restaurantId,
      startDate,
      endDate,
    );
  }

  // Stripe Connect endpoints
  @Post('stripe/connect-account')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Create Stripe Connect account for driver' })
  @ApiResponse({
    status: 201,
    description: 'Stripe Connect account created',
    type: StripeConnectAccountResponseDto,
  })
  async createStripeConnectAccount(
    @CurrentUser('id') userId: string,
    @Body() createAccountDto: CreateStripeConnectAccountDto,
  ) {
    // Get driver profile
    const driver = await this.paymentsService['prisma'].driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new Error('Driver profile not found');
    }

    return this.stripeService.createConnectAccount(
      driver.id,
      createAccountDto.email,
      createAccountDto.country,
    );
  }

  @Get('stripe/account-status')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Check Stripe account status' })
  @ApiResponse({
    status: 200,
    description: 'Stripe account status',
    type: StripeAccountStatusResponseDto,
  })
  async getStripeAccountStatus(@CurrentUser('id') userId: string) {
    const driver = await this.paymentsService['prisma'].driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new Error('Driver profile not found');
    }

    return this.stripeService.checkAccountStatus(driver.id);
  }

  @Get('stripe/onboarding-link')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get Stripe onboarding link' })
  @ApiResponse({
    status: 200,
    description: 'Stripe onboarding link',
    type: StripeOnboardingLinkResponseDto,
  })
  async getStripeOnboardingLink(@CurrentUser('id') userId: string) {
    const driver = await this.paymentsService['prisma'].driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new Error('Driver profile not found');
    }

    return this.stripeService.getOnboardingLink(driver.id);
  }

  @Get('stripe/dashboard-link')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get Stripe Express Dashboard link' })
  @ApiResponse({
    status: 200,
    description: 'Stripe dashboard link',
    type: StripeDashboardLinkResponseDto,
  })
  async getStripeDashboardLink(@CurrentUser('id') userId: string) {
    const driver = await this.paymentsService['prisma'].driverProfile.findUnique({
      where: { userId },
    });

    if (!driver) {
      throw new Error('Driver profile not found');
    }

    return this.stripeService.getDashboardLink(driver.id);
  }

  @Post('stripe/webhook')
  @Public()
  @ApiOperation({ summary: 'Handle Stripe webhook events' })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ) {
    return this.stripeService.handleWebhook(
      signature,
      request.rawBody as Buffer,
    );
  }
}
