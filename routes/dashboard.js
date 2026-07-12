const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { verifyToken } = require('../middleware/auth');

// Dashboard is available to any authenticated user
router.get('/summary', verifyToken, dashboardController.summary);

module.exports = router;
