const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

/**
 * Verify JWT token from Authorization header.
 * Attaches decoded payload to req.user on success.
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, email, role, iat, exp }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/**
 * RBAC permission matrix.
 * Each role maps to modules with access levels: 'full', 'view', or 'none'.
 */
const RBAC_MATRIX = {
  FleetManager: {
    fleet: 'full',
    drivers: 'full',
    trips: 'none',
    fuelExpenses: 'none',
    analytics: 'full',
  },
  Dispatcher: {
    fleet: 'view',
    drivers: 'none',
    trips: 'full',
    fuelExpenses: 'none',
    analytics: 'none',
  },
  SafetyOfficer: {
    fleet: 'none',
    drivers: 'full',
    trips: 'view',
    fuelExpenses: 'none',
    analytics: 'none',
  },
  FinancialAnalyst: {
    fleet: 'view',
    drivers: 'none',
    trips: 'none',
    fuelExpenses: 'full',
    analytics: 'full',
  },
};

/**
 * Middleware factory: requireRole(module, level)
 * @param {string} module  - The module name (fleet, drivers, trips, fuelExpenses, analytics)
 * @param {string} level   - Required access level: 'view' or 'full'
 *
 * 'view' passes if the role has 'view' OR 'full' access.
 * 'full' passes only if the role has 'full' access.
 */
function requireRole(module, level) {
  return (req, res, next) => {
    const { role } = req.user;

    const permissions = RBAC_MATRIX[role];
    if (!permissions) {
      return res.status(403).json({ error: 'Unknown role' });
    }

    const roleLevel = permissions[module];
    if (!roleLevel || roleLevel === 'none') {
      return res.status(403).json({
        error: `Access denied: role '${role}' has no access to module '${module}'`,
      });
    }

    // If 'full' is required but role only has 'view', deny
    if (level === 'full' && roleLevel !== 'full') {
      return res.status(403).json({
        error: `Access denied: role '${role}' has '${roleLevel}' access to module '${module}', but '${level}' is required`,
      });
    }

    // 'view' required and role has 'view' or 'full' — allow
    next();
  };
}

module.exports = { verifyToken, requireRole, RBAC_MATRIX };
