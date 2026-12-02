const { getDb } = require('../database/dbAdapter');
const { STOCK_CHANGE_TYPES } = require('../domain/constants');
const { AppError } = require('../domain/validators');
const { productRepository } = require('../repositories/productRepository');
const stockRepository = require('../repositories/stockRepository');
const auditLogRepository = require('../repositories/auditLogRepository');

const inventoryService = {
  async adjustStock({ productId, action, quantity, reason = '' }, actor, ipAddress = '') {
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 0) {
      throw new AppError('Quantity must be a valid non-negative integer', 400);
    }

    const mode = String(action || '').toUpperCase();
    if (!['INCREASE', 'REDUCE', 'SET'].includes(mode)) {
      throw new AppError('Action must be INCREASE, REDUCE, or SET', 400);
    }

    return getDb().transaction(async (tx) => {
      const product = await productRepository.findById(productId, tx);
      if (!product) throw new AppError('Product not found', 404);

      const prevQty = product.stock_quantity;
      let newQty = prevQty;
      let changeType = STOCK_CHANGE_TYPES.ADJUSTMENT;

      if (mode === 'INCREASE') {
        if (qty <= 0) throw new AppError('Increase quantity must be greater than 0', 400);
        newQty = prevQty + qty;
        changeType = STOCK_CHANGE_TYPES.INCREASE;
      } else if (mode === 'REDUCE') {
        if (qty <= 0) throw new AppError('Reduction quantity must be greater than 0', 400);
        if (prevQty - qty < 0) {
          throw new AppError(`Cannot reduce stock below 0 (current stock: ${prevQty})`, 400);
        }
        newQty = prevQty - qty;
        changeType = STOCK_CHANGE_TYPES.REDUCE;
      } else {
        newQty = qty;
        changeType = STOCK_CHANGE_TYPES.ADJUSTMENT;
      }

      const delta = newQty - prevQty;
      const updated = await productRepository.updateStockQuantity(product.id, newQty, tx);

      const movement = await stockRepository.recordMovement(
        {
          productId: product.id,
          changeType,
          quantityDelta: delta,
          previousQuantity: prevQty,
          newQuantity: newQty,
          reason: reason ? String(reason).trim() : `${mode} stock adjustment`,
          referenceType: 'MANUAL',
          referenceId: String(product.id),
          performedBy: actor.id,
        },
        tx
      );

      await auditLogRepository.create(
        {
          userId: actor.id,
          username: actor.username,
          role: actor.role,
          action: 'STOCK_ADJUSTMENT',
          entityType: 'PRODUCT',
          entityId: product.id,
          details: { mode, previousQuantity: prevQty, newQuantity: newQty, delta },
          ipAddress,
        },
        tx
      );

      return { product: updated, movement };
    });
  },

  async getStockHistory({ productId = null, limit = 100 } = {}) {
    return stockRepository.listHistory({ productId, limit });
  },
};

module.exports = inventoryService;
