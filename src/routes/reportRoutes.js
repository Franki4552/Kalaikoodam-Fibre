const express = require('express');
const reportService = require('../services/reportService');
const {
  exportReportToPdf,
  exportReportToExcel,
  exportReportToPpt,
} = require('../services/reportExportService');
const { REPORT_TYPES, REPORT_TITLES } = require('../domain/constants');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const { AppError } = require('../domain/validators');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/catalog', (_req, res) => {
  const list = Object.values(REPORT_TYPES).map((code) => ({
    code,
    title: REPORT_TITLES[code],
    formats: ['pdf', 'ppt', 'xlsx'],
  }));
  res.json({ success: true, data: list });
});

router.get('/:type', async (req, res, next) => {
  try {
    const report = await reportService.buildReport(req.params.type);
    res.json({ success: true, data: report });
  } catch (err) {
    next(err);
  }
});

router.get('/:type/export', async (req, res, next) => {
  try {
    const format = String(req.query.format || 'pdf').toLowerCase();
    const report = await reportService.buildReport(req.params.type);
    const fileBase = `Kalaikoodam-Fibre-${report.reportType}-${new Date().toISOString().slice(0, 10)}`;

    if (format === 'pdf') {
      const buffer = await exportReportToPdf(report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.pdf"`);
      return res.send(buffer);
    }

    if (format === 'xlsx' || format === 'excel') {
      const buffer = await exportReportToExcel(report);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.xlsx"`);
      return res.send(buffer);
    }

    if (format === 'ppt' || format === 'pptx') {
      const buffer = await exportReportToPpt(report);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.pptx"`);
      return res.send(buffer);
    }

    return next(new AppError('Export format must be pdf, ppt, or xlsx', 400));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
