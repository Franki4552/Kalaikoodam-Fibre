import React from 'react';
import { Button, Card, CardContent, Chip } from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import FlashOnIcon from '@mui/icons-material/FlashOn';
import InventoryIcon from '@mui/icons-material/Inventory';
import { useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';

export default function ProductCard({ product, onAddToCart, onBuyNow, busy = false }) {
  const navigate = useNavigate();
  const isOutOfStock = product.stock_quantity <= 0;
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity <= (product.low_stock_threshold ?? 5);
  const imgUrl = resolveMediaUrl(product.image_url || product.gallery_images?.[0]);

  return (
    <Card
      elevation={0}
      className="flex flex-col h-full border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-all duration-200 overflow-hidden bg-white dark:bg-[#111E22]"
    >
      <div
        onClick={() => navigate(`/shop/product/${product.id}`)}
        className="relative h-48 bg-slate-100 dark:bg-slate-900 flex items-center justify-center cursor-pointer overflow-hidden group"
      >
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
            <img src="/logo.png" alt="Kalaikoodam Fibre" className="w-14 h-14 rounded-xl opacity-75 mb-2" />
            <span className="text-xs font-medium">Kalaikoodam Fibre</span>
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
          {product.category_name && (
            <Chip
              size="small"
              label={product.category_name}
              sx={{
                bgcolor: 'rgba(10, 93, 93, 0.9)',
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.7rem',
              }}
            />
          )}
        </div>

        <div className="absolute top-2.5 right-2.5">
          <Chip
            size="small"
            label={isOutOfStock ? 'OUT OF STOCK' : isLowStock ? 'LOW STOCK' : 'IN STOCK'}
            color={isOutOfStock ? 'error' : isLowStock ? 'warning' : 'success'}
            sx={{ fontWeight: 700, fontSize: '0.7rem' }}
          />
        </div>
      </div>

      <CardContent className="flex-1 flex flex-col justify-between p-4">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/shop/product/${product.id}`)}
            className="text-left w-full font-semibold text-base text-slate-900 dark:text-white hover:text-[#0A5D5D] dark:hover:text-[#FFB703] line-clamp-2 mb-1.5"
          >
            {product.name}
          </button>

          {product.brand && (
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              Brand: <span className="font-medium">{product.brand}</span>
            </div>
          )}

          <div className="flex items-baseline justify-between gap-2 my-2">
            <div>
              <span className="text-xl font-extrabold text-[#0A5D5D] dark:text-[#FFB703]">
                ₹{Number(product.selling_price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              {product.gst_percentage > 0 && (
                <span className="text-[11px] text-slate-500 ml-1">+{product.gst_percentage}% GST</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 mb-3">
            <InventoryIcon sx={{ fontSize: 15 }} color={isOutOfStock ? 'error' : 'primary'} />
            <span>
              Available Qty:{' '}
              <strong className={isOutOfStock ? 'text-red-600 dark:text-red-400' : ''}>
                {product.stock_quantity}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button
            variant="outlined"
            color="primary"
            size="small"
            disabled={isOutOfStock || busy}
            startIcon={<AddShoppingCartIcon />}
            onClick={() => onAddToCart(product)}
            fullWidth
          >
            Add To Cart
          </Button>
          <Button
            variant="contained"
            size="small"
            disabled={isOutOfStock || busy}
            startIcon={<FlashOnIcon />}
            onClick={() => onBuyNow(product)}
            fullWidth
            sx={{
              bgcolor: isOutOfStock ? undefined : '#FB8500',
              '&:hover': { bgcolor: '#e07600' },
            }}
          >
            Buy Now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
