const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const requireRole = require('../middlewares/requireRole');

router.use(requireRole('fuelExpenses', 'full'));

// 1. POST /fuel-logs
router.post('/fuel-logs', async (req, res) => {
  const { vehicleId, liters, cost } = req.body;
  try {
    const log = await prisma.fuelLog.create({
      data: { vehicleId, liters, cost }
    });
    res.status(201).json(log);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create fuel log' });
  }
});

// 2. GET /fuel-logs
router.get('/fuel-logs', async (req, res) => {
  try {
    const logs = await prisma.fuelLog.findMany();
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch fuel logs' });
  }
});

// 3. POST /expenses
router.post('/expenses', async (req, res) => {
  const { vehicleId, tripId, type, amount } = req.body;
  try {
    const expense = await prisma.expense.create({
      data: { vehicleId, tripId, type, amount }
    });
    res.status(201).json(expense);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create expense' });
  }
});

// 4. GET /expenses
router.get('/expenses', async (req, res) => {
  try {
    const expenses = await prisma.expense.findMany();
    res.json(expenses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// 5. GET /vehicles/:id/operational-cost
router.get('/vehicles/:id/operational-cost', async (req, res) => {
  const vehicleId = Number(req.params.id);

  try {
    const fuelAgg = await prisma.fuelLog.aggregate({
      _sum: { cost: true },
      where: { vehicleId }
    });
    const maintenanceAgg = await prisma.maintenanceLog.aggregate({
      _sum: { cost: true },
      where: { vehicleId }
    });

    const fuelCost = fuelAgg._sum.cost || 0;
    const maintenanceCost = maintenanceAgg._sum.cost || 0;

    res.json({
      vehicleId,
      fuelCost,
      maintenanceCost,
      total: fuelCost + maintenanceCost
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch operational costs' });
  }
});

module.exports = router;
