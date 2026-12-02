import React, { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import SearchIcon from '@mui/icons-material/Search';
import { apiRequest, resolveMediaUrl } from '../../api/client';

const EMPTY_FORM = {
  name: '',
  selling_price: '',
  stock_quantity: '',
  image_url: '',
  gallery_images_text: '',
  category_id: '',
  description: '',
  brand: '',
  sku: '',
  barcode: '',
  qr_code: '',
  cost_price: '',
  supplier_name: '',
  gst_percentage: '',
  weight: '',
  size: '',
  color: '',
  low_stock_threshold: '5',
  notes: '',
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        apiRequest(`/api/products?q=${encodeURIComponent(search)}`),
        apiRequest('/api/categories'),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openAddDialog = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setDialogOpen(true);
  };

  const openEditDialog = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name ?? '',
      selling_price: p.selling_price ?? '',
      stock_quantity: p.stock_quantity ?? '',
      image_url: p.image_url ?? '',
      gallery_images_text: Array.isArray(p.gallery_images) ? p.gallery_images.join(', ') : '',
      category_id: p.category_id ?? '',
      description: p.description ?? '',
      brand: p.brand ?? '',
      sku: p.sku ?? '',
      barcode: p.barcode ?? '',
      qr_code: p.qr_code ?? '',
      cost_price: p.cost_price ?? '',
      supplier_name: p.supplier_name ?? '',
      gst_percentage: p.gst_percentage ?? '',
      weight: p.weight ?? '',
      size: p.size ?? '',
      color: p.color ?? '',
      low_stock_threshold: p.low_stock_threshold ?? '5',
      notes: p.notes ?? '',
    });
    setError('');
    setDialogOpen(true);
  };

  const handleImageUpload = async (e, isMultiple = false) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const res = await apiRequest('/api/products/upload', {
        method: 'POST',
        body: fd,
      });
      const urls = res.data.urls || [];
      if (!isMultiple) {
        setForm((prev) => ({ ...prev, image_url: urls[0] || prev.image_url }));
      } else {
        setForm((prev) => {
          const existing = prev.gallery_images_text
            ? prev.gallery_images_text.split(',').map((s) => s.trim()).filter(Boolean)
            : [];
          return { ...prev, gallery_images_text: [...existing, ...urls].join(', ') };
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      name: form.name,
      selling_price: form.selling_price,
      stock_quantity: form.stock_quantity,
      image_url: form.image_url,
      gallery_images: form.gallery_images_text
        ? form.gallery_images_text.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      category_id: form.category_id,
      description: form.description,
      brand: form.brand,
      sku: form.sku,
      barcode: form.barcode,
      qr_code: form.qr_code,
      cost_price: form.cost_price,
      supplier_name: form.supplier_name,
      gst_percentage: form.gst_percentage,
      weight: form.weight,
      size: form.size,
      color: form.color,
      low_stock_threshold: form.low_stock_threshold,
      notes: form.notes,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, { method: 'PUT', body: payload });
        setSuccess('Product updated successfully.');
      } else {
        await apiRequest('/api/products', { method: 'POST', body: payload });
        setSuccess('Product added successfully.');
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete product "${p.name}"?`)) return;
    try {
      await apiRequest(`/api/products/${p.id}`, { method: 'DELETE' });
      setSuccess(`Deleted "${p.name}".`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Product Management</h1>
          <p className="text-sm text-slate-500">
            Only Product Name, Selling Price, and Available Quantity are mandatory. All other business fields are optional.
          </p>
        </div>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openAddDialog}
          sx={{ bgcolor: '#0A5D5D', '&:hover': { bgcolor: '#074747' } }}
        >
          Add Product
        </Button>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert>}

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-4">
          <div className="mb-4 max-w-md">
            <TextField
              fullWidth
              size="small"
              placeholder="Search products by name, SKU, brand, barcode, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{ startAdornment: <SearchIcon fontSize="small" className="mr-2 text-slate-400" /> }}
            />
          </div>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow className="bg-slate-50 dark:bg-slate-900">
                  <TableCell>Product</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell align="right">Selling Price</TableCell>
                  <TableCell align="right">Cost Price</TableCell>
                  <TableCell align="right">Available Qty</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveMediaUrl(p.image_url) || '/logo.png'}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                        />
                        <div>
                          <div className="font-semibold text-sm">{p.name}</div>
                          <div className="text-xs text-slate-500">
                            {[p.brand, p.sku ? `SKU: ${p.sku}` : null].filter(Boolean).join(' · ') || 'No optional SKU/Brand'}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{p.category_name || '-'}</TableCell>
                    <TableCell align="right" className="font-bold">
                      ₹{Number(p.selling_price).toFixed(2)}
                    </TableCell>
                    <TableCell align="right">
                      {p.cost_price !== null ? `₹${Number(p.cost_price).toFixed(2)}` : '-'}
                    </TableCell>
                    <TableCell align="right" className="font-bold">
                      {p.stock_quantity}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={p.stock_status}
                        color={
                          p.stock_quantity <= 0
                            ? 'error'
                            : p.is_low_stock
                              ? 'warning'
                              : 'success'
                        }
                      />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" color="primary" onClick={() => openEditDialog(p)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDelete(p)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {products.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" className="py-8 text-slate-400">
                      No products found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Add / Edit Product Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="md">
        <form onSubmit={handleSave}>
          <DialogTitle>{editingId ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          <DialogContent dividers className="space-y-4">
            <Alert severity="info">
              Mandatory fields: <strong>Product Name</strong>, <strong>Selling Price</strong>, and{' '}
              <strong>Available Quantity</strong>. You may leave all optional fields blank.
            </Alert>

            {/* Mandatory Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <TextField
                fullWidth
                required
                label="Product Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <TextField
                fullWidth
                required
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                label="Selling Price (INR)"
                value={form.selling_price}
                onChange={(e) => setForm((f) => ({ ...f, selling_price: e.target.value }))}
              />
              <TextField
                fullWidth
                required
                type="number"
                inputProps={{ min: 0, step: 1 }}
                label="Available Quantity"
                value={form.stock_quantity}
                onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))}
              />
            </div>

            {/* Optional Fields */}
            <Accordion defaultExpanded={Boolean(editingId)}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <span className="font-semibold text-sm">
                  Optional Product & Business Details (Leave blank if not needed)
                </span>
              </AccordionSummary>
              <AccordionDetails className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormControl fullWidth size="small">
                    <InputLabel>Category (Optional)</InputLabel>
                    <Select
                      label="Category (Optional)"
                      value={form.category_id}
                      onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                    >
                      <MenuItem value="">None</MenuItem>
                      {categories.map((cat) => (
                        <MenuItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    size="small"
                    label="Brand (Optional)"
                    value={form.brand}
                    onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex gap-2 items-center">
                    <TextField
                      fullWidth
                      size="small"
                      label="Product Image URL (Optional)"
                      value={form.image_url}
                      onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                    />
                    <Button
                      component="label"
                      variant="outlined"
                      size="small"
                      disabled={uploading}
                      startIcon={<CloudUploadIcon />}
                    >
                      Upload
                      <input
                        hidden
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, false)}
                      />
                    </Button>
                  </div>

                  <div className="flex gap-2 items-center">
                    <TextField
                      fullWidth
                      size="small"
                      label="Multiple Images URLs (Comma-separated)"
                      value={form.gallery_images_text}
                      onChange={(e) => setForm((f) => ({ ...f, gallery_images_text: e.target.value }))}
                    />
                    <Button
                      component="label"
                      variant="outlined"
                      size="small"
                      disabled={uploading}
                      startIcon={<CloudUploadIcon />}
                    >
                      Multi
                      <input
                        hidden
                        multiple
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, true)}
                      />
                    </Button>
                  </div>
                </div>

                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label="Description (Optional)"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <TextField
                    size="small"
                    label="SKU (Optional)"
                    value={form.sku}
                    onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    label="Barcode (Optional)"
                    value={form.barcode}
                    onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    label="QR Code Value (Optional)"
                    value={form.qr_code}
                    onChange={(e) => setForm((f) => ({ ...f, qr_code: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <TextField
                    size="small"
                    type="number"
                    inputProps={{ min: 0, step: '0.01' }}
                    label="Cost Price (Optional)"
                    value={form.cost_price}
                    onChange={(e) => setForm((f) => ({ ...f, cost_price: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    label="Supplier Name (Optional)"
                    value={form.supplier_name}
                    onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    type="number"
                    inputProps={{ min: 0, max: 100, step: '0.01' }}
                    label="GST % (Optional)"
                    value={form.gst_percentage}
                    onChange={(e) => setForm((f) => ({ ...f, gst_percentage: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    type="number"
                    inputProps={{ min: 0, step: 1 }}
                    label="Low Stock Alert Qty"
                    value={form.low_stock_threshold}
                    onChange={(e) => setForm((f) => ({ ...f, low_stock_threshold: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <TextField
                    size="small"
                    label="Weight (Optional)"
                    value={form.weight}
                    onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    label="Size (Optional)"
                    value={form.size}
                    onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}
                  />
                  <TextField
                    size="small"
                    label="Color (Optional)"
                    value={form.color}
                    onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                  />
                </div>

                <TextField
                  fullWidth
                  size="small"
                  label="Notes (Optional)"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </AccordionDetails>
            </Accordion>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving || uploading}>
              {saving ? 'Saving...' : editingId ? 'Update Product' : 'Save Product'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
