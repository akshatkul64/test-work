const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const requireRole = require('../middlewares/requireRole');

// 1. POST /maintenance (Create new log)
router.post('/maintenance', requireRole('fleet', 'full'), async (req, res) => {
  const { vehicleId, description, cost } = req.body;

  try {
    const [maintenanceLog, vehicle] = await prisma.$transaction([
      prisma.maintenanceLog.create({
        data: {
          vehicleId,
          description,
          cost,
          status: 'Active'
        }
      }),
      prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'InShop' }
      })
    ]);

    res.status(201).json({ maintenanceLog, vehicle });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create maintenance log' });
  }
});

// 2. PUT /maintenance/:id/close
router.put('/maintenance/:id/close', requireRole('fleet', 'full'), async (req, res) => {
  const { id } = req.params;

  try {
    const log = await prisma.maintenanceLog.findUnique({
      where: { id: Number(id) },
      include: { vehicle: true }
    });

    if (!log) return res.status(404).json({ error: 'Maintenance log not found' });
    if (log.status !== 'Active') return res.status(400).json({ error: 'Log is already closed' });

    const operations = [
      prisma.maintenanceLog.update({
        where: { id: log.id },
        data: { status: 'Closed', endDate: new Date() }
      })
    ];

    // Only restore status to Available if the vehicle isn't Retired
    if (log.vehicle.status !== 'Retired') {
      operations.push(
        prisma.vehicle.update({
          where: { id: log.vehicleId },
          data: { status: 'Available' }
        })
      );
    }

    const results = await prisma.$transaction(operations);
    res.json({ message: 'Maintenance closed', results });
  } catch (error) {
    res.status(500).json({ error: 'Failed to close maintenance log' });
  }
});

// 3. GET /maintenance
router.get('/maintenance', requireRole('fleet', 'full'), async (req, res) => {
  try {
    const logs = await prisma.maintenanceLog.findMany();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch maintenance logs' });
  }
});

module.exports = router;
