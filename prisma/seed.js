const { PrismaClient } = require('./generated/prisma');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const dbPath = path.join(__dirname, 'dev.db');
const adapter = new PrismaBetterSqlite3({ url: dbPath });
const prisma = new PrismaClient({ adapter });


async function main() {
  console.log('🌱 Seeding database...\n');

  // ─── Users (one per role) ────────────────────────────────────
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    { name: 'Fleet Manager',      email: 'fleetmanager@transitops.in',      role: 'FleetManager' },
    { name: 'Dispatcher',         email: 'dispatcher@transitops.in',        role: 'Dispatcher' },
    { name: 'Safety Officer',     email: 'safetyofficer@transitops.in',     role: 'SafetyOfficer' },
    { name: 'Financial Analyst',  email: 'financialanalyst@transitops.in',  role: 'FinancialAnalyst' },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
    console.log(`  ✓ User: ${u.email} (${u.role})`);
  }

  // ─── Vehicles ────────────────────────────────────────────────
  const vehicles = [
    {
      regNumber: 'VAN-05',
      name: 'City Van 05',
      type: 'Van',
      maxLoadKg: 500,
      odometer: 12500,
      acquisitionCost: 850000,
      status: 'Available',
      region: 'North',
    },
    {
      regNumber: 'TRUCK-11',
      name: 'Heavy Truck 11',
      type: 'Truck',
      maxLoadKg: 5000,
      odometer: 45000,
      acquisitionCost: 2500000,
      status: 'OnTrip',
      region: 'South',
    },
    {
      regNumber: 'MINI-03',
      name: 'Mini Hauler 03',
      type: 'Mini',
      maxLoadKg: 1000,
      odometer: 8200,
      acquisitionCost: 600000,
      status: 'InShop',
      region: 'East',
    },
    {
      regNumber: 'VAN-09',
      name: 'Old Van 09',
      type: 'Van',
      maxLoadKg: 750,
      odometer: 98000,
      acquisitionCost: 400000,
      status: 'Retired',
      region: 'West',
    },
  ];

  for (const v of vehicles) {
    await prisma.vehicle.upsert({
      where: { regNumber: v.regNumber },
      update: {},
      create: v,
    });
    console.log(`  ✓ Vehicle: ${v.regNumber} (${v.type}, ${v.status})`);
  }

  // ─── Drivers ─────────────────────────────────────────────────
  const drivers = [
    {
      name: 'Alex',
      licenseNumber: 'DL-2026-A001',
      licenseCategory: 'HMV',
      licenseExpiry: new Date('2028-12-31'),
      contact: '+91-9000000001',
      safetyScore: 95,
      status: 'Available',
    },
    {
      name: 'John',
      licenseNumber: 'DL-2024-J002',
      licenseCategory: 'LMV',
      licenseExpiry: new Date('2024-06-30'), // expired
      contact: '+91-9000000002',
      safetyScore: 40,
      status: 'Suspended',
    },
    {
      name: 'Priya',
      licenseNumber: 'DL-2026-P003',
      licenseCategory: 'HMV',
      licenseExpiry: new Date('2027-09-15'),
      contact: '+91-9000000003',
      safetyScore: 88,
      status: 'OnTrip',
    },
    {
      name: 'Suresh',
      licenseNumber: 'DL-2026-S004',
      licenseCategory: 'LMV',
      licenseExpiry: new Date('2027-03-20'),
      contact: '+91-9000000004',
      safetyScore: 72,
      status: 'OffDuty',
    },
  ];

  for (const d of drivers) {
    await prisma.driver.upsert({
      where: { licenseNumber: d.licenseNumber },
      update: {},
      create: d,
    });
    console.log(`  ✓ Driver: ${d.name} (${d.status})`);
  }

  console.log('\n✅ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
