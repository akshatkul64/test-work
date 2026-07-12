const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { validate, driverCreateSchema, driverUpdateSchema } = require('../middleware/validate');

// All driver routes require authentication
router.use(verifyToken);

// GET /drivers — requires 'view' access to drivers module
router.get('/', requireRole('drivers', 'view'), driverController.list);

// GET /drivers/:id — requires 'view' access
router.get('/:id', requireRole('drivers', 'view'), driverController.getById);

// POST /drivers — requires 'full' access
router.post('/', requireRole('drivers', 'full'), validate(driverCreateSchema), driverController.create);

// PUT /drivers/:id — requires 'full' access
router.put('/:id', requireRole('drivers', 'full'), validate(driverUpdateSchema), driverController.update);

// DELETE /drivers/:id — requires 'full' access
router.delete('/:id', requireRole('drivers', 'full'), driverController.remove);

module.exports = router;
