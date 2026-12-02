const { getDb } = require('../database/dbAdapter');
const {
  ROLES,
  STOCK_CHANGE_TYPES,
  ORDER_STATUS,
  PAYMENT_STATUS,
} = require('../domain/constants');
const { AppError } = require('../domain/validators');
const { productRepository } = require('../repositories/productRepository');
const cartRepository = require('../repositories/cartRepository');
const stockRepository = require('../repositories/stockRepository');
const orderRepository = require('../repositories/orderRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const paymentService = require('./paymentService');
const { generateRandomToken } = require('../utils/crypto');

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function dateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function ensureCustomerRole(actor) {
  if (!actor || actor.role !== ROLES.USER) {
    throw new AppError('Administrators cannot purchase products, add to cart, or place orders', 403);
  }
}

const orderService = {
  async checkoutFromCart(actor, { paymentMethod = 'CASH', paymentReference = null, shippingNotes = null } = {}, ipAddress = '') {
    ensureCustomerRole(actor);
    const cartItems = await cartRepository.listByUser(actor.id);
    if (!cartItems || cartItems.length === 0) {
      throw new AppError('Your shopping cart is empty', 400);
    }

    const lineRequests = cartItems.map((item) => ({
      productId: item.product_id,
      quantity: item.quantity,
    }));

    return this._createOrderTransaction(
      actor,
      lineRequests,
      { paymentMethod, paymentReference, shippingNotes, clearCartAfter: true },
      ipAddress
    );
  },

  async buyNow(actor, { productId, quantity = 1, paymentMethod = 'CASH', paymentReference = null, shippingNotes = null }, ipAddress = '') {
    ensureCustomerRole(actor);
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new AppError('Quantity must be a positive whole number', 400);
    }

    return this._createOrderTransaction(
      actor,
      [{ productId: Number(productId), quantity: qty }],
      { paymentMethod, paymentReference, shippingNotes, clearCartAfter: false },
      ipAddress
    );
  },

  async _createOrderTransaction(actor, lineRequests, { paymentMethod, paymentReference, shippingNotes, clearCartAfter }, ipAddress) {
    const paymentState = paymentService.resolvePaymentState(paymentMethod, paymentReference);
    const now = new Date();
    const nowIso = now.toISOString();
    const stamp = dateStamp(now);

    return getDb().transaction(async (tx) => {
      const existingToday = await orderRepository.countOrdersOnPrefix(`KF-ORD-${stamp}`, tx);
      const seq = String(existingToday + 1).padStart(4, '0');
      const randomSuffix = generateRandomToken(3).toUpperCase();

      const orderNumber = `KF-ORD-${stamp}-${seq}`;
      const invoiceNumber = `KF-INV-${stamp}-${seq}`;
      const transactionNumber = `KF-TXN-${stamp}-${seq}-${randomSuffix}`;

      let subtotalAmount = 0;
      let gstAmount = 0;
      let totalCost = 0;
      let totalProfit = 0;

      const preparedItems = [];

      for (const reqItem of lineRequests) {
        const product = await productRepository.findById(reqItem.productId, tx);
        if (!product) {
          throw new AppError(`Product #${reqItem.productId} no longer exists`, 404);
        }
        if (product.stock_quantity <= 0) {
          throw new AppError(`"${product.name}" is OUT OF STOCK`, 400);
        }
        if (reqItem.quantity > product.stock_quantity) {
          throw new AppError(
            `Insufficient stock for "${product.name}": requested ${reqItem.quantity}, available ${product.stock_quantity}`,
            400
          );
        }

        const unitPrice = Number(product.selling_price);
        const unitCost = product.cost_price !== null && product.cost_price !== undefined ? Number(product.cost_price) : 0;
        const gstPct = product.gst_percentage !== null && product.gst_percentage !== undefined ? Number(product.gst_percentage) : 0;

        const lineSubtotal = round2(unitPrice * reqItem.quantity);
        const lineGst = gstPct > 0 ? round2((lineSubtotal * gstPct) / 100) : 0;
        const lineTotal = round2(lineSubtotal + lineGst);
        const lineCost = round2(unitCost * reqItem.quantity);
        const lineProfit = round2((unitPrice - unitCost) * reqItem.quantity);

        subtotalAmount += lineSubtotal;
        gstAmount += lineGst;
        totalCost += lineCost;
        totalProfit += lineProfit;

        const prevQty = product.stock_quantity;
        const newQty = prevQty - reqItem.quantity;

        await productRepository.updateStockQuantity(product.id, newQty, tx);
        await stockRepository.recordMovement(
          {
            productId: product.id,
            changeType: STOCK_CHANGE_TYPES.SALE,
            quantityDelta: -reqItem.quantity,
            previousQuantity: prevQty,
            newQuantity: newQty,
            reason: `Sold via Order ${orderNumber}`,
            referenceType: 'ORDER',
            referenceId: orderNumber,
            performedBy: actor.id,
          },
          tx
        );

        preparedItems.push({
          product_id: product.id,
          product_name: product.name,
          sku: product.sku,
          category_name: product.category_name,
          quantity: reqItem.quantity,
          unit_price: unitPrice,
          unit_cost: unitCost,
          gst_percentage: gstPct,
          gst_amount: lineGst,
          line_total: lineTotal,
          line_profit: lineProfit,
        });
      }

      const totalAmount = round2(subtotalAmount + gstAmount);

      const orderId = await orderRepository.createOrder(
        {
          order_number: orderNumber,
          invoice_number: invoiceNumber,
          transaction_number: transactionNumber,
          user_id: actor.id,
          customer_username: actor.username,
          subtotal_amount: round2(subtotalAmount),
          gst_amount: round2(gstAmount),
          discount_amount: 0,
          total_amount: totalAmount,
          total_cost: round2(totalCost),
          total_profit: round2(totalProfit),
          payment_method: paymentState.paymentMethod,
          payment_status: paymentState.paymentStatus,
          payment_reference: paymentState.paymentReference,
          order_status: ORDER_STATUS.CONFIRMED,
          shipping_notes: shippingNotes ? String(shippingNotes).trim() : null,
          paid_at: paymentState.paidAt,
          created_at: nowIso,
          updated_at: nowIso,
        },
        tx
      );

      for (const item of preparedItems) {
        await orderRepository.createOrderItem({ ...item, order_id: orderId }, tx);
      }

      if (clearCartAfter) {
        await cartRepository.clearUserCart(actor.id, tx);
      }

      await auditLogRepository.create(
        {
          userId: actor.id,
          username: actor.username,
          role: actor.role,
          action: 'ORDER_PLACED',
          entityType: 'ORDER',
          entityId: orderNumber,
          details: { totalAmount, paymentMethod: paymentState.paymentMethod, itemCount: preparedItems.length },
          ipAddress,
        },
        tx
      );

      return orderRepository.findByIdWithItems(orderId, tx);
    });
  },

  async listOrdersForUser(userId) {
    return orderRepository.listOrders({ userId });
  },

  async listAllOrders(filters = {}) {
    return orderRepository.listOrders(filters);
  },

  async getOrderForActor(orderId, actor) {
    const order = await orderRepository.findByIdWithItems(orderId);
    if (!order) throw new AppError('Order not found', 404);
    if (actor.role !== ROLES.ADMIN && order.user_id !== actor.id) {
      throw new AppError('You do not have permission to view this order', 403);
    }
    return order;
  },

  async markOrderAsPaid(orderId, paymentReference, adminActor, ipAddress = '') {
    const order = await orderRepository.findByIdWithItems(orderId);
    if (!order) throw new AppError('Order not found', 404);
    if (order.order_status === ORDER_STATUS.CANCELLED) {
      throw new AppError('Cannot mark a cancelled order as paid', 400);
    }

    const updated = await orderRepository.updateOrderStatus(order.id, {
      paymentStatus: PAYMENT_STATUS.PAID,
      paymentReference: paymentReference || order.payment_reference || `MARKED-PAID-${Date.now()}`,
      paidAt: order.paid_at || new Date().toISOString(),
    });

    await auditLogRepository.create({
      userId: adminActor.id,
      username: adminActor.username,
      role: adminActor.role,
      action: 'ORDER_MARKED_PAID',
      entityType: 'ORDER',
      entityId: order.order_number,
      details: { paymentReference: updated.payment_reference },
      ipAddress,
    });

    return updated;
  },

  async updateOrderStatus(orderId, newStatus, adminActor, ipAddress = '') {
    const status = String(newStatus || '').toUpperCase();
    if (!Object.values(ORDER_STATUS).includes(status)) {
      throw new AppError(`Invalid order status: ${newStatus}`, 400);
    }

    return getDb().transaction(async (tx) => {
      const order = await orderRepository.findByIdWithItems(orderId, tx);
      if (!order) throw new AppError('Order not found', 404);

      if (order.order_status === status) return order;

      // Restore stock automatically if moving into CANCELLED from active status
      if (status === ORDER_STATUS.CANCELLED && order.order_status !== ORDER_STATUS.CANCELLED) {
        for (const item of order.items) {
          if (!item.product_id) continue;
          const product = await productRepository.findById(item.product_id, tx);
          if (!product) continue;
          const prevQty = product.stock_quantity;
          const newQty = prevQty + item.quantity;
          await productRepository.updateStockQuantity(product.id, newQty, tx);
          await stockRepository.recordMovement(
            {
              productId: product.id,
              changeType: STOCK_CHANGE_TYPES.CANCEL_RESTORE,
              quantityDelta: item.quantity,
              previousQuantity: prevQty,
              newQuantity: newQty,
              reason: `Stock restored on cancellation of ${order.order_number}`,
              referenceType: 'ORDER',
              referenceId: order.order_number,
              performedBy: adminActor.id,
            },
            tx
          );
        }
      }

      const updated = await orderRepository.updateOrderStatus(order.id, { orderStatus: status }, tx);

      await auditLogRepository.create(
        {
          userId: adminActor.id,
          username: adminActor.username,
          role: adminActor.role,
          action: 'ORDER_STATUS_UPDATED',
          entityType: 'ORDER',
          entityId: order.order_number,
          details: { from: order.order_status, to: status },
          ipAddress,
        },
        tx
      );

      return updated;
    });
  },
};

module.exports = orderService;
