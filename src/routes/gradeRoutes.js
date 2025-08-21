// src/routes/gradeRoutes.js
const express = require('express');
const router = express.Router();
const gradeController = require('../controllers/gradeController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Get all grades (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), gradeController.getAllGrades);

// Create a new grade (only Teacher)
router.post('/', verifyToken, authorizeRoles(['Teacher']), gradeController.createGrade);

// Get a single grade by ID (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), gradeController.getGradeById);

// Update grade details (only Teacher or authorized admin)
router.put('/:id', verifyToken, authorizeRoles(['Teacher', 'School Admin', 'Super Admin']), gradeController.updateGrade);

// Delete a grade (only Teacher or authorized admin)
router.delete('/:id', verifyToken, authorizeRoles(['Teacher', 'School Admin', 'Super Admin']), gradeController.deleteGrade);

module.exports = router;