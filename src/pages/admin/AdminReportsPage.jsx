import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import SlideshowIcon from '@mui/icons-material/Slideshow';
import TableViewIcon from '@mui/icons-material/TableView';
import { apiRequest, downloadAuthenticatedFile } from '../../api/client';

const REPORT_LIST = [
  { code: 'daily', label: 'Daily Report' },
  { code: 'weekly', label: 'Weekly Report' },
  { code: 'monthly', label: 'Monthly Report' },
  { code: 'yearly', label: 'Yearly Report' },
  { code: 'inventory', label: 'Inventory Report' },
  { code: 'stock', label: 'Stock Report' },
  { code: 'revenue', label: 'Revenue Report' },
  { code: 'profit', label: 'Profit Report' },
  { code: 'product-sales', label: 'Product Sales Report' },
  { code: 'low-stock', label: 'Low Stock Report' },
  { code: 'out-of-stock', label: 'Out Of Stock Report' },
  { code: 'user-purchase', label: 'User Purchase Report' },
];

export default function AdminReportsPage() {
  const [selectedType, setSelectedType] = useState('daily');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  const loadReport = async (type) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/api/reports/${type}`);
      setReport(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(selectedType);
  }, [selectedType]);

  const handleExport = async (format) => {
    setDownloading(format);
    setError('');
    try {
      const ext = format === 'ppt' ? 'pptx' : format;
      await downloadAuthenticatedFile(
        `/api/reports/${selectedType}/export?format=${format}`,
        `Kalaikoodam-Fibre-${selectedType}.${ext}`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Business Reports & Exports</h1>
        <p className="text-sm text-slate-500">
          Generate and download all 12 Kalaikoodam Fibre reports in PDF, PPT, and Excel formats with branded headers
        </p>
      </div>

      {error && <Alert severity="error">{error}</Alert>}

      {/* Report Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
        {REPORT_LIST.map((r) => {
          const active = selectedType === r.code;
          return (
            <button
              key={r.code}
              type="button"
              onClick={() => setSelectedType(r.code)}
              className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition ${
                active
                  ? 'bg-[#0A5D5D] text-white border-[#0A5D5D] shadow-sm'
                  : 'bg-white dark:bg-[#111E22] border-slate-200 dark:border-slate-800 hover:border-[#0A5D5D]'
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <CircularProgress />
        </div>
      ) : report ? (
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800 overflow-hidden">
          {/* Mandatory Branded Report Header */}
          <div className="bg-[#0A5D5D] text-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/logo.png"
                alt="Kalaikoodam Fibre Logo"
                className="w-12 h-12 rounded-xl border border-[#FFB703]/60"
              />
              <div>
                <div className="text-lg font-extrabold">{report.companyName}</div>
                <div className="text-sm font-semibold text-[#FFB703]">{report.reportName}</div>
                <div className="text-xs text-teal-100 mt-0.5">
                  Generated Date: {report.generatedDate} · Generated Time: {report.generatedTime}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="contained"
                size="small"
                color="error"
                disabled={Boolean(downloading)}
                startIcon={<PictureAsPdfIcon />}
                onClick={() => handleExport('pdf')}
              >
                {downloading === 'pdf' ? 'Generating...' : 'Download PDF'}
              </Button>
              <Button
                variant="contained"
                size="small"
                disabled={Boolean(downloading)}
                startIcon={<SlideshowIcon />}
                onClick={() => handleExport('ppt')}
                sx={{ bgcolor: '#FB8500', '&:hover': { bgcolor: '#e07600' } }}
              >
                {downloading === 'ppt' ? 'Generating...' : 'Download PPT'}
              </Button>
              <Button
                variant="contained"
                size="small"
                color="success"
                disabled={Boolean(downloading)}
                startIcon={<TableViewIcon />}
                onClick={() => handleExport('xlsx')}
              >
                {downloading === 'xlsx' ? 'Generating...' : 'Download Excel'}
              </Button>
            </div>
          </div>

          <CardContent className="p-5 space-y-4">
            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {report.summary.map((item) => (
                <div
                  key={item.label}
                  className="p-3 rounded-xl bg-[#F8F9FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <div className="text-xs text-slate-500">{item.label}</div>
                  <div className="text-base font-extrabold text-[#0A5D5D] dark:text-[#FFB703] mt-0.5">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Report Table */}
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow className="bg-slate-50 dark:bg-slate-900">
                    {report.columns.map((col) => (
                      <TableCell key={col.key} className="font-bold">
                        {col.label}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {report.rows.map((row, idx) => (
                    <TableRow key={idx} hover>
                      {report.columns.map((col) => (
                        <TableCell key={col.key}>
                          {row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '-'}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                  {report.rows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={report.columns.length} align="center" className="py-8 text-slate-400">
                        No records available for this report.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
