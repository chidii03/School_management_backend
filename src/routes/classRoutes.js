// src/routes/classRoutes.js
const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Get all classes (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), classController.getAllClasses);

// Create a new class (only School Admin)
router.post('/', verifyToken, authorizeRoles(['School Admin']), classController.createClass);

// Get a single class by ID (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), classController.getClassById);

// Update class details (only School Admin)
router.put('/:id', verifyToken, authorizeRoles(['School Admin']), classController.updateClass);

// Delete a class (only School Admin)
router.delete('/:id', verifyToken, authorizeRoles(['School Admin']), classController.deleteClass);

module.exports = router;