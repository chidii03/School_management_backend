// src/config/database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs'); // MOVED THIS LINE TO THE TOP

const DB_PATH = process.env.DATABASE_PATH || path.resolve(__dirname, '../../data', 'school_management.db');

// Ensure the directory for the database exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        createTables(db); // Create tables on successful connection
    }
});

function createTables(database) {
    database.serialize(() => { // Use serialize to ensure queries run in order
        // Users table
        database.run(`
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT NOT NULL, -- Super Admin, School Admin, Teacher, Student, Parent, Front Office
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Schools table (managed by Super Admin)
        database.run(`
            CREATE TABLE IF NOT EXISTS schools (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                address TEXT,
                city TEXT,
                state TEXT,
                postal_code TEXT,
                country TEXT,
                contact_email TEXT,
                contact_phone TEXT,
                registration_date TEXT DEFAULT CURRENT_TIMESTAMP,
                is_active INTEGER DEFAULT 1 -- 0 for inactive, 1 for active
            );
        `);

        // Classes table (associated with a school)
        database.run(`
            CREATE TABLE IF NOT EXISTS classes (
                id TEXT PRIMARY KEY,
                school_id TEXT NOT NULL,
                name TEXT NOT NULL, -- e.g., "Grade 10A", "Kindergarten"
                teacher_id TEXT, -- Optional, a class might not have a fixed primary teacher
                FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE,
                FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL
            );
        `);

        // Homework Assignments
        database.run(`
            CREATE TABLE IF NOT EXISTS homework (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT,
                class_id TEXT NOT NULL,
                subject TEXT NOT NULL,
                due_date TEXT NOT NULL, -- Stored as ISO 8601 string
                teacher_id TEXT NOT NULL,
                status TEXT DEFAULT 'assigned', -- assigned, submitted, graded
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
                FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        // Grades (for students in a class)
        database.run(`
            CREATE TABLE IF NOT EXISTS grades (
                id TEXT PRIMARY KEY,
                student_id TEXT NOT NULL,
                assignment_id TEXT NOT NULL, -- References homework
                subject TEXT NOT NULL,
                grade TEXT NOT NULL, -- e.g., "A", "85%", "Pass"
                comments TEXT,
                graded_by_teacher_id TEXT NOT NULL,
                graded_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (assignment_id) REFERENCES homework(id) ON DELETE CASCADE,
                FOREIGN KEY (graded_by_teacher_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        // Notifications
        database.run(`
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                type TEXT NOT NULL, -- announcement, alert, reminder, message
                timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                is_read INTEGER DEFAULT 0 -- 0 for unread, 1 for read
                -- Targetting specific users/roles would require additional tables
            );
        `);

        // Chat Conversations
        database.run(`
            CREATE TABLE IF NOT EXISTS chat_conversations (
                id TEXT PRIMARY KEY,
                title TEXT, -- Group chat name or inferred title for 1-1
                last_message_snippet TEXT,
                last_message_time TEXT DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Many-to-many relationship for users and conversations
        database.run(`
            CREATE TABLE IF NOT EXISTS conversation_participants (
                conversation_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                PRIMARY KEY (conversation_id, user_id),
                FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        // Chat Messages
        database.run(`
            CREATE TABLE IF NOT EXISTS chat_messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                sender_id TEXT NOT NULL,
                message TEXT NOT NULL,
                timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                type TEXT DEFAULT 'text', -- text, image, file
                FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE,
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        console.log('All tables checked/created.');

        // Optional: Insert a default Super Admin user if not exists for initial setup
        database.get("SELECT COUNT(*) as count FROM users WHERE role = 'Super Admin'", [], (err, row) => {
            if (err) {
                console.error(err.message);
                return;
            }
            if (row.count === 0) {
                // bcrypt is now globally available in this file
                const superAdminPassword = bcrypt.hashSync('password', 10);
                database.run(
                    'INSERT INTO users (id, username, email, password, role) VALUES (?, ?, ?, ?, ?)',
                    ['SA_INITIAL', 'superadmin', 'superadmin@example.com', superAdminPassword, 'Super Admin'],
                    function(err) {
                        if (err) {
                            console.error("Error inserting initial Super Admin:", err.message);
                        } else {
                            console.log("Initial Super Admin user 'superadmin' created.");
                        }
                    }
                );
            }
        });
    });
}

// Close the database connection when the process exits
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Closed the database connection.');
        process.exit(0);
    });
});

module.exports = db;