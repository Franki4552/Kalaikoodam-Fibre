const PDFDocument = require('pdfkit');
const { getLogoBuffer } = require('../utils/logoHelper');

function formatCurrency(value) {
  return `INR ${Number(value || 0).toFixed(2)}`;
}

function generateInvoicePdfBuffer(order) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const logoBuffer = getLogoBuffer();
    const pageWidth = doc.page.width - 80;

    // Brand Header Banner
    doc.rect(40, 36, pageWidth, 82).fill('#0A5D5D');
    if (logoBuffer) {
      try {
        doc.image(logoBuffer, 54, 47, { width: 58, height: 58 });
      } catch {
        // continue gracefully if custom image cannot be embedded
      }
    }

    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('Kalaikoodam Fibre', 126, 49);
    doc
      .fillColor('#FFB703')
      .font('Helvetica')
      .fontSize(10)
      .text('TAX / RETAIL SALES INVOICE', 126, 77);

    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`Invoice #: ${order.invoice_number}`, 350, 50, { width: 190, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .text(`Order #: ${order.order_number}`, 350, 68, { width: 190, align: 'right' })
      .text(`Txn #: ${order.transaction_number}`, 350, 84, { width: 190, align: 'right' });

    // Metadata Boxes
    const metaTop = 136;
    doc.roundedRect(40, metaTop, pageWidth / 2 - 8, 86, 6).fill('#F8F9FA').stroke('#CBD5E1');
    doc.roundedRect(40 + pageWidth / 2 + 8, metaTop, pageWidth / 2 - 8, 86, 6).fill('#F8F9FA').stroke('#CBD5E1');

    doc.fillColor('#0A5D5D').font('Helvetica-Bold').fontSize(10).text('BILLED TO', 54, metaTop + 12);
    doc.fillColor('#1E293B').font('Helvetica-Bold').fontSize(11).text(order.customer_username, 54, metaTop + 29);
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(9.5)
      .text(`Order Status: ${order.order_status}`, 54, metaTop + 48)
      .text(order.shipping_notes ? `Notes: ${order.shipping_notes}` : 'Customer Purchase Order', 54, metaTop + 63, {
        width: pageWidth / 2 - 36,
      });

    const rightX = 40 + pageWidth / 2 + 22;
    const orderDate = new Date(order.created_at);
    doc.fillColor('#0A5D5D').font('Helvetica-Bold').fontSize(10).text('INVOICE DETAILS', rightX, metaTop + 12);
    doc
      .fillColor('#1E293B')
      .font('Helvetica')
      .fontSize(9.5)
      .text(`Date: ${orderDate.toLocaleDateString('en-IN')}`, rightX, metaTop + 30)
      .text(`Time: ${orderDate.toLocaleTimeString('en-IN')}`, rightX, metaTop + 45)
      .text(`Payment Method: ${order.payment_method}`, rightX, metaTop + 60)
      .text(`Payment Status: ${order.payment_status}`, rightX, metaTop + 74);

    // Table Header
    let y = 242;
    doc.rect(40, y, pageWidth, 26).fill('#0A5D5D');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9.5);
    doc.text('#', 48, y + 8, { width: 24 });
    doc.text('Product Description', 74, y + 8, { width: 195 });
    doc.text('Qty', 274, y + 8, { width: 42, align: 'right' });
    doc.text('Unit Price', 322, y + 8, { width: 75, align: 'right' });
    doc.text('GST', 402, y + 8, { width: 58, align: 'right' });
    doc.text('Total', 466, y + 8, { width: 80, align: 'right' });

    y += 26;

    // Table Rows
    order.items.forEach((item, index) => {
      if (y > 700) {
        doc.addPage();
        y = 48;
      }
      const rowBg = index % 2 === 0 ? '#FFFFFF' : '#F8F9FA';
      doc.rect(40, y, pageWidth, 26).fill(rowBg).stroke('#E2E8F0');
      doc.fillColor('#1E293B').font('Helvetica').fontSize(9.5);
      doc.text(String(index + 1), 48, y + 8, { width: 24 });
      doc.text(item.product_name, 74, y + 8, { width: 195, ellipsis: true });
      doc.text(String(item.quantity), 274, y + 8, { width: 42, align: 'right' });
      doc.text(formatCurrency(item.unit_price), 322, y + 8, { width: 75, align: 'right' });
      doc.text(
        item.gst_percentage > 0 ? `${item.gst_percentage}% (${Number(item.gst_amount).toFixed(2)})` : '-',
        402,
        y + 8,
        { width: 58, align: 'right' }
      );
      doc.font('Helvetica-Bold').text(formatCurrency(item.line_total), 466, y + 8, { width: 80, align: 'right' });
      y += 26;
    });

    // Totals Block
    y += 16;
    if (y > 680) {
      doc.addPage();
      y = 48;
    }

    const boxX = 330;
    const boxW = pageWidth - (boxX - 40);
    doc.roundedRect(boxX, y, boxW, 84, 6).fill('#F8F9FA').stroke('#CBD5E1');
    doc.fillColor('#334155').font('Helvetica').fontSize(10);
    doc.text('Subtotal:', boxX + 14, y + 14);
    doc.text(formatCurrency(order.subtotal_amount), boxX + 90, y + 14, { width: boxW - 104, align: 'right' });

    doc.text('GST Total:', boxX + 14, y + 32);
    doc.text(formatCurrency(order.gst_amount), boxX + 90, y + 32, { width: boxW - 104, align: 'right' });

    doc.rect(boxX + 10, y + 52, boxW - 20, 24).fill('#0A5D5D');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
    doc.text('GRAND TOTAL:', boxX + 16, y + 58);
    doc.fillColor('#FFB703').text(formatCurrency(order.total_amount), boxX + 100, y + 58, {
      width: boxW - 116,
      align: 'right',
    });

    // Footer
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(9)
      .text(
        'Thank you for your business with Kalaikoodam Fibre! This is a computer-generated invoice.',
        40,
        760,
        { width: pageWidth, align: 'center' }
      );

    doc.end();
  });
}

module.exports = {
  generateInvoicePdfBuffer,
};
