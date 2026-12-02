import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Snackbar,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../../api/client';
import { useCart } from '../../context/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/products/${id}`)
      .then((res) => {
        const p = res.data;
        setProduct(p);
        const firstImg = p.image_url || p.gallery_images?.[0] || '';
        setSelectedImage(firstImg);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <CircularProgress />
      </div>
    );
  }
  if (error || !product) {
    return <Alert severity="error">{error || 'Product not found'}</Alert>;
  }

  const allImages = Array.from(
    new Set([product.image_url, ...(product.gallery_images || [])].filter(Boolean))
  );
  const isOutOfStock = product.stock_quantity <= 0;

  const optionalSpecs = [
    { label: 'Brand', value: product.brand },
    { label: 'SKU', value: product.sku },
    { label: 'Barcode', value: product.barcode },
    { label: 'QR Code', value: product.qr_code },
    { label: 'Weight', value: product.weight },
    { label: 'Size', value: product.size },
    { label: 'Color', value: product.color },
    { label: 'GST %', value: product.gst_percentage !== null ? `${product.gst_percentage}%` : null },
  ].filter((s) => s.value !== null && s.value !== undefined && String(s.value).trim() !== '');

  const handleAddToCart = async () => {
    try {
      await addToCart(product.id, qty);
      setToast(`Added ${qty} × "${product.name}" to cart`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    navigate(`/checkout?buyNow=${product.id}&qty=${qty}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/shop')}>
        Back to Products
      </Button>

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-2 gap-7">
          {/* Images Gallery */}
          <div className="space-y-3">
            <div className="h-72 sm:h-80 rounded-2xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-800">
              <img
                src={resolveMediaUrl(selectedImage) || '/logo.png'}
                alt={product.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 shrink-0 ${
                      selectedImage === img ? 'border-[#0A5D5D]' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <img src={resolveMediaUrl(img)} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details & Buy Box */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {product.category_name && (
                <Chip size="small" label={product.category_name} color="primary" />
              )}
              <Chip
                size="small"
                label={product.stock_status}
                color={isOutOfStock ? 'error' : product.is_low_stock ? 'warning' : 'success'}
              />
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {product.name}
            </h1>

            <div className="text-3xl font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
              ₹{Number(product.selling_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              {product.gst_percentage > 0 && (
                <span className="text-xs font-medium text-slate-500 ml-2">
                  (+{product.gst_percentage}% GST)
                </span>
              )}
            </div>

            <div className="text-sm">
              Available Stock:{' '}
              <strong className={isOutOfStock ? 'text-red-600' : 'text-emerald-600'}>
                {isOutOfStock ? 'OUT OF STOCK (0)' : `${product.stock_quantity} unit(s)`}
              </strong>
            </div>

            {product.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {product.description}
              </p>
            )}

            {optionalSpecs.length > 0 && (
              <>
                <Divider />
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {optionalSpecs.map((spec) => (
                    <div key={spec.label} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                      <div className="text-slate-400">{spec.label}</div>
                      <div className="font-semibold">{spec.value}</div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <Divider />

            {/* Quantity & Action Buttons */}
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold">Quantity:</span>
              <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-lg">
                <IconButton
                  size="small"
                  disabled={isOutOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  <RemoveIcon fontSize="small" />
                </IconButton>
                <span className="px-4 font-bold text-sm">{qty}</span>
                <IconButton
                  size="small"
                  disabled={isOutOfStock || qty >= product.stock_quantity}
                  onClick={() => setQty((q) => Math.min(product.stock_quantity, q + 1))}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Button
                variant="outlined"
                size="large"
                disabled={isOutOfStock}
                startIcon={<AddShoppingCartIcon />}
                onClick={handleAddToCart}
              >
                Add To Cart
              </Button>
              <Button
                variant="contained"
                size="large"
                disabled={isOutOfStock}
                startIcon={<FlashOnIcon />}
                onClick={handleBuyNow}
                sx={{ bgcolor: isOutOfStock ? undefined : '#FB8500', '&:hover': { bgcolor: '#e07600' } }}
              >
                {isOutOfStock ? 'OUT OF STOCK' : 'Buy Now'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={2600}
        onClose={() => setToast('')}
        message={toast}
      />
    </div>
  );
}
