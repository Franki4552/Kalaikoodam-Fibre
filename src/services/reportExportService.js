const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const PptxGenJS = require('pptxgenjs');
const { getLogoBuffer, getLogoBase64DataUri } = require('../utils/logoHelper');

function drawPdfHeader(doc, report) {
  const logoBuffer = getLogoBuffer();
  const pageWidth = doc.page.width - 72;

  doc.rect(36, 30, pageWidth, 74).fill('#0A5D5D');
  if (logoBuffer) {
    try {
      doc.image(logoBuffer, 48, 39, { width: 54, height: 54 });
    } catch {
      // ignore if custom image cannot be embedded
    }
  }

  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(18).text(report.companyName, 114, 41);
  doc.fillColor('#FFB703').font('Helvetica-Bold').fontSize(12).text(report.reportName, 114, 64);

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica')
    .fontSize(9.5)
    .text(`Generated Date: ${report.generatedDate}`, 350, 44, { width: pageWidth - 324, align: 'right' })
    .text(`Generated Time: ${report.generatedTime}`, 350, 60, { width: pageWidth - 324, align: 'right' })
    .text(`Records: ${report.rows.length}`, 350, 76, { width: pageWidth - 324, align: 'right' });
}

async function exportReportToPdf(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - 72;
    drawPdfHeader(doc, report);

    // Summary Cards Strip
    let y = 116;
    if (report.summary && report.summary.length > 0) {
      const cardGap = 10;
      const cardW = (pageWidth - cardGap * (report.summary.length - 1)) / report.summary.length;
      report.summary.forEach((card, idx) => {
        const x = 36 + idx * (cardW + cardGap);
        doc.roundedRect(x, y, cardW, 44, 5).fill('#F8F9FA').stroke('#CBD5E1');
        doc.fillColor('#64748B').font('Helvetica').fontSize(8.5).text(card.label, x + 10, y + 8, { width: cardW - 20 });
        doc.fillColor('#0A5D5D').font('Helvetica-Bold').fontSize(11.5).text(String(card.value), x + 10, y + 22, {
          width: cardW - 20,
          ellipsis: true,
        });
      });
      y += 56;
    }

    const colCount = Math.max(report.columns.length, 1);
    const colWidth = pageWidth / colCount;

    const drawTableHeader = (topY) => {
      doc.rect(36, topY, pageWidth, 24).fill('#0A5D5D');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
      report.columns.forEach((col, i) => {
        doc.text(col.label, 40 + i * colWidth, topY + 7, { width: colWidth - 8, ellipsis: true });
      });
      return topY + 24;
    };

    y = drawTableHeader(y);

    if (report.rows.length === 0) {
      doc.rect(36, y, pageWidth, 32).fill('#FFFFFF').stroke('#E2E8F0');
      doc.fillColor('#64748B').font('Helvetica').fontSize(10).text('No records available for this report period.', 44, y + 10);
    } else {
      report.rows.forEach((row, rIdx) => {
        if (y > doc.page.height - 64) {
          doc.addPage();
          drawPdfHeader(doc, report);
          y = drawTableHeader(116);
        }
        const bg = rIdx % 2 === 0 ? '#FFFFFF' : '#F8F9FA';
        doc.rect(36, y, pageWidth, 22).fill(bg).stroke('#E2E8F0');
        doc.fillColor('#1E293B').font('Helvetica').fontSize(8.5);
        report.columns.forEach((col, i) => {
          const val = row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '-';
          doc.text(val, 40 + i * colWidth, y + 6, { width: colWidth - 8, ellipsis: true });
        });
        y += 22;
      });
    }

    doc.end();
  });
}

