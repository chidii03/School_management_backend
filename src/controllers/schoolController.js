// src/controllers/schoolController.js
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// Get all schools
exports.getAllSchools = (req, res) => {
    db.all('SELECT * FROM schools', [], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving schools.' });
        }
        res.status(200).json(rows);
    });
};

// Get school by ID
exports.getSchoolById = (req, res) => {
    const { id } = req.params;
    db.get('SELECT * FROM schools WHERE id = ?', [id], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving school.' });
        }
        if (!row) {
            return res.status(404).json({ message: 'School not found.' });
        }
        res.status(200).json(row);
    });
};

// Create a new school
exports.createSchool = (req, res) => {
    const { name, address, city, state, postal_code, country, contact_email, contact_phone } = req.body;

    if (!name || !contact_email) { // Basic required fields
        return res.status(400).json({ message: 'School name and contact email are required.' });
    }

    const id = uuidv4();
    db.run(
        `INSERT INTO schools (id, name, address, city, state, postal_code, country, contact_email, contact_phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, name, address || null, city || null, state || null, postal_code || null, country || null, contact_email, contact_phone || null],
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create school.' });
            }
            res.status(201).json({ message: 'School created successfully!', schoolId: id });
        }
    );
};

// Update school details
exports.updateSchool = (req, res) => {
    const { id } = req.params;
    const { name, address, city, state, postal_code, country, contact_email, contact_phone, is_active } = req.body;

    // Build SET clause dynamically for optional updates
    let updates = [];
    let params = [];

    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (address !== undefined) { updates.push('address = ?'); params.push(address); }
    if (city !== undefined) { updates.push('city = ?'); params.push(city); }
    if (state !== undefined) { updates.push('state = ?'); params.push(state); }
    if (postal_code !== undefined) { updates.push('postal_code = ?'); params.push(postal_code); }
    if (country !== undefined) { updates.push('country = ?'); params.push(country); }
    if (contact_email !== undefined) { updates.push('contact_email = ?'); params.push(contact_email); }
    if (contact_phone !== undefined) { updates.push('contact_phone = ?'); params.push(contact_phone); }
    // Ensure is_active is treated as an integer (boolean in JS)
    if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active ? 1 : 0); }

    if (updates.length === 0) {
        return res.status(400).json({ message: 'No fields provided for update.' });
    }

    params.push(id); // Add ID to the end for the WHERE clause

    db.run(
        'UPDATE schools SET ${updates.join(', ')} WHERE id = ?',
        params,
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to update school.' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ message: 'School not found or no changes made.' });
            }
            res.status(200).json({ message: 'School updated successfully!' });
        }
    );
};

// Delete a school
exports.deleteSchool = (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM schools WHERE id = ?', [id], function(err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Failed to delete school.' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ message: 'School not found.' });
        }
        res.status(200).json({ message: 'School deleted successfully!' });
    });
};