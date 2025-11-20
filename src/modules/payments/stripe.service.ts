import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StripeService {
  private stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!secretKey) {
      this.logger.warn('Stripe secret key not configured. Stripe features will be disabled.');
      return;
    }

    this.stripe = new Stripe(secretKey, {
      apiVersion: '2024-11-20.acacia',
    });
  }

  /**
   * Check if Stripe is configured
   */
  private ensureStripeConfigured() {
    if (!this.stripe) {
      throw new InternalServerErrorException(
        'Stripe is not configured. Please set STRIPE_SECRET_KEY in environment variables.',
      );
    }
  }

  /**
   * Create a Stripe Connect account for a driver
   */
  async createConnectAccount(
    driverId: string,
    email: string,
    country: string = 'US',
  ): Promise<{ accountId: string; onboardingUrl: string }> {
    this.ensureStripeConfigured();

    try {
      const driver = await this.prisma.driverProfile.findUnique({
        where: { id: driverId },
        include: {
          user: true,
        },
      });

      if (!driver) {
        throw new BadRequestException('Driver not found');
      }

      if (driver.stripeAccountId) {
        throw new BadRequestException(
          'Driver already has a Stripe Connect account',
        );
      }

      // Create a Stripe Connect Express account
      const account = await this.stripe.accounts.create({
        type: 'express',
        country,
        email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_type: 'individual',
        metadata: {
          driverId: driver.id,
          userId: driver.userId,
        },
      });

      // Save the account ID to the database
      await this.prisma.driverProfile.update({
        where: { id: driverId },
        data: { stripeAccountId: account.id },
      });

      // Create an account link for onboarding
      const accountLink = await this.stripe.accountLinks.create({
        account: account.id,
        refresh_url: `${this.configService.get('FRONTEND_URL')}/driver/settings/stripe/refresh`,
        return_url: `${this.configService.get('FRONTEND_URL')}/driver/settings/stripe/return`,
        type: 'account_onboarding',
      });

      return {
        accountId: account.id,
        onboardingUrl: accountLink.url,
      };
    } catch (error) {
      this.logger.error('Failed to create Stripe Connect account', error);
      if (error instanceof Stripe.errors.StripeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Get the onboarding link for an existing account
   */
  async getOnboardingLink(driverId: string): Promise<{ onboardingUrl: string }> {
    this.ensureStripeConfigured();

    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver || !driver.stripeAccountId) {
      throw new BadRequestException(
        'Driver does not have a Stripe Connect account',
      );
    }

    try {
      const accountLink = await this.stripe.accountLinks.create({
        account: driver.stripeAccountId,
        refresh_url: `${this.configService.get('FRONTEND_URL')}/driver/settings/stripe/refresh`,
        return_url: `${this.configService.get('FRONTEND_URL')}/driver/settings/stripe/return`,
        type: 'account_onboarding',
      });

      return { onboardingUrl: accountLink.url };
    } catch (error) {
      this.logger.error('Failed to create onboarding link', error);
      if (error instanceof Stripe.errors.StripeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Check if a driver's Stripe account is fully onboarded
   */
  async checkAccountStatus(
    driverId: string,
  ): Promise<{
    isOnboarded: boolean;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
  }> {
    this.ensureStripeConfigured();

    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver || !driver.stripeAccountId) {
      return {
        isOnboarded: false,
        chargesEnabled: false,
        payoutsEnabled: false,
        detailsSubmitted: false,
      };
    }

    try {
      const account = await this.stripe.accounts.retrieve(
        driver.stripeAccountId,
      );

      return {
        isOnboarded:
          account.details_submitted &&
          account.charges_enabled &&
          account.payouts_enabled,
        chargesEnabled: account.charges_enabled,
        payoutsEnabled: account.payouts_enabled,
        detailsSubmitted: account.details_submitted,
      };
    } catch (error) {
      this.logger.error('Failed to retrieve account status', error);
      if (error instanceof Stripe.errors.StripeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Create a payout to a driver's Stripe Connect account
   */
  async createPayout(
    driverId: string,
    amount: number,
    currency: string = 'usd',
    description?: string,
  ): Promise<Stripe.Transfer> {
    this.ensureStripeConfigured();

    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver || !driver.stripeAccountId) {
      throw new BadRequestException(
        'Driver does not have a Stripe Connect account',
      );
    }

    // Check if account is ready for payouts
    const accountStatus = await this.checkAccountStatus(driverId);
    if (!accountStatus.payoutsEnabled) {
      throw new BadRequestException(
        'Driver Stripe account is not ready for payouts',
      );
    }

    try {
      // Convert amount to cents (Stripe uses smallest currency unit)
      const amountInCents = Math.round(amount * 100);

      // Create a transfer to the connected account
      const transfer = await this.stripe.transfers.create({
        amount: amountInCents,
        currency,
        destination: driver.stripeAccountId,
        description: description || `Payout to driver ${driver.id}`,
        metadata: {
          driverId: driver.id,
          userId: driver.userId,
        },
      });

      return transfer;
    } catch (error) {
      this.logger.error('Failed to create payout', error);
      if (error instanceof Stripe.errors.StripeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Get login link for Stripe Dashboard
   */
  async getDashboardLink(driverId: string): Promise<{ dashboardUrl: string }> {
    this.ensureStripeConfigured();

    const driver = await this.prisma.driverProfile.findUnique({
      where: { id: driverId },
    });

    if (!driver || !driver.stripeAccountId) {
      throw new BadRequestException(
        'Driver does not have a Stripe Connect account',
      );
    }

    try {
      const loginLink = await this.stripe.accounts.createLoginLink(
        driver.stripeAccountId,
      );

      return { dashboardUrl: loginLink.url };
    } catch (error) {
      this.logger.error('Failed to create dashboard link', error);
      if (error instanceof Stripe.errors.StripeError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhook(
    signature: string,
    payload: Buffer,
  ): Promise<{ received: boolean }> {
    this.ensureStripeConfigured();

    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    if (!webhookSecret) {
      throw new InternalServerErrorException(
        'Stripe webhook secret not configured',
      );
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret,
      );

      this.logger.log(`Received Stripe webhook: ${event.type}`);

      // Handle different event types
      switch (event.type) {
        case 'account.updated':
          await this.handleAccountUpdated(event.data.object as Stripe.Account);
          break;
        case 'transfer.created':
          await this.handleTransferCreated(event.data.object as Stripe.Transfer);
          break;
        case 'transfer.failed':
          await this.handleTransferFailed(event.data.object as Stripe.Transfer);
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }

      return { received: true };
    } catch (error) {
      this.logger.error('Webhook signature verification failed', error);
      if (error instanceof Stripe.errors.StripeSignatureVerificationError) {
        throw new BadRequestException('Invalid signature');
      }
      throw error;
    }
  }

  private async handleAccountUpdated(account: Stripe.Account) {
    const driverId = account.metadata?.driverId;
    if (!driverId) {
      this.logger.warn('Account updated event missing driverId in metadata');
      return;
    }

    this.logger.log(
      `Stripe account updated for driver ${driverId}: charges_enabled=${account.charges_enabled}, payouts_enabled=${account.payouts_enabled}`,
    );
  }

  private async handleTransferCreated(transfer: Stripe.Transfer) {
    const driverId = transfer.metadata?.driverId;
    if (!driverId) {
      this.logger.warn('Transfer created event missing driverId in metadata');
      return;
    }

    this.logger.log(
      `Transfer created for driver ${driverId}: ${transfer.amount} ${transfer.currency}`,
    );
  }

  private async handleTransferFailed(transfer: Stripe.Transfer) {
    const driverId = transfer.metadata?.driverId;
    if (!driverId) {
      this.logger.warn('Transfer failed event missing driverId in metadata');
      return;
    }

    this.logger.error(
      `Transfer failed for driver ${driverId}: ${transfer.amount} ${transfer.currency}`,
    );
  }
}
