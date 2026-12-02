import React, { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { resolveMediaUrl } from '../../api/client';

export default function CartPage() {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeItem } = useCart();
  const [error, setError] = useState('');

  const handleQty = async (item, nextQty) => {
    setError('');
    try {
      await updateQuantity(item.product_id, nextQty);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async (item) => {
    setError('');
    try {
      await removeItem(item.product_id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Shopping Cart</h1>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/shop')}>
          Continue Shopping
        </Button>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      {cart.items.length === 0 ? (
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-10 text-center space-y-4">
            <img src="/logo.png" alt="Logo" className="w-16 h-16 rounded-2xl mx-auto opacity-80" />
            <div className="text-lg font-bold">Your Kalaikoodam Fibre cart is empty</div>
            <p className="text-sm text-slate-500">Browse our fibre and networking catalog to add items.</p>
            <Button variant="contained" onClick={() => navigate('/shop')}>
              Browse Products
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-3">
            {cart.items.map((item) => (
              <Card key={item.id} elevation={0} className="border border-slate-200 dark:border-slate-800">
                <CardContent className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={resolveMediaUrl(item.image_url) || '/logo.png'}
                      alt={item.product_name}
                      className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-sm sm:text-base truncate">{item.product_name}</div>
                      <div className="text-xs text-slate-500">
                        Unit Price: ₹{Number(item.selling_price).toFixed(2)}
                        {item.gst_percentage > 0 ? ` (+${item.gst_percentage}% GST)` : ''}
                      </div>
                      <div className="text-xs text-slate-500">
                        In Stock: {item.stock_quantity}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-lg">
                      <IconButton
                        size="small"
                        onClick={() => handleQty(item, item.quantity - 1)}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <span className="px-3 font-bold text-sm">{item.quantity}</span>
                      <IconButton
                        size="small"
                        disabled={item.quantity >= item.stock_quantity}
                        onClick={() => handleQty(item, item.quantity + 1)}
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <div className="font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
                        ₹{Number(item.line_total).toFixed(2)}
                      </div>
                    </div>

                    <IconButton color="error" onClick={() => handleRemove(item)}>
                      <DeleteOutlineIcon />
                    </IconButton>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card elevation={0} className="border border-slate-200 dark:border-slate-800 h-fit">
            <CardContent className="p-5 space-y-3">
              <h2 className="text-lg font-bold">Order Summary</h2>
              <Divider />
              <div className="flex justify-between text-sm">
                <span>Items ({cart.summary.totalQuantity})</span>
                <span>₹{Number(cart.summary.subtotalAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>GST</span>
                <span>₹{Number(cart.summary.gstAmount).toFixed(2)}</span>
              </div>
              <Divider />
              <div className="flex justify-between text-lg font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
                <span>Total</span>
                <span>₹{Number(cart.summary.totalAmount).toFixed(2)}</span>
              </div>
              <Button
                variant="contained"
                size="large"
                fullWidth
                startIcon={<ShoppingBagIcon />}
                onClick={() => navigate('/checkout')}
                sx={{ bgcolor: '#FB8500', '&:hover': { bgcolor: '#e07600' }, mt: 1 }}
              >
                Proceed to Checkout
              </Button>
              <Button variant="outlined" fullWidth onClick={() => navigate('/shop')}>
                Continue Shopping
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
