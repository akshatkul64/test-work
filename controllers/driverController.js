const prisma = require('../services/prisma');

/**
 * GET /drivers
 * Lists all drivers with optional query-param filters: status.
 */
async function list(req, res) {
  try {
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;

    const drivers = await prisma.driver.findMany({ where, orderBy: { id: 'asc' } });
    return res.json({ data: drivers, count: drivers.length });
  } catch (err) {
    console.error('Driver list error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /drivers/:id
 */
async function getById(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid driver ID' });

    const driver = await prisma.driver.findUnique({ where: { id } });
    if (!driver) return res.status(404).json({ error: 'Driver not found' });

    return res.json(driver);
  } catch (err) {
    console.error('Driver getById error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /drivers
 */
async function create(req, res) {
  try {
    const data = { ...req.validatedBody };
    // Convert licenseExpiry string to Date object
    data.licenseExpiry = new Date(data.licenseExpiry);

    const driver = await prisma.driver.create({ data });
    return res.status(201).json(driver);
  } catch (err) {
    if (err.code === 'P2002' && err.meta?.target?.includes('licenseNumber')) {
      return res.status(409).json({ error: 'License number already exists' });
    }
    console.error('Driver create error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * PUT /drivers/:id
 */
async function update(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid driver ID' });

    const existing = await prisma.driver.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Driver not found' });

    const data = { ...req.validatedBody };
    // Convert licenseExpiry string to Date if provided
    if (data.licenseExpiry) {
      data.licenseExpiry = new Date(data.licenseExpiry);
    }

    const driver = await prisma.driver.update({ where: { id }, data });
    return res.json(driver);
  } catch (err) {
    if (err.code === 'P2002' && err.meta?.target?.includes('licenseNumber')) {
      return res.status(409).json({ error: 'License number already exists' });
    }
    console.error('Driver update error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * DELETE /drivers/:id
 */
async function remove(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid driver ID' });

    const existing = await prisma.driver.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Driver not found' });

    await prisma.driver.delete({ where: { id } });
    return res.json({ message: 'Driver deleted successfully' });
  } catch (err) {
    console.error('Driver delete error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { list, getById, create, update, remove };
