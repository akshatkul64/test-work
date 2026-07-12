const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

router.get('/analytics/summary', async (req, res) => {
  try {
    // 1. Fuel Efficiency (avg distance/fuel across completed trips)
    const completedTrips = await prisma.trip.findMany({
      where: { status: 'Completed', actualDistance: { not: null }, fuelConsumed: { not: null } }
    });

    let totalDistance = 0;
    let totalFuel = 0;
    completedTrips.forEach(trip => {
      totalDistance += trip.actualDistance;
      totalFuel += trip.fuelConsumed;
    });
    const fuelEfficiency = totalFuel > 0 ? (totalDistance / totalFuel) : 0;

    // 2. Fleet Utilization (%)
    // Active vehicles (OnTrip) / Total Vehicles (excluding Retired)
    const activeVehicles = await prisma.vehicle.count({ where: { status: 'OnTrip' } });
    const totalVehicles = await prisma.vehicle.count({ where: { status: { not: 'Retired' } } });
    const fleetUtilization = totalVehicles > 0 ? (activeVehicles / totalVehicles) * 100 : 0;

    // 3. Operational Cost (total across fleet)
    const totalFuelCostAgg = await prisma.fuelLog.aggregate({ _sum: { cost: true } });
    const totalMaintenanceCostAgg = await prisma.maintenanceLog.aggregate({ _sum: { cost: true } });
    const operationalCost = (totalFuelCostAgg._sum.cost || 0) + (totalMaintenanceCostAgg._sum.cost || 0);

    // 4. Per-vehicle ROI
    // ROI = (revenue - (maintenanceCost + fuelCost)) / acquisitionCost
    // Assumption: flat rate of ₹50/km per completed trip.
    const REVENUE_PER_KM = 50;
    const vehicles = await prisma.vehicle.findMany({
      include: {
        trips: { where: { status: 'Completed' } },
        maintenanceLogs: true,
        fuelLogs: true
      }
    });

    const perVehicleROI = vehicles.map(v => {
      const vDistance = v.trips.reduce((acc, t) => acc + (t.actualDistance || 0), 0);
      const vRevenue = vDistance * REVENUE_PER_KM;
      
      const vMaintCost = v.maintenanceLogs.reduce((acc, log) => acc + log.cost, 0);
      const vFuelCost = v.fuelLogs.reduce((acc, log) => acc + log.cost, 0);

      const acqCost = v.acquisitionCost || 1; // avoid div/0, assume teammate added acquisitionCost to Vehicle
      const roi = (vRevenue - (vMaintCost + vFuelCost)) / acqCost;

      return {
        vehicleId: v.id,
        roi
      };
    });

    res.json({
      fuelEfficiency,
      fleetUtilization,
      operationalCost,
      perVehicleROI
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
