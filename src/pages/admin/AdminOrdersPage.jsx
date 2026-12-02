import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { apiRequest, downloadAuthenticatedFile } from '../../api/client';

const ORDER_STATUSES = ['CONFIRMED', 'PROCESSING', 'DISPATCHED', 'DELIVERED', 'CANCELLED'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadOrders = async () => {
    try {
      const res = await apiRequest('/api/orders');
      setOrders(res.data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleMarkPaid = async (order) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/orders/${order.id}/mark-paid`, {
        method: 'PATCH',
        body: {},
      });
      setSuccess(`Order ${order.order_number} marked as PAID.`);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (order, newStatus) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        body: { orderStatus: newStatus },
      });
      setSuccess(`Order ${order.order_number} updated to ${newStatus}.`);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      await downloadAuthenticatedFile(`/api/orders/${order.id}/invoice`, `${order.invoice_number}.pdf`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Sales History & Order Management</h1>
        <p className="text-sm text-slate-500">
          Track all customer orders, mark payments settled, update fulfillment status, and download invoices
        </p>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert>}

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow className="bg-slate-50 dark:bg-slate-900">
                  <TableCell>Order / Invoice / Txn</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Items</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell>Payment</TableCell>
                  <TableCell>Order Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id} hover>
                    <TableCell>
                      <div className="font-bold text-sm">{o.order_number}</div>
                      <div className="text-xs text-slate-500">{o.invoice_number}</div>
                      <div className="text-[11px] text-slate-400">{o.transaction_number}</div>
                    </TableCell>
                    <TableCell className="font-semibold">{o.customer_username}</TableCell>
                    <TableCell>
                      <div className="text-xs space-y-0.5 max-w-xs">
                        {o.items.map((it) => (
                          <div key={it.id}>
                            {it.product_name} × <strong>{it.quantity}</strong> (₹{Number(it.unit_price).toFixed(2)})
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      {new Date(o.created_at).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell align="right" className="font-bold text-[#0A5D5D] dark:text-[#FFB703]">
                      ₹{Number(o.total_amount).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="text-xs font-medium">{o.payment_method}</div>
                        <Chip
                          size="small"
                          label={o.payment_status}
                          color={o.payment_status === 'PAID' ? 'success' : 'warning'}
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <FormControl size="small" sx={{ minWidth: 130 }}>
                        <Select
                          value={o.order_status}
                          onChange={(e) => handleStatusChange(o, e.target.value)}
                          sx={{ fontSize: '0.78rem' }}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <MenuItem key={st} value={st} sx={{ fontSize: '0.8rem' }}>
                              {st}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell align="right">
                      <div className="inline-flex gap-1.5 flex-wrap justify-end">
                        {o.payment_status !== 'PAID' && o.order_status !== 'CANCELLED' && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<CheckCircleIcon />}
                            onClick={() => handleMarkPaid(o)}
                          >
                            Mark Paid
                          </Button>
                        )}
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<PictureAsPdfIcon />}
                          onClick={() => handleDownloadInvoice(o)}
                        >
                          Invoice
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" className="py-10 text-slate-400">
                      No orders placed yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </div>
  );
}
