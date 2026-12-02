import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import WarehouseIcon from '@mui/icons-material/Warehouse';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import TodayIcon from '@mui/icons-material/Today';
import DateRangeIcon from '@mui/icons-material/DateRange';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EventNoteIcon from '@mui/icons-material/EventNote';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';

function formatInr(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/dashboard/admin');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <CircularProgress color="primary" />
      </div>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  const c = data.cards;
  const charts = data.charts;

  const kpiCards = [
    { label: 'Total Products', value: c.totalProducts, icon: <Inventory2Icon />, tone: 'text-[#0A5D5D] bg-[#0A5D5D]/10', onClick: () => navigate('/admin/products') },
    { label: 'Total Stock Quantity', value: c.totalStockQuantity, icon: <WarehouseIcon />, tone: 'text-teal-700 bg-teal-500/10', onClick: () => navigate('/admin/inventory') },
    { label: 'Total Inventory Value', value: formatInr(c.totalInventoryValue), icon: <AccountBalanceWalletIcon />, tone: 'text-amber-700 bg-[#FFB703]/20' },
    { label: 'Total Sales (Orders)', value: c.totalSales, icon: <ShoppingBagIcon />, tone: 'text-indigo-700 bg-indigo-500/10', onClick: () => navigate('/admin/orders') },
    { label: 'Total Revenue', value: formatInr(c.revenue), icon: <MonetizationOnIcon />, tone: 'text-emerald-700 bg-emerald-500/15' },
    { label: 'Net Profit', value: formatInr(c.profit), icon: <TrendingUpIcon />, tone: 'text-[#FB8500] bg-[#FB8500]/15' },
    { label: "Today's Sales", value: formatInr(c.todaySales), sub: `${c.todayOrders} orders`, icon: <TodayIcon />, tone: 'text-[#0A5D5D] bg-[#0A5D5D]/10' },
    { label: 'Weekly Sales', value: formatInr(c.weeklySales), sub: `${c.weeklyOrders} orders`, icon: <DateRangeIcon />, tone: 'text-sky-700 bg-sky-500/10' },
    { label: 'Monthly Sales', value: formatInr(c.monthlySales), sub: `${c.monthlyOrders} orders`, icon: <CalendarMonthIcon />, tone: 'text-violet-700 bg-violet-500/10' },
    { label: 'Yearly Sales', value: formatInr(c.yearlySales), sub: `${c.yearlyOrders} orders`, icon: <EventNoteIcon />, tone: 'text-cyan-700 bg-cyan-500/10' },
    { label: 'Low Stock Products', value: c.lowStockProducts, icon: <WarningAmberIcon />, tone: 'text-amber-700 bg-amber-500/20', onClick: () => navigate('/admin/inventory') },
    { label: 'Out Of Stock Products', value: c.outOfStockProducts, icon: <ErrorOutlineIcon />, tone: 'text-red-700 bg-red-500/15', onClick: () => navigate('/admin/inventory') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Seller Central Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time inventory valuation, revenue analytics, and order metrics for Kalaikoodam Fibre
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadDashboard}>
            Refresh
          </Button>
          <Button
            variant="contained"
            onClick={() => navigate('/admin/reports')}
            sx={{ bgcolor: '#FB8500', '&:hover': { bgcolor: '#e07600' } }}
          >
            Download Reports
          </Button>
        </div>
      </div>

      {/* 12 Amazon Seller KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <Card
            key={card.label}
            elevation={0}
            onClick={card.onClick}
            className={`border border-slate-200 dark:border-slate-800 ${
              card.onClick ? 'cursor-pointer hover:border-[#0A5D5D] transition' : ''
            }`}
          >
            <CardContent className="p-4 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {card.value}
                </div>
                {card.sub && (
                  <div className="text-xs text-slate-500 mt-0.5">{card.sub}</div>
                )}
              </div>
              <div className={`p-2.5 rounded-xl ${card.tone}`}>{card.icon}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row 1: Daily Sales & Revenue Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-1">Daily Sales Chart (Last 14 Days)</h2>
            <p className="text-xs text-slate-500 mb-4">Daily order revenue across the WiFi/Cloud store</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.dailySalesChart}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue (INR)"
                    stroke="#0A5D5D"
                    fill="#0A5D5D"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-1">Revenue Trend (Revenue vs Profit)</h2>
            <p className="text-xs text-slate-500 mb-4">Daily net margin performance comparison</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#0A5D5D" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="profit" name="Profit" stroke="#FB8500" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Weekly Sales, Monthly Sales & Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-1">Weekly Sales Chart</h2>
            <p className="text-xs text-slate-500 mb-4">Last 8 weeks</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.weeklySalesChart}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Revenue" fill="#0A5D5D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-1">Monthly Sales Chart</h2>
            <p className="text-xs text-slate-500 mb-4">Last 12 months</p>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlySalesChart}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Revenue" fill="#FFB703" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <h2 className="text-base font-bold mb-1">Top Selling Products</h2>
            <p className="text-xs text-slate-500 mb-4">Ranked by units sold</p>
            {charts.topSellingProducts.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-sm text-slate-400">
                No sales recorded yet.
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.topSellingProducts} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="unitsSold" name="Units Sold" fill="#FB8500" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stock Alerts & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">Stock Alerts (Low & Out Of Stock)</h2>
              <Button size="small" onClick={() => navigate('/admin/inventory')}>
                Manage Stock
              </Button>
            </div>
            {data.outOfStockList.length === 0 && data.lowStockList.length === 0 ? (
              <Alert severity="success">All products have healthy stock levels.</Alert>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {data.outOfStockList.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
                  >
                    <div>
                      <div className="font-semibold text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.category_name || 'Uncategorized'}</div>
                    </div>
                    <Chip size="small" label="OUT OF STOCK (0)" color="error" />
                  </div>
                ))}
                {data.lowStockList.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900"
                  >
                    <div>
                      <div className="font-semibold text-sm">{p.name}</div>
                      <div className="text-xs text-slate-500">{p.category_name || 'Uncategorized'}</div>
                    </div>
                    <Chip size="small" label={`LOW STOCK (${p.stock_quantity})`} color="warning" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">Recent Orders</h2>
              <Button size="small" onClick={() => navigate('/admin/orders')}>
                View All
              </Button>
            </div>
            {data.recentOrders.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                No customer orders yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {data.recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-800"
                  >
                    <div>
                      <div className="font-semibold text-sm">{order.order_number}</div>
                      <div className="text-xs text-slate-500">
                        {order.customer_username} · {new Date(order.created_at).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm text-[#0A5D5D] dark:text-[#FFB703]">
                        {formatInr(order.total_amount)}
                      </div>
                      <Chip
                        size="small"
                        label={order.payment_status}
                        color={order.payment_status === 'PAID' ? 'success' : 'warning'}
                        sx={{ height: 20, fontSize: '0.68rem' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
