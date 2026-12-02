class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

function cleanOptionalText(val) {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanOptionalNumber(val, fieldLabel) {
  if (val === undefined || val === null || String(val).trim() === '') {
    return null;
  }
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${fieldLabel} must be a valid non-negative number`, 400);
  }
  return num;
}

function cleanOptionalInt(val) {
  if (val === undefined || val === null || String(val).trim() === '') {
    return null;
  }
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function validateProductPayload(body, isUpdate = false) {
  const data = {};

  if (!isUpdate || body.name !== undefined) {
    const name = cleanOptionalText(body.name);
    if (!name) {
      throw new AppError('Product Name is required', 400);
    }
    data.name = name;
  }

  if (!isUpdate || body.selling_price !== undefined) {
    if (body.selling_price === undefined || body.selling_price === null || String(body.selling_price).trim() === '') {
      throw new AppError('Selling Price is required', 400);
    }
    const price = Number(body.selling_price);
    if (!Number.isFinite(price) || price < 0) {
      throw new AppError('Selling Price must be a valid non-negative number', 400);
    }
    data.selling_price = Math.round(price * 100) / 100;
  }

  if (!isUpdate || body.stock_quantity !== undefined) {
    if (body.stock_quantity === undefined || body.stock_quantity === null || String(body.stock_quantity).trim() === '') {
      throw new AppError('Available Quantity is required', 400);
    }
    const qty = Number(body.stock_quantity);
    if (!Number.isInteger(qty) || qty < 0) {
      throw new AppError('Available Quantity must be a non-negative whole number', 400);
    }
    data.stock_quantity = qty;
  }

  // Optional fields — never fail validation when blank or omitted!
  if (!isUpdate || body.image_url !== undefined) data.image_url = cleanOptionalText(body.image_url);
  if (!isUpdate || body.gallery_images !== undefined) {
    let gallery = body.gallery_images;
    if (typeof gallery === 'string') {
      const trimmed = gallery.trim();
      if (!trimmed) {
        gallery = [];
      } else if (trimmed.startsWith('[')) {
        try {
          gallery = JSON.parse(trimmed);
        } catch {
          gallery = [trimmed];
        }
      } else {
        gallery = trimmed
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
    } else if (!Array.isArray(gallery)) {
      gallery = [];
    }
    data.gallery_images = JSON.stringify(gallery.filter(Boolean));
  }

  if (!isUpdate || body.category_id !== undefined) data.category_id = cleanOptionalInt(body.category_id);
  if (!isUpdate || body.description !== undefined) data.description = cleanOptionalText(body.description);
  if (!isUpdate || body.brand !== undefined) data.brand = cleanOptionalText(body.brand);
  if (!isUpdate || body.sku !== undefined) data.sku = cleanOptionalText(body.sku);
  if (!isUpdate || body.barcode !== undefined) data.barcode = cleanOptionalText(body.barcode);
  if (!isUpdate || body.qr_code !== undefined) data.qr_code = cleanOptionalText(body.qr_code);
  if (!isUpdate || body.cost_price !== undefined) data.cost_price = cleanOptionalNumber(body.cost_price, 'Product Cost Price');
  if (!isUpdate || body.supplier_name !== undefined) data.supplier_name = cleanOptionalText(body.supplier_name);
  if (!isUpdate || body.gst_percentage !== undefined) {
    const gst = cleanOptionalNumber(body.gst_percentage, 'GST Percentage');
    if (gst !== null && gst > 100) {
      throw new AppError('GST Percentage cannot exceed 100', 400);
    }
    data.gst_percentage = gst;
  }
  if (!isUpdate || body.weight !== undefined) data.weight = cleanOptionalText(body.weight);
  if (!isUpdate || body.size !== undefined) data.size = cleanOptionalText(body.size);
  if (!isUpdate || body.color !== undefined) data.color = cleanOptionalText(body.color);
  if (!isUpdate || body.notes !== undefined) data.notes = cleanOptionalText(body.notes);

  if (body.low_stock_threshold !== undefined && String(body.low_stock_threshold).trim() !== '') {
    const threshold = Number(body.low_stock_threshold);
    if (!Number.isInteger(threshold) || threshold < 0) {
      throw new AppError('Low stock threshold must be a non-negative integer', 400);
    }
    data.low_stock_threshold = threshold;
  } else if (!isUpdate) {
    data.low_stock_threshold = 5;
  }

  return data;
}

module.exports = {
  AppError,
  cleanOptionalText,
  cleanOptionalNumber,
  cleanOptionalInt,
  validateProductPayload,
};