async function exportReportToExcel(report) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = report.companyName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(report.reportName.slice(0, 31));
  const totalCols = Math.max(report.columns.length, 4);

  const logoBuffer = getLogoBuffer();
  if (logoBuffer) {
    try {
      const imageId = workbook.addImage({ buffer: logoBuffer, extension: 'png' });
      sheet.addImage(imageId, {
        tl: { col: 0, row: 0 },
        ext: { width: 58, height: 58 },
      });
    } catch {
      // continue gracefully
    }
  }

  // Report Header Block
  sheet.mergeCells(1, 2, 1, totalCols);
  sheet.getCell(1, 2).value = report.companyName;
  sheet.getCell(1, 2).font = { size: 16, bold: true, color: { argb: 'FF0A5D5D' } };

  sheet.mergeCells(2, 2, 2, totalCols);
  sheet.getCell(2, 2).value = report.reportName;
  sheet.getCell(2, 2).font = { size: 13, bold: true, color: { argb: 'FFFB8500' } };

  sheet.mergeCells(3, 2, 3, totalCols);
  sheet.getCell(3, 2).value = `Generated Date: ${report.generatedDate}   |   Generated Time: ${report.generatedTime}`;
  sheet.getCell(3, 2).font = { size: 10, color: { argb: 'FF475569' } };

  sheet.getRow(1).height = 22;
  sheet.getRow(2).height = 20;
  sheet.getRow(3).height = 18;

  // Summary strip
  let currentRow = 5;
  if (report.summary && report.summary.length > 0) {
    const summaryRow = sheet.getRow(currentRow);
    report.summary.forEach((card, idx) => {
      const cell = summaryRow.getCell(idx + 1);
      cell.value = `${card.label}: ${card.value}`;
      cell.font = { bold: true, size: 10, color: { argb: 'FF0A5D5D' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
    currentRow += 2;
  }

  // Table Headers
  const headerRow = sheet.getRow(currentRow);
  report.columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.label;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A5D5D' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });
  headerRow.height = 24;
  currentRow += 1;

  // Data Rows
  report.rows.forEach((row, rIdx) => {
    const dataRow = sheet.getRow(currentRow);
    report.columns.forEach((col, cIdx) => {
      const cell = dataRow.getCell(cIdx + 1);
      const val = row[col.key] !== undefined && row[col.key] !== null ? row[col.key] : '-';
      cell.value = val;
      if (rIdx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F9FA' } };
      }
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
    currentRow += 1;
  });

  // Auto-size columns
  report.columns.forEach((col, idx) => {
    let maxLen = col.label.length + 4;
    for (const r of report.rows) {
      const len = String(r[col.key] ?? '').length + 3;
      if (len > maxLen) maxLen = len;
    }
    sheet.getColumn(idx + 1).width = Math.min(Math.max(maxLen, 14), 40);
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

async function exportReportToPpt(report) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = report.companyName;
  pptx.title = `${report.companyName} - ${report.reportName}`;

  const logoDataUri = getLogoBase64DataUri();

  const addSlideHeader = (slide) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 1.05,
      fill: { color: '0A5D5D' },
    });
    if (logoDataUri) {
      slide.addImage({
        data: logoDataUri,
        x: 0.35,
        y: 0.16,
        w: 0.72,
        h: 0.72,
      });
    }
    slide.addText(report.companyName, {
      x: 1.22,
      y: 0.15,
      w: 6.5,
      h: 0.4,
      fontSize: 20,
      bold: true,
      color: 'FFFFFF',
    });
    slide.addText(report.reportName, {
      x: 1.22,
      y: 0.54,
      w: 6.5,
      h: 0.35,
      fontSize: 13,
      bold: true,
      color: 'FFB703',
    });
    slide.addText(`Generated Date: ${report.generatedDate}\nGenerated Time: ${report.generatedTime}`, {
      x: 8.8,
      y: 0.2,
      w: 4.15,
      h: 0.65,
      fontSize: 10.5,
      color: 'FFFFFF',
      align: 'right',
    });
  };

  // Slide 1: Summary & first chunk
  const rowsPerSlide = 10;
  const totalPages = Math.max(1, Math.ceil(report.rows.length / rowsPerSlide));

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx += 1) {
    const slide = pptx.addSlide();
    addSlideHeader(slide);

    let tableStartY = 1.28;

    if (pageIdx === 0 && report.summary && report.summary.length > 0) {
      const cardCount = report.summary.length;
      const gap = 0.22;
      const totalW = 12.53;
      const cardW = (totalW - gap * (cardCount - 1)) / cardCount;

      report.summary.forEach((card, idx) => {
        const x = 0.4 + idx * (cardW + gap);
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 1.25,
          w: cardW,
          h: 0.92,
          fill: { color: 'F8F9FA' },
          line: { color: 'CBD5E1', width: 1 },
        });
        slide.addText(card.label, {
          x: x + 0.14,
          y: 1.33,
          w: cardW - 0.28,
          h: 0.26,
          fontSize: 10,
          color: '64748B',
        });
        slide.addText(String(card.value), {
          x: x + 0.14,
          y: 1.62,
          w: cardW - 0.28,
          h: 0.42,
          fontSize: 15,
          bold: true,
          color: '0A5D5D',
        });
      });

      tableStartY = 2.38;
    }

    const slice = report.rows.slice(pageIdx * rowsPerSlide, (pageIdx + 1) * rowsPerSlide);
    if (slice.length === 0) {
      slide.addText('No data records matched this report.', {
        x: 0.4,
        y: tableStartY + 0.4,
        w: 12.5,
        h: 0.6,
        fontSize: 14,
        color: '64748B',
        align: 'center',
      });
    } else {
      const headerRow = report.columns.map((c) => ({
        text: c.label,
        options: { bold: true, color: 'FFFFFF', fill: { color: '0A5D5D' }, fontSize: 10 },
      }));

      const dataRows = slice.map((r, rIdx) =>
        report.columns.map((c) => ({
          text: r[c.key] !== undefined && r[c.key] !== null ? String(r[c.key]) : '-',
          options: {
            fill: { color: rIdx % 2 === 0 ? 'FFFFFF' : 'F8F9FA' },
            color: '1E293B',
            fontSize: 9.5,
          },
        }))
      );

      slide.addTable([headerRow, ...dataRows], {
        x: 0.4,
        y: tableStartY,
        w: 12.53,
        border: { pt: 0.5, color: 'CBD5E1' },
        rowH: 0.38,
        valign: 'middle',
      });
    }

    slide.addText(`Kalaikoodam Fibre | Page ${pageIdx + 1} of ${totalPages}`, {
      x: 0.4,
      y: 7.08,
      w: 12.53,
      h: 0.28,
      fontSize: 9,
      color: '64748B',
      align: 'right',
    });
  }

  return pptx.write({ outputType: 'nodebuffer' });
}

module.exports = {
  exportReportToPdf,
  exportReportToExcel,
  exportReportToPpt,
};
