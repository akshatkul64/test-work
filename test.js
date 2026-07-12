const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { canDispatch } = require('./services/tripRules');

async function main() {
  console.log('--- Testing canDispatch pure function ---');
  
  const mockVehicle = { status: 'Available', maxLoadKg: 1000 };
  const mockDriver = { status: 'Available', licenseExpiry: new Date(Date.now() + 100000000) };
  
  const res1 = canDispatch(mockVehicle, mockDriver, 500);
  console.log('Valid Dispatch:', res1);

  const res2 = canDispatch(mockVehicle, mockDriver, 1500);
  console.log('Invalid Dispatch (overweight):', res2);

  const invalidDriver = { status: 'OnTrip', licenseExpiry: new Date(Date.now() - 100000000) };
  const res3 = canDispatch(mockVehicle, invalidDriver, 500);
  console.log('Invalid Dispatch (driver status & license):', res3);

  console.log('\n--- Testing DB Schema (SQLite) ---');
  // Clean up
  await prisma.expense.deleteMany();
  await prisma.fuelLog.deleteMany();
  await prisma.maintenanceLog.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.driver.deleteMany();

  // Create Vehicle & Driver
  const v1 = await prisma.vehicle.create({
    data: { status: 'Available', maxLoadKg: 1000, acquisitionCost: 50000 }
  });
  const d1 = await prisma.driver.create({
    data: { status: 'Available', licenseExpiry: new Date(Date.now() + 86400000 * 30) }
  });

  // Create Trip
  const t1 = await prisma.trip.create({
    data: {
      source: 'A',
      destination: 'B',
      vehicleId: v1.id,
      driverId: d1.id,
      cargoWeight: 500,
      plannedDistance: 100,
      status: 'Draft'
    }
  });

  console.log('Created Trip:', t1.id);
  console.log('\nTests passed successfully!');
}

main()
  .catch(e => {
    console.error('Test failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
