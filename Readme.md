# School Management Backend

This is the Node.js backend for the School Management System, providing RESTful APIs for managing users, schools, classes, homework, grades, notifications, and chat, with data stored in SQLite3.

## Setup

1.  *Clone the repository:*
    bash
    git clone <your-repo-url>
    cd school_management_backend
    
2.  *Install dependencies:*
    bash
    npm install
    # If you want nodemon for development (auto-restarts server on file changes):
    # npm install -g nodemon
    
3.  *Create a .env file:*
    Create a file named .env in the root directory and add the following content:
    
    PORT=3000
    JWT_SECRET=YOUR_VERY_STRONG_AND_RANDOM_SECRET_KEY_HERE
    DATABASE_PATH=./data/school_management.db
    
    *IMPORTANT:* Replace YOUR_VERY_STRONG_AND_RANDOM_SECRET_KEY_HERE with a long, random, and secure string.

4.  *Run the application:*
    * *Development:*
        bash
        npm run dev
        
    * *Production:*
        bash
        npm start
        

    The server will start on the specified PORT (default: 3000). The SQLite database file (school_management.db) will be created in the ./data directory on first run, and initial tables will be set up. A default 'superadmin' user will also be created if it doesn't exist.

## API Endpoints

(Document your API endpoints here as you build them, e.g.)

* POST /api/auth/register
* POST /api/auth/login
* GET /api/users (Requires Super Admin token)
* GET /api/schools (Requires Super Admin token)
* etc.

## Database

The application uses SQLite3. The database file will be created at the path specified in .env (default: ./data/school_management.db). The schema for all tables is defined in src/config/database.js.