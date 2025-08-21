// src/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Routes protected by JWT and role-based authorization
router.get('/', verifyToken, authorizeRoles(['Super Admin']), userController.getAllUsers);
router.post('/', verifyToken, authorizeRoles(['Super Admin']), userController.createUser);
// Add routes for /:id (GET, PUT, DELETE) with appropriate authorization

module.exports = router;