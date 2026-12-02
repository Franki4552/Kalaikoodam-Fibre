const { getDb } = require('../database/dbAdapter');
const { STOCK_CHANGE_TYPES } = require('../domain/constants');
const { AppError, validateProductPayload } = require('../domain/validators');
const { productRepository } = require('../repositories/productRepository');
const categoryRepository = require('../repositories/categoryRepository');
const stockRepository = require('../repositories/stockRepository');
const auditLogRepository = require('../repositories/auditLogRepository');

const productService = {
  async listProducts(filters = {}) {
    return productRepository.list(filters);
  },

  async getProductById(id) {
    const product = await productRepository.findById(id);
    if (!product) throw new AppError('Product not found', 404);
    return product;
  },

  async createProduct(payload, actor, ipAddress = '') {
    const validated = validateProductPayload(payload, false);

    if (validated.category_id) {
      const cat = await categoryRepository.findById(validated.category_id);
      if (!cat) throw new AppError('Selected category does not exist', 400);
    }
    if (validated.sku) {
      const dupSku = await productRepository.findBySku(validated.sku);
      if (dupSku) throw new AppError(`SKU "${validated.sku}" is already assigned to another product`, 409);
    }

    const created = await getDb().transaction(async (tx) => {
      const product = await productRepository.create(validated, tx);
      if (product.stock_quantity > 0) {
        await stockRepository.recordMovement(
          {
            productId: product.id,
            changeType: STOCK_CHANGE_TYPES.INITIAL,
            quantityDelta: product.stock_quantity,
            previousQuantity: 0,
            newQuantity: product.stock_quantity,
            reason: 'Initial stock on product creation',
            referenceType: 'SYSTEM',
            referenceId: String(product.id),
            performedBy: actor.id,
          },
          tx
        );
      }
      await auditLogRepository.create(
        {
          userId: actor.id,
          username: actor.username,
          role: actor.role,
          action: 'CREATE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: product.id,
          details: { name: product.name, selling_price: product.selling_price, stock_quantity: product.stock_quantity },
          ipAddress,
        },
        tx
      );
      return product;
    });

    return created;
  },

  async updateProduct(id, payload, actor, ipAddress = '') {
    const existing = await productRepository.findById(id);
    if (!existing) throw new AppError('Product not found', 404);

    const validated = validateProductPayload(payload, true);

    if (validated.category_id) {
      const cat = await categoryRepository.findById(validated.category_id);
      if (!cat) throw new AppError('Selected category does not exist', 400);
    }
    if (validated.sku) {
      const dupSku = await productRepository.findBySku(validated.sku);
      if (dupSku && dupSku.id !== existing.id) {
        throw new AppError(`SKU "${validated.sku}" is already assigned to another product`, 409);
      }
    }

    const updated = await getDb().transaction(async (tx) => {
      const saved = await productRepository.update(id, validated, tx);
      if (
        validated.stock_quantity !== undefined &&
        validated.stock_quantity !== existing.stock_quantity
      ) {
        const delta = validated.stock_quantity - existing.stock_quantity;
        await stockRepository.recordMovement(
          {
            productId: saved.id,
            changeType: STOCK_CHANGE_TYPES.ADJUSTMENT,
            quantityDelta: delta,
            previousQuantity: existing.stock_quantity,
            newQuantity: validated.stock_quantity,
            reason: 'Updated via product edit',
            referenceType: 'MANUAL',
            referenceId: String(saved.id),
            performedBy: actor.id,
          },
          tx
        );
      }

      await auditLogRepository.create(
        {
          userId: actor.id,
          username: actor.username,
          role: actor.role,
          action: 'UPDATE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: saved.id,
          details: { name: saved.name },
          ipAddress,
        },
        tx
      );
      return saved;
    });

    return updated;
  },

  async deleteProduct(id, actor, ipAddress = '') {
    const existing = await productRepository.findById(id);
    if (!existing) throw new AppError('Product not found', 404);

    await getDb().transaction(async (tx) => {
      await productRepository.remove(id, tx);
      await auditLogRepository.create(
        {
          userId: actor.id,
          username: actor.username,
          role: actor.role,
          action: 'DELETE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: id,
          details: { name: existing.name },
          ipAddress,
        },
        tx
      );
    });

    return { message: `Product "${existing.name}" deleted` };
  },
};

module.exports = productService;
