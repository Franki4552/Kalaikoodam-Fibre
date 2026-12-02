const { AppError } = require('../domain/validators');
const categoryRepository = require('../repositories/categoryRepository');
const auditLogRepository = require('../repositories/auditLogRepository');
const { slugify } = require('../database/seed');

const categoryService = {
  async listCategories(includeInactive = false) {
    return categoryRepository.listAll(includeInactive);
  },

  async createCategory({ name, description }, actor, ipAddress = '') {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      throw new AppError('Category name is required', 400);
    }
    const existing = await categoryRepository.findByName(cleanName);
    if (existing) {
      throw new AppError(`Category "${cleanName}" already exists`, 409);
    }
    const created = await categoryRepository.create({
      name: cleanName,
      slug: slugify(cleanName),
      description: description ? String(description).trim() : null,
    });

    await auditLogRepository.create({
      userId: actor.id,
      username: actor.username,
      role: actor.role,
      action: 'CREATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: created.id,
      details: { name: created.name },
      ipAddress,
    });

    return created;
  },

  async updateCategory(id, { name, description, is_active = 1 }, actor, ipAddress = '') {
    const existing = await categoryRepository.findById(id);
    if (!existing) throw new AppError('Category not found', 404);

    const cleanName = String(name || existing.name).trim();
    if (!cleanName) throw new AppError('Category name is required', 400);

    const duplicate = await categoryRepository.findByName(cleanName);
    if (duplicate && duplicate.id !== existing.id) {
      throw new AppError(`Category "${cleanName}" already exists`, 409);
    }

    const updated = await categoryRepository.update(id, {
      name: cleanName,
      slug: slugify(cleanName),
      description: description !== undefined ? description : existing.description,
      is_active,
    });

    await auditLogRepository.create({
      userId: actor.id,
      username: actor.username,
      role: actor.role,
      action: 'UPDATE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: id,
      details: { name: updated.name },
      ipAddress,
    });

    return updated;
  },

  async deleteCategory(id, actor, ipAddress = '') {
    const existing = await categoryRepository.findById(id);
    if (!existing) throw new AppError('Category not found', 404);
    await categoryRepository.remove(id);

    await auditLogRepository.create({
      userId: actor.id,
      username: actor.username,
      role: actor.role,
      action: 'DELETE_CATEGORY',
      entityType: 'CATEGORY',
      entityId: id,
      details: { name: existing.name },
      ipAddress,
    });

    return { message: `Category "${existing.name}" deleted` };
  },
};

module.exports = categoryService;
