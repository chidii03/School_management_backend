// src/controllers/homeworkController.js
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all homework assignments, optionally filtered by teacher_id or class_id
exports.getAllHomework = (req, res) => {
    const { teacher_id, class_id } = req.query;
    let sql = `
        SELECT h.id, h.title, h.description, h.class_id, c.name as class_name,
               h.subject, h.due_date, h.teacher_id, u.username as teacher_name, h.status, h.created_at
        FROM homework h
        JOIN classes c ON h.class_id = c.id
        JOIN users u ON h.teacher_id = u.id
    `;
    const params = [];
    const conditions = [];

    if (teacher_id) {
        conditions.push('h.teacher_id = ?');
        params.push(teacher_id);
    }
    if (class_id) {
        conditions.push('h.class_id = ?');
        params.push(class_id);
    }

    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY h.due_date ASC'; // Order by due date

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving homework assignments.' });
        }
        res.status(200).json(rows);
    });
};

// Get a single homework assignment by ID
exports.getHomeworkById = (req, res) => {
    const { id } = req.params;
    const sql = `
        SELECT h.id, h.title, h.description, h.class_id, c.name as class_name,
               h.subject, h.due_date, h.teacher_id, u.username as teacher_name, h.status, h.created_at
        FROM homework h
        JOIN classes c ON h.class_id = c.id
        JOIN users u ON h.teacher_id = u.id
        WHERE h.id = ?
    `;
    db.get(sql, [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving homework assignment.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Homework assignment not found.' });
        }
        res.status(200).json(row);
    });
};

// Create a new homework assignment
exports.createHomework = (req, res) => {
    const { title, description, class_id, subject, due_date } = req.body;
    const teacher_id = req.userId; // Teacher ID from authenticated token

    if (!title || !class_id || !subject || !due_date || !teacher_id) {
        return res.status(400).json({ message: 'Title, class ID, subject, due date, and teacher ID are required.' });
    }

    const id = uuidv4();
    db.run(
        `INSERT INTO homework (id, title, description, class_id, subject, due_date, teacher_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, title, description || null, class_id, subject, due_date, teacher_id],
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create homework assignment.' });
            }
            res.status(201).json({ message: 'Homework assignment created successfully!', homeworkId: id });
        }
    );
};

// Update homework assignment details
exports.updateHomework = (req, res) => {
    const { id } = req.params;
    const { title, description, class_id, subject, due_date, status } = req.body;
    // Allow update by Super Admin, School Admin, or the original teacher
    const authorizedToUpdate = req.userRole === 'Super Admin' || req.userRole === 'School Admin' || req.userId === req.originalTeacherId; // originalTeacherId would need to be passed/fetched

    // For simplicity, we'll currently only allow original teacher or admin to update.
    // A more robust check would involve fetching the homework to get the teacher_id
    // and comparing it with req.userId or checking roles.
    let updates = [];
    let params = [];

    if (title !== undefined) { updates.push('title = ?'); params.push(title); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (class_id !== undefined) { updates.push('class_id = ?'); params.push(class_id); }
    if (subject !== undefined) { updates.push('subject = ?'); params.push(subject); }
    if (due_date !== undefined) { updates.push('due_date = ?'); params.push(due_date); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }

    if (updates.length === 0) {
        return res.status(400).json({ message: 'No fields provided for update.' });
    }

    params.push(id); // ID for WHERE clause
    params.push(req.userId); // For teacher ownership check

    // Check if the current user is the original teacher or an admin
    db.get('SELECT teacher_id FROM homework WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error during homework ownership check.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Homework assignment not found.' });
        }

        const isOriginalTeacher = row.teacher_id === req.userId;
        const isAdmin = req.userRole === 'Super Admin' || req.userRole === 'School Admin';

        if (!isOriginalTeacher && !isAdmin) {
            return res.status(403).json({ message: 'Forbidden: Not authorized to update this homework.' });
        }

        db.run(
            'UPDATE homework SET ${updates.join(', ')} WHERE id = ?',
            params.slice(0, params.length - 1), // Remove the userId from params as it's for auth check, not update field
            function(err) {
                if (err) {
                    console.error(err.message);
                    return res.status(500).json({ message: 'Failed to update homework assignment.' });
                }
                if (this.changes === 0) {
                    return res.status(404).json({ message: 'Homework assignment not found or no changes made.' });
                }
                res.status(200).json({ message: 'Homework assignment updated successfully!' });
            }
        );
    });
};

// Delete a homework assignment
exports.deleteHomework = (req, res) => {
    const { id } = req.params;
    const userId = req.userId; // User performing the delete

    db.get('SELECT teacher_id FROM homework WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error during homework ownership check.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Homework assignment not found.' });
        }

        const isOriginalTeacher = row.teacher_id === userId;
        const isAdmin = req.userRole === 'Super Admin' || req.userRole === 'School Admin';

        if (!isOriginalTeacher && !isAdmin) {
            return res.status(403).json({ message: 'Forbidden: Not authorized to delete this homework.' });
        }

        db.run('DELETE FROM homework WHERE id = ?', [id], function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to delete homework assignment.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Homework assignment not found.' });
            }
            res.status(200).json({ message: 'Homework assignment deleted successfully!' });
        });
    });
};