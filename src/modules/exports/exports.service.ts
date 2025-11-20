import { Injectable, StreamableFile } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { createObjectCsvWriter } from 'csv-writer';
import * as PDFDocument from 'pdfkit';
import { Readable } from 'stream';
import { OrderStatus, PayoutStatus } from '@prisma/client';

@Injectable()
export class ExportsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Export orders to CSV
   */
  async exportOrdersToCSV(
    startDate?: string,
    endDate?: string,
    status?: OrderStatus,
  ): Promise<StreamableFile> {
    const where: any = {};

    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    if (status) {
      where.status = status;
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        restaurant: {
          select: {
            name: true,
          },
        },
        items: {
          include: {
            menuItem: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const csvData = orders.map((order) => ({
      orderNumber: order.orderNumber,
      customerName: `${order.user.firstName} ${order.user.lastName}`,
      customerEmail: order.user.email,
      restaurant: order.restaurant.name,
      type: order.type,
      serviceType: order.serviceType,
      status: order.status,
      items: order.items
        .map((item) => `${item.quantity}x ${item.menuItem.name}`)
        .join('; '),
      subtotal: order.subtotal.toString(),
      deliveryFee: order.deliveryFee.toString(),
      tax: order.tax.toString(),
      total: order.total.toString(),
      scheduledFor: order.scheduledFor
        ? order.scheduledFor.toISOString()
        : '',
      createdAt: order.createdAt.toISOString(),
    }));

    const csvString = this.convertToCSVString(csvData, [
      { id: 'orderNumber', title: 'Order Number' },
      { id: 'customerName', title: 'Customer Name' },
      { id: 'customerEmail', title: 'Customer Email' },
      { id: 'restaurant', title: 'Restaurant' },
      { id: 'type', title: 'Order Type' },
      { id: 'serviceType', title: 'Service Type' },
      { id: 'status', title: 'Status' },
      { id: 'items', title: 'Items' },
      { id: 'subtotal', title: 'Subtotal' },
      { id: 'deliveryFee', title: 'Delivery Fee' },
      { id: 'tax', title: 'Tax' },
      { id: 'total', title: 'Total' },
      { id: 'scheduledFor', title: 'Scheduled For' },
      { id: 'createdAt', title: 'Created At' },
    ]);

    const stream = Readable.from([csvString]);
    return new StreamableFile(stream);
  }

  /**
   * Export payouts to CSV
   */
  async exportPayoutsToCSV(
    startDate?: string,
    endDate?: string,
    status?: PayoutStatus,
  ): Promise<StreamableFile> {
    const where: any = {};

    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    if (status) {
      where.status = status;
    }

    const payouts = await this.prisma.payout.findMany({
      where,
      include: {
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const csvData = payouts.map((payout) => ({
      payoutId: payout.id,
      driverName: `${payout.driver.user.firstName} ${payout.driver.user.lastName}`,
      driverEmail: payout.driver.user.email,
      driverPhone: payout.driver.user.phone || '',
      amount: payout.amount.toString(),
      status: payout.status,
      periodStart: payout.periodStart.toISOString(),
      periodEnd: payout.periodEnd.toISOString(),
      transactionId: payout.transactionId || '',
      processedAt: payout.processedAt
        ? payout.processedAt.toISOString()
        : '',
      createdAt: payout.createdAt.toISOString(),
    }));

    const csvString = this.convertToCSVString(csvData, [
      { id: 'payoutId', title: 'Payout ID' },
      { id: 'driverName', title: 'Driver Name' },
      { id: 'driverEmail', title: 'Driver Email' },
      { id: 'driverPhone', title: 'Driver Phone' },
      { id: 'amount', title: 'Amount' },
      { id: 'status', title: 'Status' },
      { id: 'periodStart', title: 'Period Start' },
      { id: 'periodEnd', title: 'Period End' },
      { id: 'transactionId', title: 'Transaction ID' },
      { id: 'processedAt', title: 'Processed At' },
      { id: 'createdAt', title: 'Created At' },
    ]);

    const stream = Readable.from([csvString]);
    return new StreamableFile(stream);
  }

  /**
   * Generate income report PDF
   */
  async generateIncomeReportPDF(
    startDate: string,
    endDate: string,
  ): Promise<StreamableFile> {
    const start = new Date(startDate);
    const end = new Date(endDate);

    // Get income data
    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: {
          gte: start,
          lte: end,
        },
        status: {
          in: ['DELIVERED', 'COMPLETED'],
        },
      },
      include: {
        restaurant: {
          select: {
            name: true,
          },
        },
      },
    });

    const deliveries = await this.prisma.delivery.findMany({
      where: {
        deliveredTime: {
          gte: start,
          lte: end,
        },
        status: 'DELIVERED',
      },
    });

    // Calculate totals
    const totalRevenue = orders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );
    const totalDeliveryFees = orders.reduce(
      (sum, order) => sum + Number(order.deliveryFee),
      0,
    );
    const totalDriverEarnings = deliveries.reduce(
      (sum, delivery) => sum + Number(delivery.driverEarnings),
      0,
    );
    const platformEarnings = deliveries.reduce(
      (sum, delivery) => sum + Number(delivery.platformFee),
      0,
    );

    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));

    // Header
    doc
      .fontSize(20)
      .text('Income Report', { align: 'center' })
      .moveDown();

    doc
      .fontSize(12)
      .text(`Period: ${start.toLocaleDateString()} - ${end.toLocaleDateString()}`)
      .moveDown();

    // Summary Section
    doc.fontSize(16).text('Summary', { underline: true }).moveDown();

    doc.fontSize(12);
    doc.text(`Total Orders: ${orders.length}`);
    doc.text(`Total Revenue: $${totalRevenue.toFixed(2)}`);
    doc.text(`Total Delivery Fees: $${totalDeliveryFees.toFixed(2)}`);
    doc.text(`Total Driver Earnings: $${totalDriverEarnings.toFixed(2)}`);
    doc.text(`Platform Earnings: $${platformEarnings.toFixed(2)}`);
    doc.moveDown();

    // Breakdown by Restaurant
    doc.fontSize(16).text('Top Restaurants', { underline: true }).moveDown();

    const restaurantRevenue = orders.reduce((acc, order) => {
      const name = order.restaurant.name;
      if (!acc[name]) {
        acc[name] = { count: 0, revenue: 0 };
      }
      acc[name].count++;
      acc[name].revenue += Number(order.total);
      return acc;
    }, {} as Record<string, { count: number; revenue: number }>);

    const topRestaurants = Object.entries(restaurantRevenue)
      .sort(([, a], [, b]) => b.revenue - a.revenue)
      .slice(0, 10);

    doc.fontSize(10);
    topRestaurants.forEach(([name, data]) => {
      doc.text(
        `${name}: ${data.count} orders, $${data.revenue.toFixed(2)} revenue`,
      );
    });

    doc.moveDown();

    // Footer
    doc
      .fontSize(8)
      .text(`Generated on ${new Date().toLocaleString()}`, {
        align: 'center',
      });

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const stream = Readable.from([buffer]);
        resolve(new StreamableFile(stream));
      });
    });
  }

  /**
   * Generate driver invoice PDF
   */
  async generateDriverInvoicePDF(
    driverId: string,
    payoutId: string,
  ): Promise<StreamableFile> {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
      include: {
        driver: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!payout) {
      throw new Error('Payout not found');
    }

    // Get deliveries for this payout period
    const deliveries = await this.prisma.delivery.findMany({
      where: {
        driverId,
        deliveredTime: {
          gte: payout.periodStart,
          lte: payout.periodEnd,
        },
        status: 'DELIVERED',
      },
      include: {
        order: {
          select: {
            orderNumber: true,
          },
        },
      },
    });

    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));

    // Header
    doc.fontSize(20).text('Driver Payout Invoice', { align: 'center' }).moveDown();

    // Driver Info
    doc.fontSize(14).text('Driver Information').moveDown(0.5);
    doc.fontSize(10);
    doc.text(`Name: ${payout.driver.user.firstName} ${payout.driver.user.lastName}`);
    doc.text(`Email: ${payout.driver.user.email}`);
    doc.text(`Phone: ${payout.driver.user.phone || 'N/A'}`);
    doc.moveDown();

    // Payout Info
    doc.fontSize(14).text('Payout Information').moveDown(0.5);
    doc.fontSize(10);
    doc.text(`Payout ID: ${payout.id}`);
    doc.text(`Period: ${payout.periodStart.toLocaleDateString()} - ${payout.periodEnd.toLocaleDateString()}`);
    doc.text(`Status: ${payout.status}`);
    doc.text(`Transaction ID: ${payout.transactionId || 'Pending'}`);
    doc.moveDown();

    // Deliveries Table
    doc.fontSize(14).text('Deliveries').moveDown(0.5);
    doc.fontSize(9);

    deliveries.forEach((delivery, index) => {
      doc.text(
        `${index + 1}. Order ${delivery.order.orderNumber} - $${Number(delivery.driverEarnings).toFixed(2)}`,
      );
    });

    doc.moveDown();

    // Total
    doc.fontSize(12);
    doc.text(`Total Deliveries: ${deliveries.length}`);
    doc.fontSize(16);
    doc.text(`Total Amount: $${Number(payout.amount).toFixed(2)}`, {
      underline: true,
    });

    doc.moveDown();

    // Footer
    doc
      .fontSize(8)
      .text(`Generated on ${new Date().toLocaleString()}`, {
        align: 'center',
      });

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const stream = Readable.from([buffer]);
        resolve(new StreamableFile(stream));
      });
    });
  }

  /**
   * Helper method to convert data to CSV string
   */
  private convertToCSVString(
    data: any[],
    headers: { id: string; title: string }[],
  ): string {
    const headerRow = headers.map((h) => h.title).join(',');
    const dataRows = data
      .map((row) => {
        return headers
          .map((h) => {
            const value = row[h.id] || '';
            // Escape quotes and wrap in quotes if contains comma
            const escaped = String(value).replace(/"/g, '""');
            return escaped.includes(',') ? `"${escaped}"` : escaped;
          })
          .join(',');
      })
      .join('\n');

    return `${headerRow}\n${dataRows}`;
  }
}
