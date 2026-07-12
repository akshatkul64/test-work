const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const requireRole = require('../middlewares/requireRole'); // Assuming this exists
const { canDispatch } = require('../services/tripRules');

// 1. GET /trips (list, with status filter)
// Dispatcher: full, Safety Officer: view only
router.get('/trips', requireRole('trips', 'view'), async (req, res) => {
  const { status } = req.query;
  const where = status ? { status } : {};
  try {
    const trips = await prisma.trip.findMany({ where });
    res.json(trips);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trips' });
  }
});

// 2. GET /vehicles/available
router.get('/vehicles/available', requireRole('trips', 'view'), async (req, res) => {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: {
        status: 'Available' // Automatically filters out Retired/InShop/OnTrip
      }
    });
    res.json(vehicles);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch available vehicles' });
  }
});

// 3. GET /drivers/available
router.get('/drivers/available', requireRole('trips', 'view'), async (req, res) => {
  try {
    const drivers = await prisma.driver.findMany({
      where: {
        status: 'Available'
      }
    });
    res.json(drivers);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch available drivers' });
  }
});

// 4. POST /trips (create as Draft)
router.post('/trips', requireRole('trips', 'full'), async (req, res) => {
  const { source, destination, vehicleId, driverId, cargoWeight, plannedDistance } = req.body;

  try {
    // Run validation first (even for drafts, good to check)
    const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
    const driver = await prisma.driver.findUnique({ where: { id: driverId } });

    if (!vehicle || !driver) {
      return res.status(404).json({ error: 'Vehicle or Driver not found' });
    }

    const validation = canDispatch(vehicle, driver, cargoWeight);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors });
    }

    const trip = await prisma.trip.create({
      data: {
        source,
        destination,
        vehicleId,
        driverId,
        cargoWeight,
        plannedDistance,
        status: 'Draft'
      }
    });

    res.status(201).json(trip);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create trip' });
  }
});

// 5. PUT /trips/:id/dispatch
router.put('/trips/:id/dispatch', requireRole('trips', 'full'), async (req, res) => {
  const { id } = req.params;

  try {
    const trip = await prisma.trip.findUnique({
      where: { id: Number(id) },
      include: { vehicle: true, driver: true }
    });

    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.status !== 'Draft') return res.status(400).json({ error: 'Only Draft trips can be dispatched' });

    // Validate again server-side
    const validation = canDispatch(trip.vehicle, trip.driver, trip.cargoWeight);
    if (!validation.valid) {
      return res.status(400).json({ errors: validation.errors });
    }

    // Transaction to update all statuses safely
    const [updatedTrip, updatedVehicle, updatedDriver] = await prisma.$transaction([
      prisma.trip.update({
        where: { id: trip.id },
        data: { status: 'Dispatched' }
      }),
      prisma.vehicle.update({
        where: { id: trip.vehicleId },
        data: { status: 'OnTrip' }
      }),
      prisma.driver.update({
        where: { id: trip.driverId },
        data: { status: 'OnTrip' }
      })
    ]);

    res.json({ trip: updatedTrip, vehicle: updatedVehicle, driver: updatedDriver });
  } catch (error) {
    res.status(500).json({ error: 'Failed to dispatch trip' });
  }
});

// 6. PUT /trips/:id/complete
router.put('/trips/:id/complete', requireRole('trips', 'full'), async (req, res) => {
  const { id } = req.params;
  const { actualDistance, fuelConsumed, fuelCost } = req.body;

  try {
    const trip = await prisma.trip.findUnique({
      where: { id: Number(id) },
      include: { vehicle: true }
    });

    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    if (trip.status !== 'Dispatched') return res.status(400).json({ error: 'Only Dispatched trips can be completed' });

    const operations = [
      prisma.trip.update({
        where: { id: trip.id },
        data: { 
          status: 'Completed', 
          actualDistance, 
          fuelConsumed, 
          completedAt: new Date() 
        }
      }),
      prisma.vehicle.update({
        where: { id: trip.vehicleId },
        data: { 
          status: 'Available',
          odometer: (trip.vehicle.odometer || 0) + actualDistance
        }
      }),
      prisma.driver.update({
        where: { id: trip.driverId },
        data: { status: 'Available' }
      })
    ];

    if (fuelConsumed && fuelCost) {
      operations.push(
        prisma.fuelLog.create({
          data: {
            vehicleId: trip.vehicleId,
            liters: fuelConsumed,
            cost: fuelCost
          }
        })
      );
    }

    const results = await prisma.$transaction(operations);
    res.json({ message: 'Trip completed successfully', data: results });
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete trip' });
  }
});

// 7. PUT /trips/:id/cancel
router.put('/trips/:id/cancel', requireRole('trips', 'full'), async (req, res) => {
  const { id } = req.params;

  try {
    const trip = await prisma.trip.findUnique({ where: { id: Number(id) } });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const operations = [
      prisma.trip.update({
        where: { id: trip.id },
        data: { status: 'Cancelled' }
      })
    ];

    // If it was already dispatched, we need to free up the vehicle and driver
    if (trip.status === 'Dispatched') {
      operations.push(
        prisma.vehicle.update({
          where: { id: trip.vehicleId },
          data: { status: 'Available' }
        }),
        prisma.driver.update({
          where: { id: trip.driverId },
          data: { status: 'Available' }
        })
      );
    }

    const results = await prisma.$transaction(operations);
    res.json({ message: 'Trip cancelled', data: results });
  } catch (error) {
    res.status(500).json({ error: 'Failed to cancel trip' });
  }
});

module.exports = router;
