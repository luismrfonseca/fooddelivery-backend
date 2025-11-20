import {
  Controller,
  Get,
  Query,
  Param,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Response } from 'express';
import { ExportsService } from './exports.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole, OrderStatus, PayoutStatus } from '@prisma/client';

@ApiTags('Exports')
@ApiBearerAuth()
@Controller('exports')
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Get('orders/csv')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Export orders to CSV',
    description: 'Download orders data in CSV format with optional filters',
  })
  @ApiQuery({ name: 'startDate', required: false, example: '2025-11-01' })
  @ApiQuery({ name: 'endDate', required: false, example: '2025-11-30' })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiResponse({
    status: 200,
    description: 'CSV file',
    content: {
      'text/csv': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async exportOrdersCSV(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: OrderStatus,
    @Res({ passthrough: true }) response?: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportsService.exportOrdersToCSV(
      startDate,
      endDate,
      status,
    );

    response.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="orders-${new Date().toISOString().split('T')[0]}.csv"`,
    });

    return file;
  }

  @Get('payouts/csv')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Export payouts to CSV',
    description: 'Download payouts data in CSV format with optional filters',
  })
  @ApiQuery({ name: 'startDate', required: false, example: '2025-11-01' })
  @ApiQuery({ name: 'endDate', required: false, example: '2025-11-30' })
  @ApiQuery({ name: 'status', required: false, enum: PayoutStatus })
  @ApiResponse({
    status: 200,
    description: 'CSV file',
    content: {
      'text/csv': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async exportPayoutsCSV(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('status') status?: PayoutStatus,
    @Res({ passthrough: true }) response?: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportsService.exportPayoutsToCSV(
      startDate,
      endDate,
      status,
    );

    response.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="payouts-${new Date().toISOString().split('T')[0]}.csv"`,
    });

    return file;
  }

  @Get('income-report/pdf')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Export income report to PDF',
    description: 'Generate and download income report as PDF',
  })
  @ApiQuery({ name: 'startDate', required: true, example: '2025-11-01' })
  @ApiQuery({ name: 'endDate', required: true, example: '2025-11-30' })
  @ApiResponse({
    status: 200,
    description: 'PDF file',
    content: {
      'application/pdf': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async exportIncomeReportPDF(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Res({ passthrough: true }) response?: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportsService.generateIncomeReportPDF(
      startDate,
      endDate,
    );

    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="income-report-${new Date().toISOString().split('T')[0]}.pdf"`,
    });

    return file;
  }

  @Get('invoice/driver/:driverId/pdf')
  @Roles(UserRole.ADMIN, UserRole.DRIVER)
  @ApiOperation({
    summary: 'Generate driver invoice PDF',
    description: 'Generate payout invoice for a driver',
  })
  @ApiQuery({ name: 'payoutId', required: true })
  @ApiResponse({
    status: 200,
    description: 'PDF file',
    content: {
      'application/pdf': {
        schema: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  async generateDriverInvoice(
    @Param('driverId') driverId: string,
    @Query('payoutId') payoutId: string,
    @Res({ passthrough: true }) response?: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportsService.generateDriverInvoicePDF(
      driverId,
      payoutId,
    );

    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${payoutId}.pdf"`,
    });

    return file;
  }
}
