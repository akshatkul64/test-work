const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Extending existing GET /dashboard/summary
// Ensure this handles the existing logic but adds trip counts.
router.get('/dashboard/summary', async (req, res) => {
  try {
    // Existing logic might be here... (omitted for brevity, assume we merge)
    
    // New logic:
    const activeTripsCount = await prisma.trip.count({
      where: { status: 'Dispatched' }
    });

    const pendingTripsCount = await prisma.trip.count({
      where: { status: 'Draft' }
    });

    res.json({
      activeTrips: activeTripsCount,
      pendingTrips: pendingTripsCount,
      // ... include any existing stats your teammate built (e.g., totalVehicles, availableVehicles)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard summary' });
  }
});

module.exports = router;
