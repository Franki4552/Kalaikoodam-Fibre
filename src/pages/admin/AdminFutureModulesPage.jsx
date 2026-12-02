import React, { useEffect, useState } from 'react';
import { Card, CardContent, Chip } from '@mui/material';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import ExtensionIcon from '@mui/icons-material/Extension';
import WifiIcon from '@mui/icons-material/Wifi';
import { apiRequest } from '../../api/client';

const FUTURE_CAPABILITIES = [
  { name: 'Employee Login', table: 'employees', status: 'Schema Ready' },
  { name: 'Delivery Staff Login', table: 'delivery_staff', status: 'Schema Ready' },
  { name: 'Supplier Management', table: 'suppliers', status: 'Schema Ready' },
  { name: 'Vendor Management', table: 'vendors', status: 'Schema Ready' },
  { name: 'Customer Management & CRM', table: 'customers, crm_interactions', status: 'Schema Ready' },
  { name: 'Purchase Orders', table: 'purchase_orders, purchase_order_items', status: 'Schema Ready' },
  { name: 'Coupons & Discounts', table: 'coupons', status: 'Schema Ready' },
  { name: 'Loyalty Points', table: 'loyalty_ledger', status: 'Schema Ready' },
  { name: 'GST Billing & E-Invoice', table: 'orders.gst_amount, order_items.gst_amount', status: 'Active + Expandable' },
  { name: 'WhatsApp / SMS / Email Alerts', table: 'notifications', status: 'Schema Ready' },
  { name: 'Razorpay / Stripe / Cashfree', table: 'payment_gateway_transactions', status: 'Adapter Pre-wired' },
  { name: 'Barcode & QR Scanner', table: 'products.barcode, products.qr_code', status: 'Fields Active' },
];

export default function AdminFutureModulesPage() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    apiRequest('/api/health')
      .then((res) => setHealth(res))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">LAN Mode & Cloud-Ready Architecture</h1>
        <p className="text-sm text-slate-500">
          Current runtime network endpoints and pre-provisioned enterprise database schema for seamless cloud migration
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#0A5D5D] dark:text-[#FFB703]">
              <WifiIcon /> Active Server Environment
            </div>
            <div className="text-sm">
              Mode: <Chip size="small" label={health?.mode || 'LOCAL'} color="primary" />{' '}
              Database: <Chip size="small" label={(health?.dbClient || 'sqlite').toUpperCase()} />
            </div>
            {health?.lanInterfaces?.length > 0 && (
              <div className="text-xs space-y-1 pt-2">
                <div className="font-semibold">WiFi LAN Access URLs (Share on same WiFi):</div>
                {health.lanInterfaces.map((iface) => (
                  <div key={iface.address} className="font-mono bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded">
                    http://{iface.address}:3000 ({iface.interface})
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#0A5D5D] dark:text-[#FFB703]">
              <CloudDoneIcon /> Cloud Migration Targets
            </div>
            <p className="text-xs text-slate-500">
              Switch <code>MODE=CLOUD</code> and <code>DB_CLIENT=postgres</code> or <code>mysql</code> with zero changes to business services:
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['Render', 'Railway', 'Microsoft Azure', 'AWS', 'Google Cloud Run'].map((cloud) => (
                <Chip key={cloud} size="small" label={cloud} variant="outlined" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card elevation={0} className="border border-slate-200 dark:border-slate-800">
        <CardContent className="p-5">
          <div className="flex items-center gap-2 font-bold text-base mb-4">
            <ExtensionIcon color="primary" /> Pre-Built Future Business Schema Modules
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FUTURE_CAPABILITIES.map((cap) => (
              <div
                key={cap.name}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm">{cap.name}</div>
                  <Chip size="small" label={cap.status} color="success" variant="outlined" />
                </div>
                <div className="text-xs text-slate-500 mt-1 font-mono">Tables: {cap.table}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
