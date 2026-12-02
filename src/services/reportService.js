const { REPORT_TYPES, REPORT_TITLES } = require('../domain/constants');
const { AppError } = require('../domain/validators');
const reportRepository = require('../repositories/reportRepository');

function round2(val) {
  return Math.round(Number(val || 0) * 100) / 100;
}

function getDateRanges(referenceDate = new Date()) {
  const startOfToday = new Date(referenceDate);
  startOfToday.setHours(0, 0, 0, 0);

  const endOfToday = new Date(referenceDate);
  endOfToday.setHours(23, 59, 59, 999);

  // Start of week (Monday)
  const day = startOfToday.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() + diffToMon);

  const startOfMonth = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0);
  const startOfYear = new Date(referenceDate.getFullYear(), 0, 1, 0, 0, 0, 0);

  return {
    nowIso: endOfToday.toISOString(),
    todayStartIso: startOfToday.toISOString(),
    weekStartIso: startOfWeek.toISOString(),
    monthStartIso: startOfMonth.toISOString(),
    yearStartIso: startOfYear.toISOString(),
  };
}

function summarizeOrders(orders) {
  let revenue = 0;
  let profit = 0;
  let cost = 0;
  let gst = 0;
  for (const o of orders) {
    revenue += Number(o.total_amount || 0);
    profit += Number(o.total_profit || 0);
    cost += Number(o.total_cost || 0);
    gst += Number(o.gst_amount || 0);
  }
  return {
    count: orders.length,
    revenue: round2(revenue),
    profit: round2(profit),
    cost: round2(cost),
    gst: round2(gst),
  };
}

