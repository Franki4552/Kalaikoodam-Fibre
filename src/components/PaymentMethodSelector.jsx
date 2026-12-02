import React from 'react';
import { Chip, Divider, Radio, TextField } from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloudQueueIcon from '@mui/icons-material/CloudQueue';

const CURRENT_METHODS = [
  {
    code: 'CASH',
    title: 'Cash Payment',
    desc: 'Pay cash directly at store counter or upon delivery.',
    icon: <PaymentsIcon color="primary" />,
  },
  {
    code: 'UPI',
    title: 'UPI Payment',
    desc: 'Pay using Google Pay, PhonePe, Paytm, or BHIM UPI.',
    icon: <QrCode2Icon color="primary" />,
  },
  {
    code: 'MARK_AS_PAID',
    title: 'Mark As Paid',
    desc: 'Instant settlement confirmation (counter/bank transfer).',
    icon: <CheckCircleIcon color="success" />,
  },
];

const FUTURE_GATEWAYS = [
  { code: 'RAZORPAY', title: 'Razorpay Online Gateway' },
  { code: 'STRIPE', title: 'Stripe Global Cards' },
  { code: 'CASHFREE', title: 'Cashfree Payments' },
];

export default function PaymentMethodSelector({
  value,
  onChange,
  paymentReference,
  onReferenceChange,
}) {
  return (
    <div className="space-y-3">
      <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
        Select Payment Method
      </div>

      <div className="space-y-2">
        {CURRENT_METHODS.map((method) => {
          const selected = value === method.code;
          return (
            <div
              key={method.code}
              onClick={() => onChange(method.code)}
              className={`cursor-pointer rounded-xl border p-3.5 transition flex items-start gap-3 ${
                selected
                  ? 'border-[#0A5D5D] bg-[#0A5D5D]/5 dark:border-[#FFB703] dark:bg-[#FFB703]/10'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <Radio checked={selected} size="small" sx={{ p: 0.5 }} />
              <div className="mt-0.5">{method.icon}</div>
              <div className="flex-1">
                <div className="font-semibold text-sm">{method.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{method.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      {(value === 'UPI' || value === 'MARK_AS_PAID') && (
        <TextField
          fullWidth
          size="small"
          label={value === 'UPI' ? 'UPI Transaction ID / UTR (Optional)' : 'Payment Reference / Receipt # (Optional)'}
          value={paymentReference}
          onChange={(e) => onReferenceChange(e.target.value)}
          placeholder={value === 'UPI' ? 'e.g. 432198765432' : 'e.g. Counter Receipt #104'}
          helperText={
            value === 'UPI'
              ? 'Enter UPI Ref to mark PAID immediately, or leave blank to record as PENDING verification.'
              : 'Optional note for settlement tracking.'
          }
        />
      )}

      <Divider className="my-3" />

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
          <CloudQueueIcon sx={{ fontSize: 16 }} />
          <span>Future Cloud Payment Integrations (Pre-wired)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {FUTURE_GATEWAYS.map((gw) => (
            <Chip
              key={gw.code}
              size="small"
              variant="outlined"
              label={`${gw.title} (Cloud Ready)`}
              disabled
            />
          ))}
        </div>
      </div>
    </div>
  );
}
