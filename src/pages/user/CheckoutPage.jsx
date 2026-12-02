import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  TextField,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest, downloadAuthenticatedFile } from '../../api/client';
import { useCart } from '../../context/CartContext';
import PaymentMethodSelector from '../../components/PaymentMethodSelector';

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

export default function CheckoutPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { cart, fetchCart } = useCart();

  const buyNowProductId = params.get('buyNow');
  const buyNowQty = Math.max(1, Number(params.get('qty') || 1));

  const [buyNowProduct, setBuyNowProduct] = useState(null);
  const [loading, setLoading] = useState(Boolean(buyNowProductId));
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentReference, setPaymentReference] = useState('');
  const [shippingNotes, setShippingNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (!buyNowProductId) {
      setBuyNowProduct(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    apiRequest(`/api/products/${buyNowProductId}`)
      .then((res) => setBuyNowProduct(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [buyNowProductId]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <CircularProgress />
      </div>
    );
  }

  if (placedOrder) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card elevation={0} className="border border-emerald-300 dark:border-emerald-800">
          <CardContent className="p-7 text-center space-y-4">
            <CheckCircleOutlineIcon color="success" sx={{ fontSize: 58 }} />
            <h1 className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              Order Placed Successfully!
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Inventory has been updated automatically and your invoice is ready.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left bg-[#F8F9FA] dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500">Order ID</div>
                <div className="font-bold text-sm">{placedOrder.order_number}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Invoice Number</div>
                <div className="font-bold text-sm">{placedOrder.invoice_number}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Transaction Number</div>
                <div className="font-bold text-xs break-all">{placedOrder.transaction_number}</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Chip label={`Amount: ₹${Number(placedOrder.total_amount).toFixed(2)}`} color="primary" />
              <Chip label={`Payment: ${placedOrder.payment_method} (${placedOrder.payment_status})`} />
              <Chip label={`Status: ${placedOrder.order_status}`} color="success" />
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <Button
                variant="contained"
                startIcon={<PictureAsPdfIcon />}
                onClick={() =>
                  downloadAuthenticatedFile(
                    `/api/orders/${placedOrder.id}/invoice`,
                    `${placedOrder.invoice_number}.pdf`
                  )
                }
              >
                Download PDF Invoice
              </Button>
              <Button variant="outlined" onClick={() => navigate('/orders')}>
                View Order History
              </Button>
              <Button variant="text" onClick={() => navigate('/shop')}>
                Continue Shopping
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  let itemsToOrder = [];
  let subtotal = 0;
  let gst = 0;
  let total = 0;

  if (buyNowProduct) {
    const unitPrice = Number(buyNowProduct.selling_price);
    const gstPct = Number(buyNowProduct.gst_percentage || 0);
    const lineSub = round2(unitPrice * buyNowQty);
    const lineGst = gstPct > 0 ? round2((lineSub * gstPct) / 100) : 0;
    const lineTotal = round2(lineSub + lineGst);
    itemsToOrder = [
      {
        id: buyNowProduct.id,
        product_name: buyNowProduct.name,
        quantity: buyNowQty,
        selling_price: unitPrice,
        line_total: lineTotal,
      },
    ];
    subtotal = lineSub;
    gst = lineGst;
    total = lineTotal;
  } else {
    itemsToOrder = cart.items;
    subtotal = cart.summary.subtotalAmount;
    gst = cart.summary.gstAmount;
    total = cart.summary.totalAmount;
  }

  if (itemsToOrder.length === 0) {
    return (
      <div className="max-w-lg mx-auto">
        <Alert severity="info" className="mb-4">
          Your cart is empty. Add products before checking out.
        </Alert>
        <Button variant="contained" onClick={() => navigate('/shop')}>
          Browse Products
        </Button>
      </div>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let res;
      if (buyNowProduct) {
        res = await apiRequest('/api/orders/buy-now', {
          method: 'POST',
          body: {
            productId: buyNowProduct.id,
            quantity: buyNowQty,
            paymentMethod,
            paymentReference,
            shippingNotes,
          },
        });
      } else {
        res = await apiRequest('/api/orders/checkout', {
          method: 'POST',
          body: {
            paymentMethod,
            paymentReference,
            shippingNotes,
          },
        });
        await fetchCart();
      }
      setPlacedOrder(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <h1 className="text-2xl font-extrabold">
        {buyNowProduct ? 'Express Checkout (Buy Now)' : 'Checkout'}
      </h1>

      {error && <Alert severity="error">{error}</Alert>}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
            <CardContent className="p-5">
              <PaymentMethodSelector
                value={paymentMethod}
                onChange={setPaymentMethod}
                paymentReference={paymentReference}
                onReferenceChange={setPaymentReference}
              />
            </CardContent>
          </Card>

          <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
            <CardContent className="p-5 space-y-3">
              <div className="text-sm font-bold">Delivery / Counter Notes (Optional)</div>
              <TextField
                fullWidth
                multiline
                rows={2}
                placeholder="Delivery address, site location, or pickup instructions..."
                value={shippingNotes}
                onChange={(e) => setShippingNotes(e.target.value)}
              />
            </CardContent>
          </Card>
        </div>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800 h-fit">
          <CardContent className="p-5 space-y-3">
            <h2 className="text-lg font-bold">Order Review</h2>
            <Divider />
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {itemsToOrder.map((it) => (
                <div key={it.id} className="flex justify-between text-xs">
                  <span>
                    {it.product_name} × <strong>{it.quantity}</strong>
                  </span>
                  <span className="font-semibold">₹{Number(it.line_total).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <Divider />
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>₹{Number(subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>GST</span>
              <span>₹{Number(gst).toFixed(2)}</span>
            </div>
            <Divider />
            <div className="flex justify-between text-lg font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
              <span>Grand Total</span>
              <span>₹{Number(total).toFixed(2)}</span>
            </div>
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={submitting}
              sx={{ bgcolor: '#FB8500', '&:hover': { bgcolor: '#e07600' } }}
            >
              {submitting ? 'Processing Order...' : 'Confirm & Place Order'}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
