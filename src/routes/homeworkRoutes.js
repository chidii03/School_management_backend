// src/routes/homeworkRoutes.js
const express = require('express');
const router = express.Router();
const homeworkController = require('../controllers/homeworkController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Get all homework assignments (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), homeworkController.getAllHomework);

// Create a new homework assignment (only Teacher)
router.post('/', verifyToken, authorizeRoles(['Teacher']), homeworkController.createHomework);

// Get a single homework assignment by ID (accessible by Super Admin, School Admin, Teacher, Student, Parent)
router.get('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent']), homeworkController.getHomeworkById);

// Update homework assignment details (only Teacher or authorized admin)
router.put('/:id', verifyToken, authorizeRoles(['Teacher', 'School Admin', 'Super Admin']), homeworkController.updateHomework);

// Delete a homework assignment (only Teacher or authorized admin)
router.delete('/:id', verifyToken, authorizeRoles(['Teacher', 'School Admin', 'Super Admin']), homeworkController.deleteHomework);

module.exports = router;