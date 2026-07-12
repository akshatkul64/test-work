# TransitOps Backend API

Fleet/trip management backend built with **Node.js + Express**, **Prisma ORM** (SQLite), **JWT authentication**, and **Zod validation**.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run migration + seed in one command
npm run setup

# 3. Start the development server (auto-restarts on file changes)
npm run dev
```

The server starts on **http://localhost:3000**.

---

## Available Scripts

| Script          | Command                       | Description                              |
| --------------- | ----------------------------- | ---------------------------------------- |
| `npm run dev`   | `node --watch server.js`      | Start dev server with auto-restart       |
| `npm start`     | `node server.js`              | Start production server                  |
| `npm run setup` | migrate + seed                | One-shot DB setup                        |
| `npm run db:migrate` | `npx prisma migrate dev` | Run Prisma migrations                   |
| `npm run db:seed`    | `node prisma/seed.js`    | Seed the database                        |
| `npm run db:reset`   | `npx prisma migrate reset --force` | Drop and recreate DB         |
| `npm run db:studio`  | `npx prisma studio`     | Open Prisma Studio GUI (port 5555)       |

---

## Seed Data (Credentials)

All users have password: **`password123`**

| Role              | Email                             |
| ----------------- | --------------------------------- |
| Fleet Manager     | `fleetmanager@transitops.in`      |
| Dispatcher        | `dispatcher@transitops.in`        |
| Safety Officer    | `safetyofficer@transitops.in`     |
| Financial Analyst | `financialanalyst@transitops.in`  |

---

## RBAC Permission Matrix

| Role              | fleet  | drivers | trips  | fuelExpenses | analytics |
| ----------------- | ------ | ------- | ------ | ------------ | --------- |
| Fleet Manager     | full   | full    | none   | none         | full      |
| Dispatcher        | view   | none    | full   | none         | none      |
| Safety Officer    | none   | full    | view   | none         | none      |
| Financial Analyst | view   | none    | none   | full         | full      |

- **full** = read + write (GET, POST, PUT, DELETE)
- **view** = read-only (GET)
- **none** = 403 Forbidden

---

## Project Structure

```
TrackForge/
├── server.js                  # Express app entry point
├── package.json
├── prisma.config.ts           # Prisma 7 CLI config (datasource URL)
├── .env                       # DATABASE_URL, JWT_SECRET, PORT
│
├── prisma/
│   ├── schema.prisma          # Data models (User, Vehicle, Driver)
│   ├── seed.js                # Database seed script
│   ├── dev.db                 # SQLite database file (generated)
│   ├── generated/prisma/      # Generated Prisma client (generated)
│   └── migrations/            # Migration history
│
├── controllers/
│   ├── authController.js      # Login (with lockout) + Register
│   ├── vehicleController.js   # Vehicle CRUD
│   ├── driverController.js    # Driver CRUD
│   └── dashboardController.js # Summary stats
│
├── middleware/
│   ├── auth.js                # verifyToken + requireRole(module, level)
│   └── validate.js            # Zod schemas + validate() middleware
│
├── routes/
│   ├── auth.js                # POST /auth/login, /auth/register
│   ├── vehicles.js            # /vehicles CRUD routes
│   ├── drivers.js             # /drivers CRUD routes
│   └── dashboard.js           # GET /dashboard/summary
│
└── services/
    └── prisma.js              # Shared Prisma client instance
