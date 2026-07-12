const { z } = require('zod');

// ─── User / Auth ─────────────────────────────────────────────

const VALID_ROLES = ['FleetManager', 'Dispatcher', 'SafetyOfficer', 'FinancialAnalyst'];

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(VALID_ROLES, { errorMap: () => ({ message: `Role must be one of: ${VALID_ROLES.join(', ')}` }) }),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// ─── Vehicle ─────────────────────────────────────────────────

const VALID_VEHICLE_TYPES = ['Van', 'Truck', 'Mini', 'Bus'];
const VALID_VEHICLE_STATUSES = ['Available', 'OnTrip', 'InShop', 'Retired'];

const vehicleCreateSchema = z.object({
  regNumber: z.string().min(1, 'Registration number is required'),
  name: z.string().min(1, 'Name is required'),
  type: z.enum(VALID_VEHICLE_TYPES, {
    errorMap: () => ({ message: `Type must be one of: ${VALID_VEHICLE_TYPES.join(', ')}` }),
  }),
  maxLoadKg: z.number().positive('maxLoadKg must be a positive number'),
  odometer: z.number().min(0, 'Odometer must be >= 0').optional().default(0),
  acquisitionCost: z.number().positive('acquisitionCost must be a positive number'),
  status: z
    .enum(VALID_VEHICLE_STATUSES, {
      errorMap: () => ({ message: `Status must be one of: ${VALID_VEHICLE_STATUSES.join(', ')}` }),
    })
    .optional()
    .default('Available'),
  region: z.string().min(1, 'Region is required'),
});

const vehicleUpdateSchema = vehicleCreateSchema.partial();

// ─── Driver ──────────────────────────────────────────────────

const VALID_DRIVER_STATUSES = ['Available', 'OnTrip', 'OffDuty', 'Suspended'];

const driverCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  licenseNumber: z.string().min(1, 'License number is required'),
  licenseCategory: z.string().min(1, 'License category is required'),
  licenseExpiry: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'licenseExpiry must be a valid date string (YYYY-MM-DD)',
  }),
  contact: z.string().min(1, 'Contact is required'),
  safetyScore: z.number().int().min(0).max(100).optional().default(100),
  status: z
    .enum(VALID_DRIVER_STATUSES, {
      errorMap: () => ({ message: `Status must be one of: ${VALID_DRIVER_STATUSES.join(', ')}` }),
    })
    .optional()
    .default('Available'),
});

const driverUpdateSchema = driverCreateSchema.partial();

// ─── Validation middleware factory ───────────────────────────

/**
 * Returns Express middleware that validates req.body against a Zod schema.
 * On failure, returns 400 with structured error details.
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    req.validatedBody = result.data;
    next();
  };
}

module.exports = {
  registerSchema,
  loginSchema,
  vehicleCreateSchema,
  vehicleUpdateSchema,
  driverCreateSchema,
  driverUpdateSchema,
  validate,
};
