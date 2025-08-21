// src/controllers/gradeController.js
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all grades, optionally by student_id, assignment_id, or teacher_id
exports.getAllGrades = (req, res) => {
    const { student_id, assignment_id, graded_by_teacher_id, subject } = req.query;
    let sql = `
        SELECT g.id, g.student_id, u_student.username as student_name,
               g.assignment_id, h.title as assignment_title, g.subject, g.grade, g.comments,
               g.graded_by_teacher_id, u_teacher.username as graded_by_teacher_name, g.graded_at
        FROM grades g
        JOIN users u_student ON g.student_id = u_student.id
        JOIN homework h ON g.assignment_id = h.id
        JOIN users u_teacher ON g.graded_by_teacher_id = u_teacher.id
    `;
    const params = [];
    const conditions = [];

    if (student_id) {
        conditions.push('g.student_id = ?');
        params.push(student_id);
    }
    if (assignment_id) {
        conditions.push('g.assignment_id = ?');
        params.push(assignment_id);
    }
    if (graded_by_teacher_id) {
        conditions.push('g.graded_by_teacher_id = ?');
        params.push(graded_by_teacher_id);
    }
    if (subject) {
        conditions.push('g.subject = ?');
        params.push(subject);
    }

    if (conditions.length > 0) {
        sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY g.graded_at DESC'; // Order by newest grades first

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving grades.' });
        }
        res.status(200).json(rows);
    });
};

// Get a single grade by ID
exports.getGradeById = (req, res) => {
    const { id } = req.params;
    const sql = `
        SELECT g.id, g.student_id, u_student.username as student_name,
               g.assignment_id, h.title as assignment_title, g.subject, g.grade, g.comments,
               g.graded_by_teacher_id, u_teacher.username as graded_by_teacher_name, g.graded_at
        FROM grades g
        JOIN users u_student ON g.student_id = u_student.id
        JOIN homework h ON g.assignment_id = h.id
        JOIN users u_teacher ON g.graded_by_teacher_id = u_teacher.id
        WHERE g.id = ?
    `;
    db.get(sql, [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving grade.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Grade not found.' });
        }
        res.status(200).json(row);
    });
};

// Create a new grade
exports.createGrade = (req, res) => {
    const { student_id, assignment_id, subject, grade, comments } = req.body;
    const graded_by_teacher_id = req.userId; // Teacher ID from authenticated token

    if (!student_id || !assignment_id || !subject || !grade || !graded_by_teacher_id) {
        return res.status(400).json({ message: 'Student ID, assignment ID, subject, grade, and grader ID are required.' });
    }

    const id = uuidv4();
    db.run(
        `INSERT INTO grades (id, student_id, assignment_id, subject, grade, comments, graded_by_teacher_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, student_id, assignment_id, subject, grade, comments || null, graded_by_teacher_id],
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create grade.' });
            }
            res.status(201).json({ message: 'Grade created successfully!', gradeId: id });
        }
    );
};

// Update grade details
exports.updateGrade = (req, res) => {
    const { id } = req.params;
    const { student_id, assignment_id, subject, grade, comments } = req.body;
    const userId = req.userId; // User attempting the update

    // Validate that at least one field is provided for update
    if (student_id === undefined && assignment_id === undefined && subject === undefined && grade === undefined && comments === undefined) {
        return res.status(400).json({ message: 'No fields provided for update.' });
    }

    // First, verify if the user attempting to update is the original grader or an Admin
    db.get('SELECT graded_by_teacher_id FROM grades WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error during grade ownership check.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Grade not found.' });
        }

        const isOriginalGrader = row.graded_by_teacher_id === userId;
        const isAdmin = req.userRole === 'Super Admin' || req.userRole === 'School Admin';

        if (!isOriginalGrader && !isAdmin) {
            return res.status(403).json({ message: 'Forbidden: Not authorized to update this grade.' });
        }

        // Build SET clause dynamically
        let updates = [];
        let params = [];

        if (student_id !== undefined) { updates.push('student_id = ?'); params.push(student_id); }
        if (assignment_id !== undefined) { updates.push('assignment_id = ?'); params.push(assignment_id); }
        if (subject !== undefined) { updates.push('subject = ?'); params.push(subject); }
        if (grade !== undefined) { updates.push('grade = ?'); params.push(grade); }
        if (comments !== undefined) { updates.push('comments = ?'); params.push(comments); }

        params.push(id); // ID for WHERE clause

        db.run(
            'UPDATE grades SET ${updates.join(', ')} WHERE id = ?',
            params,
            function(err) {
                if (err) {
                    console.error(err.message);
                    return res.status(500).json({ message: 'Failed to update grade.' });
                }
                if (this.changes === 0) {
                    return res.status(404).json({ message: 'Grade not found or no changes made.' });
                }
                res.status(200).json({ message: 'Grade updated successfully!' });
            }
        );
    });
};

// Delete a grade
exports.deleteGrade = (req, res) => {
    const { id } = req.params;
    const userId = req.userId; // User attempting to delete

    db.get('SELECT graded_by_teacher_id FROM grades WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error during grade ownership check.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'Grade not found.' });
        }

        const isOriginalGrader = row.graded_by_teacher_id === userId;
        const isAdmin = req.userRole === 'Super Admin' || req.userRole === 'School Admin';

        if (!isOriginalGrader && !isAdmin) {
            return res.status(403).json({ message: 'Forbidden: Not authorized to delete this grade.' });
        }

        db.run('DELETE FROM grades WHERE id = ?', [id], function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to delete grade.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'Grade not found.' });
            }
            res.status(200).json({ message: 'Grade deleted successfully!' });
        });
    });
};