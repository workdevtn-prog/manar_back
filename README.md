# Al Manar Backend API

REST API for Al Manar Hajj & Umrah Management System.

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=al_manar_db
DB_PORT=3306

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d

# CORS
CORS_ORIGIN=http://localhost:3000
```

## Database Setup

Import the SQL schema:

```bash
mysql -u root -p < database/schema.sql
```

Or manually:

```sql
mysql -u root -p
CREATE DATABASE al_manar_db;
exit

mysql -u root -p al_manar_db < database/schema.sql
```

## Running the Server

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

## API Documentation

Base URL: `http://localhost:5000/api`

All endpoints require Bearer token authentication except login/register.

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "id": 1,
    "username": "admin",
    "email": "admin@almanar.com",
    "full_name": "System Administrator",
    "role": "admin"
  },
  "token": "eyJhbGc..."
}
```

## Roles

- **admin**: Full access
- **wakil**: Create/manage groups
- **checker**: Review/approve groups
- **amaliyat**: Execute operations

## Status Flow

```
draft → pending_check → approved → in_operation → completed
              ↓
           rejected → draft
```

## Testing

Use the default admin account:
- Email: `admin@almanar.com`
- Password: `admin123`

## Dependencies

- express: Web framework
- mysql2: MySQL driver
- jsonwebtoken: JWT auth
- bcryptjs: Password hashing
- cors: CORS middleware
- dotenv: Environment variables
- express-validator: Input validation
- morgan: HTTP logger

## Project Structure

```
backend/
├── config/
│   └── database.js      # Database connection
├── controllers/
│   ├── authController.js
│   ├── groupController.js
│   ├── operationController.js
│   ├── userController.js
│   └── dashboardController.js
├── middleware/
│   └── auth.js          # JWT verification
├── routes/
│   ├── authRoutes.js
│   ├── groupRoutes.js
│   ├── operationRoutes.js
│   ├── userRoutes.js
│   └── dashboardRoutes.js
├── database/
│   └── schema.sql       # Database schema
├── .env.example
├── .gitignore
├── package.json
└── server.js            # Entry point
```

## License

Private - All Rights Reserved
