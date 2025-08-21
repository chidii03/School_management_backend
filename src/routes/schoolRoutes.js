// src/routes/schoolRoutes.js
const express = require('express');
const router = express.Router();
const schoolController = require('../controllers/schoolController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Get all schools (only Super Admin)
router.get('/', verifyToken, authorizeRoles(['Super Admin']), schoolController.getAllSchools);

// Create a new school (only Super Admin)
router.post('/', verifyToken, authorizeRoles(['Super Admin']), schoolController.createSchool);

// Get school by ID (Super Admin, School Admin can view their own school)
router.get('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin']), schoolController.getSchoolById);

// Update school details (only Super Admin)
router.put('/:id', verifyToken, authorizeRoles(['Super Admin']), schoolController.updateSchool);

// Delete a school (only Super Admin)
router.delete('/:id', verifyToken, authorizeRoles(['Super Admin']), schoolController.deleteSchool);

module.exports = router;