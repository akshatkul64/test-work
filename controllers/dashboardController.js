const prisma = require('../services/prisma');

/**
 * GET /dashboard/summary
 * Returns fleet/driver overview counts.
 * Trip counts are placeholders (0) — Person B will extend when Trip model is ready.
 */
async function summary(req, res) {
  try {
    // Vehicle counts
    const totalVehicles = await prisma.vehicle.count();
    const availableVehicles = await prisma.vehicle.count({ where: { status: 'Available' } });
    const onTripVehicles = await prisma.vehicle.count({ where: { status: 'OnTrip' } });
    const inShopVehicles = await prisma.vehicle.count({ where: { status: 'InShop' } });
    const retiredVehicles = await prisma.vehicle.count({ where: { status: 'Retired' } });

    const activeVehicles = totalVehicles - retiredVehicles; // non-retired
    const nonRetired = totalVehicles - retiredVehicles;

    // Fleet utilization = OnTrip / non-retired * 100
    const fleetUtilizationPercent =
      nonRetired > 0 ? Math.round((onTripVehicles / nonRetired) * 100 * 100) / 100 : 0;

    // Driver counts
    const driversOnDuty = await prisma.driver.count({
      where: { status: { in: ['Available', 'OnTrip'] } },
    });

    return res.json({
      activeVehicles,
      availableVehicles,
      vehiclesInMaintenance: inShopVehicles,
      activeTrips: 0,      // TODO: Person B — count from Trip model where status = 'InProgress'
      pendingTrips: 0,     // TODO: Person B — count from Trip model where status = 'Scheduled'
      driversOnDuty,
      fleetUtilizationPercent,
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { summary };
