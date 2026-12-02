import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { useNavigate } from 'react-router-dom';
import { apiRequest, downloadAuthenticatedFile } from '../../api/client';

export default function UserOrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/orders')
      .then((res) => setOrders(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadInvoice = async (order) => {
    try {
      await downloadAuthenticatedFile(`/api/orders/${order.id}/invoice`, `${order.invoice_number}.pdf`);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <CircularProgress />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">My Orders & Purchase History</h1>
          <p className="text-sm text-slate-500">
            View all purchased products, payment records, and download Kalaikoodam Fibre PDF invoices
          </p>
        </div>
        <Button variant="outlined" onClick={() => navigate('/shop')}>
          Shop More Products
        </Button>
      </div>

      {error && <Alert severity="error">{error}</Alert>}

      {orders.length === 0 ? (
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-10 text-center space-y-3">
            <div className="text-lg font-bold">No purchases found yet</div>
            <p className="text-sm text-slate-500">Once you place an order, it will appear here with a PDF invoice.</p>
            <Button variant="contained" onClick={() => navigate('/shop')}>
              Browse Catalog
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} elevation={0} className="border border-slate-200 dark:border-slate-800">
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-base">{order.order_number}</div>
                    <div className="text-xs text-slate-500">
                      Invoice: <strong>{order.invoice_number}</strong> · Txn:{' '}
                      <span>{order.transaction_number}</span> ·{' '}
                      {new Date(order.created_at).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip
                      size="small"
                      label={`${order.payment_method} · ${order.payment_status}`}
                      color={order.payment_status === 'PAID' ? 'success' : 'warning'}
                    />
                    <Chip size="small" label={order.order_status} color="primary" variant="outlined" />
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<PictureAsPdfIcon />}
                      onClick={() => handleDownloadInvoice(order)}
                    >
                      Download Invoice
                    </Button>
                  </div>
                </div>

                <Divider />

                <div className="space-y-1.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.product_name} × <strong>{item.quantity}</strong>{' '}
                        <span className="text-xs text-slate-500">(@ ₹{Number(item.unit_price).toFixed(2)})</span>
                      </span>
                      <span className="font-semibold">₹{Number(item.line_total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <Divider />

                <div className="flex justify-between items-center text-base font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
                  <span>Total Amount</span>
                  <span>₹{Number(order.total_amount).toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
