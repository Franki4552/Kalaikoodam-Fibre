const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
  // Future roles
  EMPLOYEE: 'EMPLOYEE',
  DELIVERY_STAFF: 'DELIVERY_STAFF',
});

const STOCK_CHANGE_TYPES = Object.freeze({
  INITIAL: 'INITIAL',
  INCREASE: 'INCREASE',
  REDUCE: 'REDUCE',
  ADJUSTMENT: 'ADJUSTMENT',
  SALE: 'SALE',
  CANCEL_RESTORE: 'CANCEL_RESTORE',
});

const PAYMENT_METHODS = Object.freeze({
  CASH: 'CASH',
  UPI: 'UPI',
  MARK_AS_PAID: 'MARK_AS_PAID',
  // Future gateways
  RAZORPAY: 'RAZORPAY',
  STRIPE: 'STRIPE',
  CASHFREE: 'CASHFREE',
});

const PAYMENT_STATUS = Object.freeze({
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
});

const ORDER_STATUS = Object.freeze({
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  DISPATCHED: 'DISPATCHED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
});

const REPORT_TYPES = Object.freeze({
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  INVENTORY: 'inventory',
  STOCK: 'stock',
  REVENUE: 'revenue',
  PROFIT: 'profit',
  PRODUCT_SALES: 'product-sales',
  LOW_STOCK: 'low-stock',
  OUT_OF_STOCK: 'out-of-stock',
  USER_PURCHASE: 'user-purchase',
});

const REPORT_TITLES = Object.freeze({
  [REPORT_TYPES.DAILY]: 'Daily Sales Report',
  [REPORT_TYPES.WEEKLY]: 'Weekly Sales Report',
  [REPORT_TYPES.MONTHLY]: 'Monthly Sales Report',
  [REPORT_TYPES.YEARLY]: 'Yearly Sales Report',
  [REPORT_TYPES.INVENTORY]: 'Inventory Valuation Report',
  [REPORT_TYPES.STOCK]: 'Stock Status & Quantity Report',
  [REPORT_TYPES.REVENUE]: 'Revenue Performance Report',
  [REPORT_TYPES.PROFIT]: 'Profit & Margin Report',
  [REPORT_TYPES.PRODUCT_SALES]: 'Product Sales Breakdown Report',
  [REPORT_TYPES.LOW_STOCK]: 'Low Stock Alert Report',
  [REPORT_TYPES.OUT_OF_STOCK]: 'Out Of Stock Alert Report',
  [REPORT_TYPES.USER_PURCHASE]: 'User Purchase History Report',
});

module.exports = {
  ROLES,
  STOCK_CHANGE_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  ORDER_STATUS,
  REPORT_TYPES,
  REPORT_TITLES,
};
