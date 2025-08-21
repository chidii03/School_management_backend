// src/controllers/classController.js
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all classes, optionally by school_id or teacher_id
exports.getAllClasses = (req, res) => {
    const { school_id, teacher_id } = req.query; // Allow filtering by query params
    let sql = `
        SELECT c.id, c.name, c.school_id, s.name as school_name, c.teacher_id, u.username as teacher_name
        FROM classes c
        JOIN schools s ON c.school_id = s.id
        LEFT JOIN users u ON c.teacher_id = u.id
    `;
    const params = [];
    const conditions = [];

    if (school_id) {
        conditions.push('c.school_id = ?');
        params.push(school_id);
    }
    if (teacher_id) {
        conditions.push('c.teacher_id = ?');
        params.push(teacher_id);
    }

    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY c.name ASC'; // Order by class name

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving classes.' });
        }
        res.status(200).json(rows);
    });
};

// Get a single class by ID
exports.getClassById = (req, res) => {
    const { id } = req.params;
    const sql = `
        SELECT c.id, c.name, c.school_id, s.name as school_name, c.teacher_id, u.username as teacher_name
        FROM classes c
        JOIN schools s ON c.school_id = s.id
        LEFT JOIN users u ON c.teacher_id = u.id
        WHERE c.id = ?
    `;
    db.get(sql, [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving class.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Class not found.' });
        }
        res.status(200).json(row);
    });
};

// Create a new class
exports.createClass = (req, res) => {
    const { school_id, name, teacher_id } = req.body;

    if (!school_id || !name) {
        return res.status(400).json({ message: 'School ID and class name are required.' });
    }

    const id = uuidv4();
    db.run(
        'INSERT INTO classes (id, school_id, name, teacher_id) VALUES (?, ?, ?, ?)',
        [id, school_id, name, teacher_id || null], // teacher_id can be null
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create class.' });
            }
            res.status(201).json({ message: 'Class created successfully!', classId: id });
        }
    );
};

// Update class details
exports.updateClass = (req, res) => {
    const { id } = req.params;
    const { school_id, name, teacher_id } = req.body;

    let updates = [];
    let params = [];

    if (school_id !== undefined) { updates.push('school_id = ?'); params.push(school_id); }
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (teacher_id !== undefined) { updates.push('teacher_id = ?'); params.push(teacher_id || null); } // Handle null for teacher_id

    if (updates.length === 0) {
        return res.status(400).json({ message: 'No fields provided for update.' });
    }

    params.push(id);

    db.run(
       ' UPDATE classes SET ${updates.join(', ')} WHERE id = ?',
        params,
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to update class.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Class not found or no changes made.' });
            }
            res.status(200).json({ message: 'Class updated successfully!' });
        }
    );
};

// Delete a class
exports.deleteClass = (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM classes WHERE id = ?', [id], function(err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Failed to delete class.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'Class not found.' });
        }
        res.status(200).json({ message: 'Class deleted successfully!' });
    });
};