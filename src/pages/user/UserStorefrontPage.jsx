import React, { useEffect, useState } from 'react';
import {
  Alert,
  Chip,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useCart } from '../../context/CartContext';
import ProductCard from '../../components/ProductCard';

export default function UserStorefrontPage() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const loadStore = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (categoryId) params.set('categoryId', categoryId);
      if (stockFilter) params.set('stockStatus', stockFilter);
      if (sort) params.set('sort', sort);

      const [pRes, cRes] = await Promise.all([
        apiRequest(`/api/products?${params.toString()}`),
        apiRequest('/api/categories'),
      ]);
      setProducts(pRes.data);
      setCategories(cRes.data);
    } catch (err) {
      setToast({ open: true, message: err.message, severity: 'error' });
    }
  };

  useEffect(() => {
    loadStore();
  }, [search, categoryId, stockFilter, sort]);

  const handleAddToCart = async (product) => {
    setBusy(true);
    try {
      await addToCart(product.id, 1);
      setToast({ open: true, message: `Added "${product.name}" to cart`, severity: 'success' });
    } catch (err) {
      setToast({ open: true, message: err.message, severity: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleBuyNow = (product) => {
    if (product.stock_quantity <= 0) return;
    navigate(`/checkout?buyNow=${product.id}&qty=1`);
  };

  return (
    <div className="space-y-5">
      {/* Amazon / Flipkart inspired Storefront Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0A5D5D] via-[#0B6D6D] to-[#084A4A] text-white p-5 sm:p-7 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFB703] text-slate-900 text-[11px] font-extrabold uppercase tracking-wide mb-2">
            Official Kalaikoodam Fibre Store
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Quality Fibre, Networking & Industrial Hardware
          </h1>
          <p className="text-xs sm:text-sm text-teal-100 mt-1">
            Live stock availability · Instant PDF invoices · Cash, UPI & direct payment options
          </p>
        </div>
        <img
          src="/logo.png"
          alt="Kalaikoodam Fibre"
          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#FFB703]/60 shadow-lg hidden sm:block"
        />
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="bg-white dark:bg-[#111E22] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <TextField
              fullWidth
              size="small"
              placeholder="Search products, brand, SKU, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </div>

          <div className="md:col-span-3">
            <FormControl fullWidth size="small">
              <InputLabel>Category</InputLabel>
              <Select
                label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          <div className="md:col-span-2">
            <FormControl fullWidth size="small">
              <InputLabel>Availability</InputLabel>
              <Select
                label="Availability"
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
              >
                <MenuItem value="">All Items</MenuItem>
                <MenuItem value="in_stock">In Stock Only</MenuItem>
                <MenuItem value="low_stock">Low Stock</MenuItem>
                <MenuItem value="out_of_stock">Out Of Stock</MenuItem>
              </Select>
            </FormControl>
          </div>

          <div className="md:col-span-2">
            <FormControl fullWidth size="small">
              <InputLabel>Sort By</InputLabel>
              <Select label="Sort By" value={sort} onChange={(e) => setSort(e.target.value)}>
                <MenuItem value="newest">Newest First</MenuItem>
                <MenuItem value="price_asc">Price: Low to High</MenuItem>
                <MenuItem value="price_desc">Price: High to Low</MenuItem>
                <MenuItem value="name_asc">Name: A to Z</MenuItem>
              </Select>
            </FormControl>
          </div>
        </div>

        {/* Category Quick Pills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Chip
            size="small"
            label="All"
            color={categoryId === '' ? 'primary' : 'default'}
            onClick={() => setCategoryId('')}
          />
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              size="small"
              label={cat.name}
              color={categoryId === String(cat.id) ? 'primary' : 'default'}
              onClick={() => setCategoryId(String(cat.id))}
            />
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <Alert severity="info">No products matched your current search or filters.</Alert>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              busy={busy}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />
          ))}
        </div>
      )}

      <Snackbar
        open={toast.open}
        autoHideDuration={2800}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={toast.severity} variant="filled" onClose={() => setToast((t) => ({ ...t, open: false }))}>
          {toast.message}
        </Alert>
      </Snackbar>
    </div>
  );
}
