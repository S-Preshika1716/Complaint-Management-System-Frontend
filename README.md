# Complaint Management System

## Features
- USER registration and login
- SUPPORT login
- JWT-protected APIs and role checks
- USER can create and view only their complaints
- SUPPORT can view all complaints and update status
- Feedback is accepted only when the complaint status is CLOSED
- MongoDB stores users, complaints and feedback

## Tech stack
Node.js, Express, MongoDB Atlas, Mongoose, JWT, HTML, CSS and JavaScript.

## Run backend
1. Install Node.js LTS.
2. Open a terminal in the `backend` folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and fill in your MongoDB Atlas URI and a private JWT secret.
5. Run `npm run dev`.
6. Backend runs at `http://localhost:5000`.

## Run frontend
Open `frontend/index.html` using VS Code Live Server. The frontend calls `http://localhost:5000/api`.

## Create a SUPPORT account
Registration intentionally creates USER accounts only. Register a normal account, then in MongoDB Compass open the `users` collection and change that account's `role` field from `USER` to `SUPPORT`. Log in with that account. Do not expose a public support-role selector in registration.

## API endpoints
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/complaints | USER |
| GET | /api/complaints | USER sees own; SUPPORT sees all |
| PUT | /api/complaints/:id/status | SUPPORT |
| POST | /api/feedback | USER; complaint must be CLOSED |

Send the login token in protected requests as `Authorization: Bearer YOUR_TOKEN`.

## Collections
- users: name, email, hashed password, role
- complaints: userId, title, description, status, createdAt, updatedAt
- feedback: complaintId, userId, rating, comments, createdAt

## Important
Never commit `.env` or share your MongoDB password/JWT secret. This is a simple practice project, not a production-ready authentication system.
