const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../services/prisma');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 5;

/**
 * POST /auth/register
 * Creates a new user (unprotected — for seeding/demo).
 */
async function register(req, res) {
  try {
    const { name, email, password, role } = req.validatedBody;

    // Check if email already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { name, email, passwordHash, role },
    });

    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /auth/login
 * Validates credentials, enforces account lockout after 5 failed attempts (15-min window).
 * Returns JWT with role on success.
 */
async function login(req, res) {
  try {
    const { email, password } = req.validatedBody;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Check if account is locked
    if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      const remainingMs = new Date(user.lockedUntil) - new Date();
      const remainingMin = Math.ceil(remainingMs / 60000);
      return res.status(423).json({
        error: `Account is locked. Try again in ${remainingMin} minute(s).`,
        lockedUntil: user.lockedUntil,
      });
    }

    // If lock has expired, reset counters before checking password
    if (user.lockedUntil && new Date(user.lockedUntil) <= new Date()) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
      user.failedLoginAttempts = 0;
      user.lockedUntil = null;
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.passwordHash);

    if (!valid) {
      const newFailedAttempts = user.failedLoginAttempts + 1;
      const updateData = { failedLoginAttempts: newFailedAttempts };

      // Lock account if threshold reached
      if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
        updateData.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }

      await prisma.user.update({
        where: { id: user.id },
        data: updateData,
      });

      if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
        return res.status(423).json({
          error: 'Account locked due to too many failed login attempts. Try again in 15 minutes.',
          lockedUntil: updateData.lockedUntil,
        });
      }

      return res.status(401).json({
        error: 'Invalid email or password',
        remainingAttempts: MAX_FAILED_ATTEMPTS - newFailedAttempts,
      });
    }

    // Success — reset failed attempts
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    // Sign JWT (24h expiry for hackathon convenience)
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { register, login };
