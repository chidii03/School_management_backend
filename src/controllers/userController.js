// src/controllers/userController.js
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid'); // For generating unique IDs
const bcrypt = require('bcryptjs');

exports.getAllUsers = (req, res) => {
    db.all('SELECT id, username, email, role, created_at FROM users', [], (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Error retrieving users.' });
        }
        res.status(200).json(rows);
    });
};

exports.createUser = (req, res) => {
    const { username, email, password, role } = req.body;
    // Perform validation similar to authController.register
    const hashedPassword = bcrypt.hashSync(password, 10);
    const id = uuidv4();
    db.run(
        'INSERT INTO users (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)',
        [id, username, email, hashedPassword, role],
        function(err) {
            if (err) {
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to create user.' });
            }
            res.status(201).json({ message: 'User created successfully!', userId: id });
        }
    );
};

// Add functions for getUserById, updateUser, deleteUser