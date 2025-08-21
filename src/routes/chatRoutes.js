// src/routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { verifyToken } = require('../middleware/authMiddleware'); // All chat routes need token verification

// All authenticated users can access chat features
router.get('/conversations', verifyToken, chatController.getConversations);
router.post('/conversations', verifyToken, chatController.createConversation); // Create a new conversation (e.g., new 1-1 or group)
router.get('/conversations/:conversationId/messages', verifyToken, chatController.getMessages); // Get messages for a specific conversation
router.post('/conversations/:conversationId/messages', verifyToken, chatController.sendMessage); // Send a message in a conversation

// Optional: Admin-only route to delete a conversation (for cleanup)
// Consider adding authorizeRoles(['Super Admin']) if only Super Admin can delete
router.delete('/conversations/:conversationId', verifyToken, chatController.deleteConversation);

module.exports = router;