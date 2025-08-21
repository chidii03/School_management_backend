// src/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Get all notifications (accessible by all authenticated roles)
router.get('/', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent', 'Front Office']), notificationController.getAllNotifications);

// Create a new notification (Super Admin, School Admin)
router.post('/', verifyToken, authorizeRoles(['Super Admin', 'School Admin']), notificationController.createNotification);

// Get a single notification by ID (accessible by all authenticated roles)
router.get('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent', 'Front Office']), notificationController.getNotificationById);

// Update notification status (e.g., mark as read/unread - accessible by any user who can view it)
router.put('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent', 'Front Office']), notificationController.updateNotification);

// Delete a notification (Super Admin, School Admin)
router.delete('/:id', verifyToken, authorizeRoles(['Super Admin', 'School Admin']), notificationController.deleteNotification);

module.exports = router;