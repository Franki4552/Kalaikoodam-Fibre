const { ROLES } = require('../domain/constants');
const { AppError } = require('../domain/validators');
const cartRepository = require('../repositories/cartRepository');
const { productRepository } = require('../repositories/productRepository');

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function ensureCustomerRole(actor) {
  if (!actor || actor.role !== ROLES.USER) {
    throw new AppError('Administrators cannot add products to cart or place orders', 403);
  }
}

const cartService = {
  async getCart(actor) {
    ensureCustomerRole(actor);
    const rawItems = await cartRepository.listByUser(actor.id);

    let subtotal = 0;
    let totalGst = 0;
    let totalQuantity = 0;

    const items = rawItems.map((item) => {
      const unitPrice = Number(item.selling_price);
      const gstPct = item.gst_percentage !== null && item.gst_percentage !== undefined ? Number(item.gst_percentage) : 0;
      const lineSubtotal = round2(unitPrice * item.quantity);
      const lineGst = gstPct > 0 ? round2((lineSubtotal * gstPct) / 100) : 0;
      const lineTotal = round2(lineSubtotal + lineGst);

      subtotal += lineSubtotal;
      totalGst += lineGst;
      totalQuantity += item.quantity;

      return {
        ...item,
        selling_price: unitPrice,
        gst_percentage: gstPct,
        line_subtotal: lineSubtotal,
        line_gst: lineGst,
        line_total: lineTotal,
        is_out_of_stock: Number(item.stock_quantity) <= 0,
        exceeds_stock: item.quantity > Number(item.stock_quantity),
      };
    });

    return {
      items,
      summary: {
        itemCount: items.length,
        totalQuantity,
        subtotalAmount: round2(subtotal),
        gstAmount: round2(totalGst),
        totalAmount: round2(subtotal + totalGst),
      },
    };
  },

  async addToCart(actor, { productId, quantity = 1 }) {
    ensureCustomerRole(actor);
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new AppError('Quantity must be a positive whole number', 400);
    }

    const product = await productRepository.findById(productId);
    if (!product) throw new AppError('Product not found', 404);
    if (product.stock_quantity <= 0) {
      throw new AppError('This product is currently OUT OF STOCK', 400);
    }

    const existing = await cartRepository.findItem(actor.id, product.id);
    const desiredQty = existing ? existing.quantity + qty : qty;
    if (desiredQty > product.stock_quantity) {
      throw new AppError(`Only ${product.stock_quantity} unit(s) available in stock`, 400);
    }

    await cartRepository.upsertItem(actor.id, product.id, desiredQty);
    return this.getCart(actor);
  },

  async updateCartQuantity(actor, productId, quantity) {
    ensureCustomerRole(actor);
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 0) {
      throw new AppError('Quantity must be a valid whole number', 400);
    }
    if (qty === 0) {
      await cartRepository.removeItem(actor.id, Number(productId));
      return this.getCart(actor);
    }

    const product = await productRepository.findById(productId);
    if (!product) throw new AppError('Product not found', 404);
    if (product.stock_quantity <= 0) {
      throw new AppError('This product is currently OUT OF STOCK', 400);
    }
    if (qty > product.stock_quantity) {
      throw new AppError(`Only ${product.stock_quantity} unit(s) available in stock`, 400);
    }

    await cartRepository.upsertItem(actor.id, product.id, qty);
    return this.getCart(actor);
  },

  async removeFromCart(actor, productId) {
    ensureCustomerRole(actor);
    await cartRepository.removeItem(actor.id, Number(productId));
    return this.getCart(actor);
  },

  async clearCart(actor) {
    ensureCustomerRole(actor);
    await cartRepository.clearUserCart(actor.id);
    return this.getCart(actor);
  },
};

module.exports = cartService;
