// src/controllers/authController.js
const db = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid'); // For generating unique IDs

exports.register = (req, res) => {
    const { username, email, password, role } = req.body;

    // Basic validation
    if (!username || !email || !password || !role) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    // Role validation (ensure only allowed roles can be registered)
    const allowedRoles = ['Super Admin', 'School Admin', 'Teacher', 'Student', 'Parent', 'Front Office'];
    if (!allowedRoles.includes(role)) {
        return res.status(400).json({ message: 'Invalid role specified.' });
    }

    // Hash password
    const hashedPassword = bcrypt.hashSync(password, 10);
    const id = uuidv4();

    db.run(
        'INSERT INTO users (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)',
        [id, username, email, hashedPassword, role],
        function(err) {
            if (err) {
                // Check for unique constraint error
                if (err.message.includes('UNIQUE constraint failed')) {
                    return res.status(409).json({ message: 'Username or Email already exists.' });
                }
                console.error(err.message);
                return res.status(500).json({ message: 'Failed to register user.' });
            }
            res.status(201).json({ message: 'User registered successfully!', userId: id });
        }
    );
};

exports.login = (req, res) => {
    const { username, password } = req.body;

    db.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, username], (err, user) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ message: 'Server error during login.' });
        }
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const passwordIsValid = bcrypt.compareSync(password, user.password);
        if (!passwordIsValid) {
            return res.status(401).json({ message: 'Invalid Password!' });
        }

        const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
            expiresIn: 86400, // 24 hours
        });

        res.status(200).json({
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            accessToken: token,
        });
    });
};