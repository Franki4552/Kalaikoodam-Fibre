import React, { useEffect, useState } from 'react';
import {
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
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import TuneIcon from '@mui/icons-material/Tune';
import { apiRequest } from '../../api/client';

export default function AdminInventoryPage() {
  const [tab, setTab] = useState(0);
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [action, setAction] = useState('INCREASE');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');

  const loadData = async () => {
    try {
      const [pRes, hRes] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/inventory/history?limit=150'),
      ]);
      setProducts(pRes.data);
      setHistory(hRes.data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAdjust = (product, defaultAction = 'INCREASE') => {
    setSelectedProduct(product);
    setAction(defaultAction);
    setQuantity(defaultAction === 'SET' ? String(product.stock_quantity) : '1');
    setReason('');
    setAdjustOpen(true);
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/inventory/${selectedProduct.id}/adjust`, {
        method: 'POST',
        body: { action, quantity: Number(quantity), reason },
      });
      setSuccess(`Updated stock for "${selectedProduct.name}".`);
      setAdjustOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Stock & Inventory Control</h1>
        <p className="text-sm text-slate-500">
          Increase stock, reduce stock, set exact adjustments, and audit every inventory movement
        </p>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" onClose={() => setSuccess('')}>{success}</Alert>}

      <Tabs value={tab} onChange={(_e, v) => setTab(v)}>
        <Tab label={`Live Inventory (${products.length})`} />
        <Tab label={`Stock Movement History (${history.length})`} />
      </Tabs>

      {tab === 0 && (
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-4">
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow className="bg-slate-50 dark:bg-slate-900">
                    <TableCell>Product</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell align="right">Current Stock</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Stock Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {products.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <div className="font-semibold">{p.name}</div>
                        {p.sku && <div className="text-xs text-slate-500">SKU: {p.sku}</div>}
                      </TableCell>
                      <TableCell>{p.category_name || '-'}</TableCell>
                      <TableCell align="right" className="font-extrabold text-base">
                        {p.stock_quantity}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={p.stock_status}
                          color={p.stock_quantity <= 0 ? 'error' : p.is_low_stock ? 'warning' : 'success'}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <div className="inline-flex gap-1.5 flex-wrap justify-end">
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            startIcon={<AddCircleOutlineIcon />}
                            onClick={() => openAdjust(p, 'INCREASE')}
                          >
                            Increase
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="warning"
                            disabled={p.stock_quantity <= 0}
                            startIcon={<RemoveCircleOutlineIcon />}
                            onClick={() => openAdjust(p, 'REDUCE')}
                          >
                            Reduce
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<TuneIcon />}
                            onClick={() => openAdjust(p, 'SET')}
                          >
                            Adjust
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-4">
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow className="bg-slate-50 dark:bg-slate-900">
                    <TableCell>Date & Time</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Prev</TableCell>
                    <TableCell align="right">Change</TableCell>
                    <TableCell align="right">New Qty</TableCell>
                    <TableCell>Reason / Ref</TableCell>
                    <TableCell>By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((h) => (
                    <TableRow key={h.id} hover>
                      <TableCell className="text-xs">
                        {new Date(h.created_at).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell className="font-semibold">{h.product_name || `#${h.product_id}`}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={h.change_type}
                          color={h.quantity_delta >= 0 ? 'success' : 'warning'}
                        />
                      </TableCell>
                      <TableCell align="right">{h.previous_quantity}</TableCell>
                      <TableCell
                        align="right"
                        className={`font-bold ${
                          h.quantity_delta >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {h.quantity_delta >= 0 ? `+${h.quantity_delta}` : h.quantity_delta}
                      </TableCell>
                      <TableCell align="right" className="font-bold">{h.new_quantity}</TableCell>
                      <TableCell className="text-xs">{h.reason || h.reference_id || '-'}</TableCell>
                      <TableCell className="text-xs">{h.performed_by_username || 'System'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}

      <Dialog open={adjustOpen} onClose={() => setAdjustOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleAdjustSubmit}>
          <DialogTitle>Adjust Stock — {selectedProduct?.name}</DialogTitle>
          <DialogContent className="space-y-3 pt-2">
            <div className="text-xs text-slate-500">
              Current Stock: <strong>{selectedProduct?.stock_quantity}</strong>
            </div>
            <FormControl fullWidth size="small">
              <InputLabel>Action</InputLabel>
              <Select label="Action" value={action} onChange={(e) => setAction(e.target.value)}>
                <MenuItem value="INCREASE">Increase Stock (+)</MenuItem>
                <MenuItem value="REDUCE">Reduce Stock (-)</MenuItem>
                <MenuItem value="SET">Set Exact Stock Quantity (=)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              required
              type="number"
              inputProps={{ min: 0, step: 1 }}
              label={action === 'SET' ? 'New Exact Quantity' : 'Quantity'}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
            <TextField
              fullWidth
              label="Reason / Notes (Optional)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. New supplier batch arrived / Damaged stock"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAdjustOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Apply Stock Change</Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
