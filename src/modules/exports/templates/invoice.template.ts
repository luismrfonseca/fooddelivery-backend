import PDFDocument from 'pdfkit';

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  dueDate?: string;
  recipient: {
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  items: Array<{
    description: string;
    quantity?: number;
    unitPrice?: number;
    amount: number;
  }>;
  subtotal: number;
  tax?: number;
  total: number;
  notes?: string;
  periodStart?: string;
  periodEnd?: string;
}

export class InvoiceTemplate {
  /**
   * Generate PDF invoice
   */
  static generate(doc: PDFDocument, data: InvoiceData) {
    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;
    const margin = 50;

    // Header
    doc
      .fontSize(24)
      .font('Helvetica-Bold')
      .text('INVOICE', margin, margin, { align: 'left' });

    // Company Info (right side)
    doc
      .fontSize(10)
      .font('Helvetica')
      .text('Food Delivery Platform', pageWidth - margin - 150, margin, {
        width: 150,
        align: 'right',
      })
      .text('support@fooddelivery.com', pageWidth - margin - 150, null, {
        width: 150,
        align: 'right',
      })
      .text('(555) 123-4567', pageWidth - margin - 150, null, {
        width: 150,
        align: 'right',
      });

    // Invoice Details
    let yPos = margin + 80;

    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text('Invoice Number:', margin, yPos)
      .font('Helvetica')
      .text(data.invoiceNumber, margin + 120, yPos);

    yPos += 20;
    doc
      .font('Helvetica-Bold')
      .text('Date:', margin, yPos)
      .font('Helvetica')
      .text(data.date, margin + 120, yPos);

    if (data.periodStart && data.periodEnd) {
      yPos += 20;
      doc
        .font('Helvetica-Bold')
        .text('Period:', margin, yPos)
        .font('Helvetica')
        .text(`${data.periodStart} to ${data.periodEnd}`, margin + 120, yPos);
    }

    // Recipient Info
    yPos += 40;
    doc.fontSize(12).font('Helvetica-Bold').text('Bill To:', margin, yPos);

    yPos += 20;
    doc
      .fontSize(10)
      .font('Helvetica')
      .text(data.recipient.name, margin, yPos);

    if (data.recipient.email) {
      yPos += 15;
      doc.text(data.recipient.email, margin, yPos);
    }

    if (data.recipient.phone) {
      yPos += 15;
      doc.text(data.recipient.phone, margin, yPos);
    }

    if (data.recipient.address) {
      yPos += 15;
      doc.text(data.recipient.address, margin, yPos, { width: 300 });
    }

    // Items Table
    yPos += 50;
    const tableTop = yPos;
    const descriptionX = margin;
    const quantityX = pageWidth - 300;
    const priceX = pageWidth - 200;
    const amountX = pageWidth - 100;

    // Table Header
    doc
      .fontSize(10)
      .font('Helvetica-Bold')
      .text('Description', descriptionX, tableTop)
      .text('Qty', quantityX, tableTop)
      .text('Price', priceX, tableTop)
      .text('Amount', amountX, tableTop);

    // Line under header
    yPos += 20;
    doc
      .moveTo(margin, yPos)
      .lineTo(pageWidth - margin, yPos)
      .stroke();

    // Table Items
    yPos += 10;
    doc.font('Helvetica');

    data.items.forEach((item) => {
      yPos += 20;

      // Check if we need a new page
      if (yPos > pageHeight - 150) {
        doc.addPage();
        yPos = margin;
      }

      doc.text(item.description, descriptionX, yPos, { width: 250 });

      if (item.quantity) {
        doc.text(item.quantity.toString(), quantityX, yPos);
      }

      if (item.unitPrice) {
        doc.text(`$${item.unitPrice.toFixed(2)}`, priceX, yPos);
      }

      doc.text(`$${item.amount.toFixed(2)}`, amountX, yPos);
    });

    // Totals
    yPos += 40;
    doc
      .moveTo(margin, yPos)
      .lineTo(pageWidth - margin, yPos)
      .stroke();

    yPos += 20;
    doc
      .font('Helvetica-Bold')
      .text('Subtotal:', priceX - 50, yPos)
      .text(`$${data.subtotal.toFixed(2)}`, amountX, yPos);

    if (data.tax) {
      yPos += 20;
      doc
        .text('Tax:', priceX - 50, yPos)
        .text(`$${data.tax.toFixed(2)}`, amountX, yPos);
    }

    yPos += 20;
    doc
      .fontSize(12)
      .text('Total:', priceX - 50, yPos)
      .text(`$${data.total.toFixed(2)}`, amountX, yPos);

    // Notes
    if (data.notes) {
      yPos += 50;
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Notes:', margin, yPos)
        .font('Helvetica')
        .text(data.notes, margin, yPos + 15, { width: pageWidth - 2 * margin });
    }

    // Footer
    doc
      .fontSize(8)
      .font('Helvetica')
      .text(
        'Thank you for your business!',
        margin,
        pageHeight - 50,
        { align: 'center', width: pageWidth - 2 * margin },
      );
  }
}
