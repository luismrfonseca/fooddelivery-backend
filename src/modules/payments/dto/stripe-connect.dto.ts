import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsOptional, IsNumber, IsPositive } from 'class-validator';

export class CreateStripeConnectAccountDto {
  @ApiProperty({
    description: 'Driver email address',
    example: 'driver@example.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Country code (ISO 3166-1 alpha-2)',
    example: 'US',
    required: false,
    default: 'US',
  })
  @IsString()
  @IsOptional()
  country?: string;
}

export class CreatePayoutDto {
  @ApiProperty({
    description: 'Driver ID to send payout to',
    example: 'clxxx123456',
  })
  @IsString()
  driverId: string;

  @ApiProperty({
    description: 'Amount to payout in dollars',
    example: 150.75,
  })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({
    description: 'Currency code',
    example: 'usd',
    required: false,
    default: 'usd',
  })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty({
    description: 'Payout description',
    example: 'Weekly payout for deliveries',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;
}

export class StripeConnectAccountResponseDto {
  @ApiProperty({ description: 'Stripe account ID' })
  accountId: string;

  @ApiProperty({ description: 'Onboarding URL for driver to complete setup' })
  onboardingUrl: string;
}

export class StripeAccountStatusResponseDto {
  @ApiProperty({ description: 'Whether account is fully onboarded' })
  isOnboarded: boolean;

  @ApiProperty({ description: 'Whether charges are enabled' })
  chargesEnabled: boolean;

  @ApiProperty({ description: 'Whether payouts are enabled' })
  payoutsEnabled: boolean;

  @ApiProperty({ description: 'Whether details have been submitted' })
  detailsSubmitted: boolean;
}

export class StripeDashboardLinkResponseDto {
  @ApiProperty({ description: 'URL to Stripe Express Dashboard' })
  dashboardUrl: string;
}

export class StripeOnboardingLinkResponseDto {
  @ApiProperty({ description: 'URL to complete Stripe onboarding' })
  onboardingUrl: string;
}
