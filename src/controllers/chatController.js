const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all conversations for the authenticated user
exports.getConversations = (req, res) => {
    const userId = req.userId; // User ID from authenticated token
    const sql = `
        SELECT
            c.id,
            c.title,
            c.last_message_snippet,
            c.last_message_time
        FROM chat_conversations c
        JOIN conversation_participants cp ON c.id = cp.conversation_id
        WHERE cp.user_id = ?
        ORDER BY c.last_message_time DESC;
    `;
    db.all(sql, [userId], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving conversations.' });
        }
        res.status(200).json(rows);
    });
};

// Get messages for a specific conversation
exports.getMessages = (req, res) => {
    const { conversationId } = req.params;
    const userId = req.userId; // User ID from authenticated token

    // First, verify if the authenticated user is a participant in this conversation
    db.get('SELECT * FROM conversation_participants WHERE conversation_id = ? AND user_id = ?', [conversationId, userId], (err, participant) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error checking participation.' });
        }
        if (!participant) {
            return res.status(403).json({ message: 'Forbidden: Not a participant in this conversation.' });
        }

        // If authorized, retrieve messages
        const sql = `
            SELECT m.id, m.sender_id, u.username as sender_name, m.message, m.timestamp, m.type
            FROM chat_messages m
            JOIN users u ON m.sender_id = u.id
            WHERE m.conversation_id = ?
            ORDER BY m.timestamp ASC;
        `;
        db.all(sql, [conversationId], (err, rows) => {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Error retrieving messages.' });
            }
            res.status(200).json(rows);
        });
    });
};

// Send a message
exports.sendMessage = (req, res) => {
    const { conversationId } = req.params;
    const { message, type = 'text' } = req.body; // Default type to text
    const senderId = req.userId; // Sender ID from authenticated token

    if (!message) {
        return res.status(400).json({ message: 'Message content cannot be empty.' });
    }

    // Verify if the sender is a participant in the conversation
    db.get('SELECT * FROM conversation_participants WHERE conversation_id = ? AND user_id = ?', [conversationId, senderId], (err, participant) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error checking participation.' });
        }
        if (!participant) {
            return res.status(403).json({ message: 'Forbidden: You are not a participant in this conversation.' });
        }

        const messageId = uuidv4();
        const timestamp = new Date().toISOString(); // ISO 8601 format

        db.run(
            `INSERT INTO chat_messages (id, conversation_id, sender_id, message, timestamp, type)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [messageId, conversationId, senderId, message, timestamp, type],
            function(err) {
                if (err) {
                    console.error(err.message);
                    return res.status(500).json({ message: 'Failed to send message.' });
                }
                // Update last_message_snippet and last_message_time in chat_conversations
                db.run(
                    'UPDATE chat_conversations SET last_message_snippet = ?, last_message_time = ? WHERE id = ?',
                    [message, timestamp, conversationId],
                    (updateErr) => {
                        if (updateErr) {
                            console.error("Error updating conversation's last message:", updateErr.message);
                            // Do not block response, but log the error
                        }
                    }
                );
                res.status(201).json({ message: 'Message sent successfully!', messageId: messageId });
            }
        );
    });
};

// Create a new conversation (e.g., for 1-to-1 chats or new groups)
exports.createConversation = (req, res) => {
    const { participantIds, title } = req.body;
    const currentUserId = req.userId; // User initiating the conversation

    if (!participantIds || !Array.isArray(participantIds) || participantIds.length < 1) {
        return res.status(400).json({ message: 'At least one participant ID is required.' });
    }

    // Ensure current user is part of the participants if not already included
    if (!participantIds.includes(currentUserId)) {
        participantIds.push(currentUserId);
    }

    const conversationId = uuidv4();
    // Default title based on number of participants if not provided
    const defaultTitle = title || (participantIds.length === 2 ? 'Private Chat' : `Group Chat ${new Date().toLocaleDateString()}`);
    const initialSnippet = 'Conversation started.';
    const initialTime = new Date().toISOString();

    db.serialize(() => { // Use serialize to ensure sequential execution for inserts
        db.run(
            `INSERT INTO chat_conversations (id, title, last_message_snippet, last_message_time)
             VALUES (?, ?, ?, ?)`,
            [conversationId, defaultTitle, initialSnippet, initialTime],
            function(err) {
                if (err) {
                    console.error(err.message);
                    return res.status(500).json({ message: 'Failed to create conversation.' });
                }

                const stmt = db.prepare('INSERT INTO conversation_participants (conversation_id, user_id) VALUES (?, ?)');
                participantIds.forEach(pId => {
                    stmt.run(conversationId, pId, (participantErr) => {
                        if (participantErr) {
                            console.error(`Error adding participant ${pId} to conversation ${conversationId}:`, participantErr.message);
                            // Log error but continue as other participants might be added successfully
                        }
                    });
                });
                stmt.finalize((finalizeErr) => {
                    if (finalizeErr) {
                        console.error("Error finalizing participant statement:", finalizeErr.message);
                    }
                    res.status(201).json({ message: 'Conversation created successfully!', conversationId: conversationId });
                });
            }
        );
    });
};

// Optional: Delete a conversation (for admins or leaving a conversation)
exports.deleteConversation = (req, res) => {
    const { conversationId } = req.params;
    const userId = req.userId; // User performing the action

    // A user can only delete a conversation if they are a participant or an admin.
    // For simplicity, let's allow only Super Admin to delete entirely.
    // A participant might 'leave' a conversation instead, which would remove them from conversation_participants.
    if (req.userRole !== 'Super Admin') {
        return res.status(403).json({ message: 'Forbidden: Only Super Admins can delete conversations.' });
    }

    db.run('DELETE FROM chat_conversations WHERE id = ?', [conversationId], function(err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Failed to delete conversation.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'Conversation not found.' });
        }
        res.status(200).json({ message: 'Conversation and its messages/participants deleted successfully!' });
    });
};
