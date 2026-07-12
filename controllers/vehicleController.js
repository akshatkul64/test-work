const prisma = require('../services/prisma');

/**
 * GET /vehicles
 * Lists all vehicles with optional query-param filters: type, status, region.
 */
async function list(req, res) {
  try {
    const { type, status, region } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (region) where.region = region;

    const vehicles = await prisma.vehicle.findMany({ where, orderBy: { id: 'asc' } });
    return res.json({ data: vehicles, count: vehicles.length });
  } catch (err) {
    console.error('Vehicle list error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /vehicles/:id
 */
async function getById(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid vehicle ID' });

    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

    return res.json(vehicle);
  } catch (err) {
    console.error('Vehicle getById error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /vehicles
 */
async function create(req, res) {
  try {
    const vehicle = await prisma.vehicle.create({ data: req.validatedBody });
    return res.status(201).json(vehicle);
  } catch (err) {
    // Handle unique constraint violation on regNumber
    if (err.code === 'P2002' && err.meta?.target?.includes('regNumber')) {
      return res.status(409).json({ error: 'Registration number already exists' });
    }
    console.error('Vehicle create error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * PUT /vehicles/:id
 */
async function update(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid vehicle ID' });

    // Check existence first
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Vehicle not found' });

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: req.validatedBody,
    });

    return res.json(vehicle);
  } catch (err) {
    if (err.code === 'P2002' && err.meta?.target?.includes('regNumber')) {
      return res.status(409).json({ error: 'Registration number already exists' });
    }
    console.error('Vehicle update error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * DELETE /vehicles/:id
 */
async function remove(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid vehicle ID' });

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Vehicle not found' });

    await prisma.vehicle.delete({ where: { id } });
    return res.json({ message: 'Vehicle deleted successfully' });
  } catch (err) {
    console.error('Vehicle delete error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { list, getById, create, update, remove };