```

---

## API Reference

### Authentication

#### `POST /auth/register`

> Unprotected — for seeding/demo only.

**Request:**
```json
{
  "name": "Fleet Manager",
  "email": "fleetmanager@transitops.in",
  "password": "password123",
  "role": "FleetManager"
}
```
**Roles:** `FleetManager` | `Dispatcher` | `SafetyOfficer` | `FinancialAnalyst`

**Response (201):**
```json
{
  "id": 1,
  "name": "Fleet Manager",
  "email": "fleetmanager@transitops.in",
  "role": "FleetManager",
  "createdAt": "2026-07-12T04:06:42.000Z"
}
```

**Error (409):**
```json
{ "error": "Email already registered" }
```

---

#### `POST /auth/login`

**Request:**
```json
{
  "email": "fleetmanager@transitops.in",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "name": "Fleet Manager",
    "email": "fleetmanager@transitops.in",
    "role": "FleetManager"
  }
}
```

**Error (401) — wrong credentials:**
```json
{
  "error": "Invalid email or password",
  "remainingAttempts": 4
}
```

**Error (423) — account locked after 5 failures:**
```json
{
  "error": "Account locked due to too many failed login attempts. Try again in 15 minutes.",
  "lockedUntil": "2026-07-12T04:30:00.000Z"
}
```

---

### Vehicles

> All endpoints require `Authorization: Bearer <token>`.
> GET requires `fleet: view` access. POST/PUT/DELETE require `fleet: full`.

#### `GET /vehicles`

**Query params (all optional):** `?type=Van&status=Available&region=North`

**Response (200):**
```json
{
  "data": [
    {
      "id": 1,
      "regNumber": "VAN-05",
      "name": "City Van 05",
      "type": "Van",
      "maxLoadKg": 500,
      "odometer": 12500,
      "acquisitionCost": 850000,
      "status": "Available",
      "region": "North",
      "createdAt": "2026-07-12T04:06:42.404Z",
      "updatedAt": "2026-07-12T04:06:42.404Z"
    }
  ],
  "count": 1
}
```

---

#### `GET /vehicles/:id`

**Response (200):**
```json
{
  "id": 1,
  "regNumber": "VAN-05",
  "name": "City Van 05",
  "type": "Van",
  "maxLoadKg": 500,
  "odometer": 12500,
  "acquisitionCost": 850000,
  "status": "Available",
  "region": "North",
  "createdAt": "2026-07-12T04:06:42.404Z",
  "updatedAt": "2026-07-12T04:06:42.404Z"
}
```

**Error (404):**
```json
{ "error": "Vehicle not found" }
```

---

#### `POST /vehicles`

**Request:**
```json
{
  "regNumber": "BUS-01",
  "name": "City Bus 01",
  "type": "Bus",
  "maxLoadKg": 2000,
  "odometer": 0,
  "acquisitionCost": 3500000,
  "status": "Available",
  "region": "North"
}
```

| Field             | Type    | Required | Notes                                      |
| ----------------- | ------- | -------- | ------------------------------------------ |
| `regNumber`       | string  | ✅       | Must be unique                             |
| `name`            | string  | ✅       |                                            |
| `type`            | string  | ✅       | `Van` \| `Truck` \| `Mini` \| `Bus`       |
| `maxLoadKg`       | number  | ✅       | Must be positive                           |
| `odometer`        | number  | ❌       | Defaults to `0`, must be ≥ 0              |
| `acquisitionCost` | number  | ✅       | Must be positive                           |
| `status`          | string  | ❌       | Defaults to `Available`. Options: `Available` \| `OnTrip` \| `InShop` \| `Retired` |
| `region`          | string  | ✅       |                                            |

**Response (201):** Returns the created vehicle object (same shape as GET by id).

**Error (409):**
```json
{ "error": "Registration number already exists" }
```

**Error (400) — validation:**
```json
{
  "error": "Validation failed",
  "details": [
    { "field": "maxLoadKg", "message": "maxLoadKg must be a positive number" }
  ]
}
```

---

#### `PUT /vehicles/:id`

**Request:** Partial object (any subset of POST fields).
```json
{
  "status": "InShop",
  "odometer": 13000
}
```

**Response (200):** Returns the updated vehicle object.

**Error (404):**
```json
{ "error": "Vehicle not found" }
```

---

#### `DELETE /vehicles/:id`

**Response (200):**
```json
{ "message": "Vehicle deleted successfully" }
```

---

### Drivers

> All endpoints require `Authorization: Bearer <token>`.
> GET requires `drivers: view` access. POST/PUT/DELETE require `drivers: full`.

#### `GET /drivers`

**Query params (optional):** `?status=Available`

**Response (200):**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Alex",
      "licenseNumber": "DL-2026-A001",
      "licenseCategory": "HMV",
      "licenseExpiry": "2028-12-31T00:00:00.000Z",
      "contact": "+91-9000000001",
      "safetyScore": 95,
      "status": "Available",
      "createdAt": "2026-07-12T04:06:42.430Z",
      "updatedAt": "2026-07-12T04:06:42.430Z"
    }
  ],
  "count": 1
}
```

---

#### `GET /drivers/:id`

**Response (200):** Single driver object (same shape as list item).

**Error (404):**
```json
{ "error": "Driver not found" }
```

---

#### `POST /drivers`

