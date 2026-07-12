const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { verifyToken, requireRole } = require('../middleware/auth');
const { validate, vehicleCreateSchema, vehicleUpdateSchema } = require('../middleware/validate');

// All vehicle routes require authentication
router.use(verifyToken);

// GET /vehicles — requires 'view' access to fleet module
router.get('/', requireRole('fleet', 'view'), vehicleController.list);

// GET /vehicles/:id — requires 'view' access
router.get('/:id', requireRole('fleet', 'view'), vehicleController.getById);

// POST /vehicles — requires 'full' access
router.post('/', requireRole('fleet', 'full'), validate(vehicleCreateSchema), vehicleController.create);

// PUT /vehicles/:id — requires 'full' access
router.put('/:id', requireRole('fleet', 'full'), validate(vehicleUpdateSchema), vehicleController.update);

// DELETE /vehicles/:id — requires 'full' access
router.delete('/:id', requireRole('fleet', 'full'), vehicleController.remove);

module.exports = router;