function isoDateKey(dateInput) {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function monthKey(dateInput) {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function weekStartKey(dateInput) {
  const d = new Date(dateInput);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return isoDateKey(d);
}

const reportService = {
  async getAdminDashboard() {
    const now = new Date();
    const ranges = getDateRanges(now);
    const [products, allOrders, allItems] = await Promise.all([
      reportRepository.getAllActiveProducts(),
      reportRepository.getAllNonCancelledOrders(),
      reportRepository.getOrderItemsWithOrders(),
    ]);

    let totalStockQuantity = 0;
    let totalInventoryValue = 0;
    let totalInventoryCost = 0;
    let lowStockProducts = 0;
    let outOfStockProducts = 0;

    for (const p of products) {
      const qty = Number(p.stock_quantity || 0);
      const price = Number(p.selling_price || 0);
      const cost = Number(p.cost_price || 0);
      const threshold = Number(p.low_stock_threshold ?? 5);

      totalStockQuantity += qty;
      totalInventoryValue += qty * price;
      totalInventoryCost += qty * cost;

      if (qty <= 0) outOfStockProducts += 1;
      else if (qty <= threshold) lowStockProducts += 1;
    }

    const overall = summarizeOrders(allOrders);
    const todayOrders = allOrders.filter((o) => o.created_at >= ranges.todayStartIso);
    const weekOrders = allOrders.filter((o) => o.created_at >= ranges.weekStartIso);
    const monthOrders = allOrders.filter((o) => o.created_at >= ranges.monthStartIso);
    const yearOrders = allOrders.filter((o) => o.created_at >= ranges.yearStartIso);

    const todaySummary = summarizeOrders(todayOrders);
    const weekSummary = summarizeOrders(weekOrders);
    const monthSummary = summarizeOrders(monthOrders);
    const yearSummary = summarizeOrders(yearOrders);

    // Daily Sales Chart (last 14 days)
    const dailyMap = new Map();
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = isoDateKey(d);
      dailyMap.set(key, {
        label: key.slice(5),
        date: key,
        orders: 0,
        revenue: 0,
        profit: 0,
      });
    }
    for (const o of allOrders) {
      const key = isoDateKey(o.created_at);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.orders += 1;
        entry.revenue = round2(entry.revenue + Number(o.total_amount || 0));
        entry.profit = round2(entry.profit + Number(o.total_profit || 0));
      }
    }

    // Weekly Sales Chart (last 8 weeks)
    const weeklyMap = new Map();
    for (let i = 7; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i * 7);
      const wk = weekStartKey(d);
      if (!weeklyMap.has(wk)) {
        weeklyMap.set(wk, { label: `Wk ${wk.slice(5)}`, weekStart: wk, orders: 0, revenue: 0, profit: 0 });
      }
    }
    for (const o of allOrders) {
      const wk = weekStartKey(o.created_at);
      if (weeklyMap.has(wk)) {
        const entry = weeklyMap.get(wk);
        entry.orders += 1;
        entry.revenue = round2(entry.revenue + Number(o.total_amount || 0));
        entry.profit = round2(entry.profit + Number(o.total_profit || 0));
      }
    }

    // Monthly Sales Chart (last 12 months)
    const monthlyMap = new Map();
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mk = monthKey(d);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyMap.set(mk, { label, month: mk, orders: 0, revenue: 0, profit: 0 });
    }
    for (const o of allOrders) {
      const mk = monthKey(o.created_at);
      if (monthlyMap.has(mk)) {
        const entry = monthlyMap.get(mk);
        entry.orders += 1;
        entry.revenue = round2(entry.revenue + Number(o.total_amount || 0));
        entry.profit = round2(entry.profit + Number(o.total_profit || 0));
      }
    }

    // Top Selling Products
    const topMap = new Map();
    for (const item of allItems) {
      const key = item.product_id || item.product_name;
      if (!topMap.has(key)) {
        topMap.set(key, {
          productId: item.product_id,
          name: item.product_name,
          unitsSold: 0,
          revenue: 0,
          profit: 0,
        });
      }
      const entry = topMap.get(key);
      entry.unitsSold += Number(item.quantity || 0);
      entry.revenue = round2(entry.revenue + Number(item.line_total || 0));
      entry.profit = round2(entry.profit + Number(item.line_profit || 0));
    }
    const topSellingProducts = Array.from(topMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
      .slice(0, 8);

    const dailySalesChart = Array.from(dailyMap.values());
    const weeklySalesChart = Array.from(weeklyMap.values());
    const monthlySalesChart = Array.from(monthlyMap.values());

    return {
      cards: {
        totalProducts: products.length,
        totalStockQuantity,
        totalInventoryValue: round2(totalInventoryValue),
        totalInventoryCost: round2(totalInventoryCost),
        totalSales: overall.count,
        revenue: overall.revenue,
        profit: overall.profit,
        todaySales: todaySummary.revenue,
        todayOrders: todaySummary.count,
        weeklySales: weekSummary.revenue,
        weeklyOrders: weekSummary.count,
        monthlySales: monthSummary.revenue,
        monthlyOrders: monthSummary.count,
        yearlySales: yearSummary.revenue,
        yearlyOrders: yearSummary.count,
        lowStockProducts,
        outOfStockProducts,
      },
      charts: {
        dailySalesChart,
        weeklySalesChart,
        monthlySalesChart,
        topSellingProducts,
        revenueTrend: dailySalesChart.map((d) => ({
          label: d.label,
          revenue: d.revenue,
          profit: d.profit,
        })),
      },
      recentOrders: allOrders.slice(0, 8),
      lowStockList: products.filter(
        (p) => p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5)
      ),
      outOfStockList: products.filter((p) => p.stock_quantity <= 0),
    };
  },

  async buildReport(reportType) {
    const type = String(reportType || '').toLowerCase();
    if (!Object.values(REPORT_TYPES).includes(type)) {
      throw new AppError(`Unknown report type: ${reportType}`, 400);
    }

    const now = new Date();
    const ranges = getDateRanges(now);
    const title = REPORT_TITLES[type];
    const generatedDate = now.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    });
    const generatedTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const baseMeta = {
      companyName: 'Kalaikoodam Fibre',
      reportType: type,
      reportName: title,
      generatedDate,
      generatedTime,
      generatedAtIso: now.toISOString(),
    };

    if (
      [
        REPORT_TYPES.DAILY,
        REPORT_TYPES.WEEKLY,
        REPORT_TYPES.MONTHLY,
        REPORT_TYPES.YEARLY,
      ].includes(type)
    ) {
      let startIso = ranges.todayStartIso;
      if (type === REPORT_TYPES.WEEKLY) startIso = ranges.weekStartIso;
      if (type === REPORT_TYPES.MONTHLY) startIso = ranges.monthStartIso;
      if (type === REPORT_TYPES.YEARLY) startIso = ranges.yearStartIso;

      const orders = await reportRepository.getOrdersInRange(startIso, ranges.nowIso);
      const summary = summarizeOrders(orders);

      return {
        ...baseMeta,
        summary: [
          { label: 'Total Orders', value: String(summary.count) },
          { label: 'Total Revenue', value: `INR ${summary.revenue.toFixed(2)}` },
          { label: 'Total Profit', value: `INR ${summary.profit.toFixed(2)}` },
          { label: 'Total GST', value: `INR ${summary.gst.toFixed(2)}` },
        ],
        columns: [
          { key: 'order_number', label: 'Order #' },
          { key: 'invoice_number', label: 'Invoice #' },
          { key: 'customer_username', label: 'Customer' },
          { key: 'date', label: 'Date' },
          { key: 'items_count', label: 'Items' },
          { key: 'payment_method', label: 'Payment' },
          { key: 'payment_status', label: 'Pay Status' },
          { key: 'total_amount', label: 'Revenue (INR)' },
          { key: 'total_profit', label: 'Profit (INR)' },
        ],
        rows: orders.map((o) => ({
          order_number: o.order_number,
          invoice_number: o.invoice_number,
          customer_username: o.customer_username,
          date: new Date(o.created_at).toLocaleString('en-IN'),
          items_count: o.items.reduce((acc, it) => acc + Number(it.quantity), 0),
          payment_method: o.payment_method,
          payment_status: o.payment_status,
          total_amount: round2(o.total_amount).toFixed(2),
          total_profit: round2(o.total_profit).toFixed(2),
        })),
      };
    }

    if (type === REPORT_TYPES.INVENTORY) {
      const products = await reportRepository.getAllActiveProducts();
      const totalUnits = products.reduce((a, p) => a + Number(p.stock_quantity || 0), 0);
      const totalSellingVal = round2(
        products.reduce((a, p) => a + Number(p.stock_quantity || 0) * Number(p.selling_price || 0), 0)
      );
      const totalCostVal = round2(
        products.reduce((a, p) => a + Number(p.stock_quantity || 0) * Number(p.cost_price || 0), 0)
      );

      return {
        ...baseMeta,
        summary: [
          { label: 'Total Products', value: String(products.length) },
          { label: 'Total Units', value: String(totalUnits) },
          { label: 'Inventory Retail Value', value: `INR ${totalSellingVal.toFixed(2)}` },
          { label: 'Inventory Cost Value', value: `INR ${totalCostVal.toFixed(2)}` },
        ],
        columns: [
          { key: 'name', label: 'Product Name' },
          { key: 'category', label: 'Category' },
          { key: 'sku', label: 'SKU' },
          { key: 'stock_quantity', label: 'Available Qty' },
          { key: 'cost_price', label: 'Cost Price' },
          { key: 'selling_price', label: 'Selling Price' },
          { key: 'stock_value', label: 'Retail Value' },
          { key: 'supplier_name', label: 'Supplier' },
        ],
        rows: products.map((p) => ({
          name: p.name,
          category: p.category_name || 'Uncategorized',
          sku: p.sku || '-',
          stock_quantity: p.stock_quantity,
          cost_price: p.cost_price !== null && p.cost_price !== undefined ? Number(p.cost_price).toFixed(2) : '-',
          selling_price: Number(p.selling_price).toFixed(2),
          stock_value: round2(Number(p.stock_quantity) * Number(p.selling_price)).toFixed(2),
          supplier_name: p.supplier_name || '-',
        })),
      };
    }

    if (type === REPORT_TYPES.STOCK || type === REPORT_TYPES.LOW_STOCK || type === REPORT_TYPES.OUT_OF_STOCK) {
      const allProducts = await reportRepository.getAllActiveProducts();
      let filtered = allProducts;
      if (type === REPORT_TYPES.LOW_STOCK) {
        filtered = allProducts.filter(
          (p) => Number(p.stock_quantity) > 0 && Number(p.stock_quantity) <= Number(p.low_stock_threshold ?? 5)
        );
      } else if (type === REPORT_TYPES.OUT_OF_STOCK) {
        filtered = allProducts.filter((p) => Number(p.stock_quantity) <= 0);
      }

      return {
        ...baseMeta,
        summary: [
          { label: 'Matching Products', value: String(filtered.length) },
          {
            label: 'Total Units',
            value: String(filtered.reduce((a, p) => a + Number(p.stock_quantity || 0), 0)),
          },
          {
            label: 'Low Stock Count',
            value: String(
              allProducts.filter((p) => p.stock_quantity > 0 && p.stock_quantity <= (p.low_stock_threshold ?? 5)).length
            ),
          },
          {
            label: 'Out Of Stock Count',
            value: String(allProducts.filter((p) => p.stock_quantity <= 0).length),
          },
        ],
        columns: [
          { key: 'name', label: 'Product Name' },
          { key: 'category', label: 'Category' },
          { key: 'sku', label: 'SKU' },
          { key: 'stock_quantity', label: 'Available Qty' },
          { key: 'threshold', label: 'Threshold' },
          { key: 'status', label: 'Stock Status' },
          { key: 'selling_price', label: 'Selling Price' },
        ],
        rows: filtered.map((p) => {
          const qty = Number(p.stock_quantity);
          const th = Number(p.low_stock_threshold ?? 5);
          const status = qty <= 0 ? 'OUT OF STOCK' : qty <= th ? 'LOW STOCK' : 'IN STOCK';
          return {
            name: p.name,
            category: p.category_name || 'Uncategorized',
            sku: p.sku || '-',
            stock_quantity: qty,
            threshold: th,
            status,
            selling_price: Number(p.selling_price).toFixed(2),
          };
        }),
      };
    }

    if (type === REPORT_TYPES.REVENUE || type === REPORT_TYPES.PROFIT) {
      const orders = await reportRepository.getAllNonCancelledOrders();
      const summary = summarizeOrders(orders);
      const marginPct = summary.revenue > 0 ? round2((summary.profit / summary.revenue) * 100) : 0;

      return {
        ...baseMeta,
        summary: [
          { label: 'Total Orders', value: String(summary.count) },
          { label: 'Total Revenue', value: `INR ${summary.revenue.toFixed(2)}` },
          { label: 'Total Cost', value: `INR ${summary.cost.toFixed(2)}` },
          { label: 'Net Profit / Margin', value: `INR ${summary.profit.toFixed(2)} (${marginPct}%)` },
        ],
        columns: [
          { key: 'order_number', label: 'Order #' },
          { key: 'date', label: 'Order Date' },
          { key: 'customer_username', label: 'Customer' },
          { key: 'subtotal_amount', label: 'Subtotal' },
          { key: 'gst_amount', label: 'GST' },
          { key: 'total_amount', label: 'Revenue (INR)' },
          { key: 'total_cost', label: 'Cost (INR)' },
          { key: 'total_profit', label: 'Profit (INR)' },
          { key: 'payment_status', label: 'Pay Status' },
        ],
        rows: orders.map((o) => ({
          order_number: o.order_number,
          date: new Date(o.created_at).toLocaleString('en-IN'),
          customer_username: o.customer_username,
          subtotal_amount: round2(o.subtotal_amount).toFixed(2),
          gst_amount: round2(o.gst_amount).toFixed(2),
          total_amount: round2(o.total_amount).toFixed(2),
          total_cost: round2(o.total_cost).toFixed(2),
          total_profit: round2(o.total_profit).toFixed(2),
          payment_status: o.payment_status,
        })),
      };
    }

    if (type === REPORT_TYPES.PRODUCT_SALES) {
      const items = await reportRepository.getOrderItemsWithOrders();
      const map = new Map();
      for (const it of items) {
        const key = it.product_id || it.product_name;
        if (!map.has(key)) {
          map.set(key, {
            product_name: it.product_name,
            category_name: it.category_name || 'Uncategorized',
            sku: it.sku || '-',
            units_sold: 0,
            order_count: 0,
            revenue: 0,
            profit: 0,
          });
        }
        const agg = map.get(key);
        agg.units_sold += Number(it.quantity);
        agg.order_count += 1;
        agg.revenue = round2(agg.revenue + Number(it.line_total));
        agg.profit = round2(agg.profit + Number(it.line_profit));
      }
      const rows = Array.from(map.values()).sort((a, b) => b.units_sold - a.units_sold);

      return {
        ...baseMeta,
        summary: [
          { label: 'Products Sold', value: String(rows.length) },
          { label: 'Total Units Sold', value: String(rows.reduce((a, r) => a + r.units_sold, 0)) },
          {
            label: 'Total Product Revenue',
            value: `INR ${round2(rows.reduce((a, r) => a + r.revenue, 0)).toFixed(2)}`,
          },
          {
            label: 'Total Product Profit',
            value: `INR ${round2(rows.reduce((a, r) => a + r.profit, 0)).toFixed(2)}`,
          },
        ],
        columns: [
          { key: 'product_name', label: 'Product Name' },
          { key: 'category_name', label: 'Category' },
          { key: 'sku', label: 'SKU' },
          { key: 'order_count', label: 'Orders' },
          { key: 'units_sold', label: 'Units Sold' },
          { key: 'revenue', label: 'Revenue (INR)' },
          { key: 'profit', label: 'Profit (INR)' },
        ],
        rows: rows.map((r) => ({
          ...r,
          revenue: r.revenue.toFixed(2),
          profit: r.profit.toFixed(2),
        })),
      };
    }

    // REPORT_TYPES.USER_PURCHASE
    const orders = await reportRepository.getAllNonCancelledOrders();
    const items = await reportRepository.getOrderItemsWithOrders();
    const itemsByOrder = {};
    for (const it of items) {
      if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
      itemsByOrder[it.order_id].push(`${it.product_name} x${it.quantity}`);
    }

    const totalRevenue = round2(orders.reduce((a, o) => a + Number(o.total_amount || 0), 0));

    return {
      ...baseMeta,
      summary: [
        { label: 'Total Purchases', value: String(orders.length) },
        { label: 'Unique Customers', value: String(new Set(orders.map((o) => o.customer_username)).size) },
        { label: 'Total Purchase Value', value: `INR ${totalRevenue.toFixed(2)}` },
        {
          label: 'Paid Orders',
          value: String(orders.filter((o) => o.payment_status === 'PAID').length),
        },
      ],
      columns: [
        { key: 'customer_username', label: 'Customer' },
        { key: 'order_number', label: 'Order #' },
        { key: 'invoice_number', label: 'Invoice #' },
        { key: 'date', label: 'Purchase Date' },
        { key: 'products', label: 'Products' },
        { key: 'payment_method', label: 'Method' },
        { key: 'payment_status', label: 'Status' },
        { key: 'total_amount', label: 'Amount (INR)' },
      ],
      rows: orders.map((o) => ({
        customer_username: o.customer_username,
        order_number: o.order_number,
        invoice_number: o.invoice_number,
        date: new Date(o.created_at).toLocaleString('en-IN'),
        products: (itemsByOrder[o.id] || []).join(', '),
        payment_method: o.payment_method,
        payment_status: o.payment_status,
        total_amount: round2(o.total_amount).toFixed(2),
      })),
    };
  },
};

module.exports = reportService;