**Request:**
```json
{
  "name": "Rajesh",
  "licenseNumber": "DL-2026-R005",
  "licenseCategory": "HMV",
  "licenseExpiry": "2028-06-15",
  "contact": "+91-9000000005",
  "safetyScore": 80,
  "status": "Available"
}
```

| Field             | Type    | Required | Notes                                        |
| ----------------- | ------- | -------- | -------------------------------------------- |
| `name`            | string  | ✅       |                                              |
| `licenseNumber`   | string  | ✅       | Must be unique                               |
| `licenseCategory` | string  | ✅       |                                              |
| `licenseExpiry`   | string  | ✅       | Format: `YYYY-MM-DD`                        |
| `contact`         | string  | ✅       |                                              |
| `safetyScore`     | int     | ❌       | 0–100, defaults to `100`                    |
| `status`          | string  | ❌       | Defaults to `Available`. Options: `Available` \| `OnTrip` \| `OffDuty` \| `Suspended` |

**Response (201):** Returns the created driver object.

**Error (409):**
```json
{ "error": "License number already exists" }
```

---

#### `PUT /drivers/:id`

**Request:** Partial object (any subset of POST fields).

**Response (200):** Returns the updated driver object.

---

#### `DELETE /drivers/:id`

**Response (200):**
```json
{ "message": "Driver deleted successfully" }
```

---

### Dashboard

#### `GET /dashboard/summary`

> Requires authentication (any role).

**Response (200):**
```json
{
  "activeVehicles": 3,
  "availableVehicles": 1,
  "vehiclesInMaintenance": 1,
  "activeTrips": 0,
  "pendingTrips": 0,
  "driversOnDuty": 2,
  "fleetUtilizationPercent": 33.33
}
```

| Field                     | Description                                        |
| ------------------------- | -------------------------------------------------- |
| `activeVehicles`          | Total vehicles minus Retired                       |
| `availableVehicles`       | Vehicles with status `Available`                   |
| `vehiclesInMaintenance`   | Vehicles with status `InShop`                      |
| `activeTrips`             | **TODO** — Person B (Trip model)                   |
| `pendingTrips`            | **TODO** — Person B (Trip model)                   |
| `driversOnDuty`           | Drivers with status `Available` or `OnTrip`        |
| `fleetUtilizationPercent` | `(OnTrip / non-retired) × 100`, rounded to 2 decimals |

---

### Common Error Responses

**401 — Unauthorized:**
```json
{ "error": "Missing or malformed Authorization header" }
{ "error": "Token has expired" }
{ "error": "Invalid token" }
```

**403 — Forbidden:**
```json
{ "error": "Access denied: role 'Dispatcher' has no access to module 'drivers'" }
{ "error": "Access denied: role 'Dispatcher' has 'view' access to module 'fleet', but 'full' is required" }
```

**404 — Not Found:**
```json
{ "error": "Vehicle not found" }
{ "error": "Route GET /nonexistent not found" }
```

**400 — Validation Error:**
```json
{
  "error": "Validation failed",
  "details": [
    { "field": "email", "message": "Invalid email format" },
    { "field": "maxLoadKg", "message": "maxLoadKg must be a positive number" }
  ]
}
```

---

### Health Check

#### `GET /health`

> Unprotected.

**Response (200):**
```json
{ "status": "ok", "timestamp": "2026-07-12T04:07:37.246Z" }
```

---

## For Teammates

### Person B (Trip / Maintenance)

1. Add your `Trip` and `Maintenance` models to `prisma/schema.prisma`
2. Run `npm run db:migrate` to create a new migration
3. Create controllers in `controllers/`, routes in `routes/`
4. Wire routes in `server.js` using `app.use('/trips', tripRoutes)`
5. Update `dashboardController.js` to replace `activeTrips: 0` and `pendingTrips: 0` with real Trip counts
6. Use `requireRole('trips', 'full')` / `requireRole('trips', 'view')` for RBAC

### Person C (React Frontend)

1. Base URL: `http://localhost:3000`
2. Login → store the `token` from response
3. Send `Authorization: Bearer <token>` header on all subsequent requests
4. Vehicle/Driver list responses are wrapped: `{ data: [...], count: N }`
5. Single item responses return the object directly (no wrapper)
6. Errors always have shape: `{ error: "message" }` or `{ error: "message", details: [...] }`
