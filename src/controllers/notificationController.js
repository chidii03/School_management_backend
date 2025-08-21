const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all notifications (for a specific user/role, or all for admin)
// In a real system, you'd filter by target_user_id or target_role.
// For now, it fetches all and frontend filters or logic implies target.
exports.getAllNotifications = (req, res) => {
    db.all('SELECT * FROM notifications ORDER BY timestamp DESC', [], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving notifications.' });
        }
        res.status(200).json(rows);
    });
};

// Get a single notification by ID
exports.getNotificationById = (req, res) => {
    const { id } = req.params;
    db.get('SELECT * FROM notifications WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving notification.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Notification not found.' });
        }
        res.status(200).json(row);
    });
};

// Create a new notification (Admins/Teachers can create, depending on context)
exports.createNotification = (req, res) => {
    const { title, body, type } = req.body;
    // For simplicity, notifications are globally broadcast for now.
    // In a real app, you'd associate them with sender, target audience (roles/users).

    if (!title || !body || !type) {
        return res.status(400).json({ message: 'Title, body, and type are required.' });
    }

    const allowedTypes = ['announcement', 'alert', 'reminder', 'message'];
    if (!allowedTypes.includes(type)) {
        return res.status(400).json({ message: `Invalid notification type. Allowed: ${allowedTypes.join(', ')}` });
    }

    const id = uuidv4();
    db.run(
        `INSERT INTO notifications (id, title, body, type)
         VALUES (?, ?, ?, ?)`,
        [id, title, body, type],
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create notification.' });
            }
            res.status(201).json({ message: 'Notification created successfully!', notificationId: id });
        }
    );
};

// Update notification status (e.g., mark as read/unread by any user who can view it)
exports.updateNotification = (req, res) => {
    const { id } = req.params;
    const { is_read } = req.body;

    // This endpoint specifically handles marking as read/unread, so is_read is mandatory.
    // Ensure is_read is a boolean or convertible to 0/1.
    if (is_read === undefined || typeof is_read !== 'boolean') {
        return res.status(400).json({ message: 'A boolean is_read status is required for update.' });
    }

    db.run(
        'UPDATE notifications SET is_read = ? WHERE id = ?',
        [is_read ? 1 : 0, id], // SQLite stores boolean as 0 or 1
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to update notification.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Notification not found or no changes made.' });
            }
            res.status(200).json({ message: 'Notification updated successfully!' });
        }
    );
};

// Delete a notification (typically for Admins)
exports.deleteNotification = (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM notifications WHERE id = ?', [id], function(err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Failed to delete notification.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'Notification not found.' });
        }
        res.status(200).json({ message: 'Notification deleted successfully!' });
    });
};