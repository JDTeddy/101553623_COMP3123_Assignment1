# COMP 3123 – Assignment 2: Employee Manager (Backend)
 
**Student:** Jared-Ian Duldulao (101553623)
**Course:** COMP 3123 – Full Stack Development I, George Brown College

## Links

- **Full project (with Docker Compose and complete commit history):** https://github.com/JDTeddy/101553623_COMP3123_assignment
- **Frontend repo:** https://github.com/JDTeddy/101553623_comp3123_assignment2_reactjs

---

## 1. Project

#### Purpose
A secure RESTful backend for managing employees where people sign up and log in. They receive a JSON Web Token (JWT), and use it to create and manage their own employees, with an optional profile picture and search by department and position. Every employee belongs to the user who created it, and no user can see, change or delete another user's employees.

#### Technologies
- Runtime/Framework: Node.js 22, Express 5
- DataBase: MongoDB & Mongoose
- Authentication: JSON Web Tokens (jsonwebtoken), password hashing with bcryptjs
- Validation: express-validator
- Security: helmet, express-rate-limit & cors
- File uploads: multer (profile pictures)
- Configuration: dotenv
- Dev Tool: nodemon
- Testing: Postman
- Containers: Docker

#### Project Structure

```
101553623_COMP3123_Assignment1/
├── server.js
├── Dockerfile
├── .dockerignore
├── package.json
├── package-lock.json
├── .env            
├── .env.example             
├── .gitignore
├── README.md
├── src/
│   ├── config/
│   │   ├── env.js     
│   │   └── db.js   
│   ├── models/
│   │   ├── user.js
│   │   └── employee.js
│   ├── routes/
│   │   ├── user.js           
│   │   └── employee.js
│   ├── controllers/
│   │   ├── user.js            
│   │   └── employee.js        
│   ├── middleware/
│   │   ├── auth.js            
│   │   ├── validate.js        
│   │   ├── rateLimiters.js
│   │   ├── upload.js
│   │   ├── requestLogger.js
│   │   └── errorHandler.js    
│   ├── validators/
│   │   ├── user.js            
│   │   └── employee.js
│   └── utils/
│       ├── logger.js          
│       └── httpError.js       
├── uploads/              (profile pictures, not committed)
├── logs/
│   ├── .gitkeep
│   └── sample.log
└── postman/
    ├── COMP3123_Assignment2.postman_collection.json
    └── test-files/       (images used by the upload tests)
```

## 2. Installation

#### Clone the repository
find a root/area to clone

```bash
git clone https://github.com/JDTeddy/101553623_COMP3123_Assignment1.git
cd 101553623_COMP3123_Assignment1
```
#### Install dependencies

```bash
npm install
```

#### Configure environment variables

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

#### Start MongoDB
Use a local MongoDB (for example `mongodb://127.0.0.1:27017/comp3123_assignment2`) or an Atlas connection string in MONGODB_URI.
The database will automatically be created the first time data is saved.

To run MongoDB, the backend and the frontend together with Docker, use `docker compose up --build -d` in the full-project repo.

#### Start the application

```bash
npm start # production-style
npm run dev # restarts automatically on file changes (nodemon)
```

#### Test the API
1. API runs at http://localhost:3000

2. you can Open http://localhost:3000/health (should show "status": "ok").

3. Import postman/COMP3123_Assignment2.postman_collection.json into Postman and set the collection variable baseUrl to http://localhost:3000.

4. In Postman Settings, set the working directory to this repo's `postman` folder, so the upload requests can find `test-files`.

5. Run the folders in order. Restart the server before each full run so the rate-limit counters reset (with Docker: `docker compose restart backend`). Folder 09 triggers a 429 on purpose, so it must stay last.

## 3. Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `SERVER_PORT` | No | `3000` | Port the server listens on |
| `MONGODB_URI` | **Yes** | – | MongoDB connection string. Use database name `comp3123_assignment2` |
| `JWT_SECRET` | **Yes** | – | Secret used to sign JWTs. At least 32 characters |
| `JWT_EXPIRES_IN` | No | `1h` | Token lifetime |
| `RATE_LIMIT_WINDOW_MS` | No | `900000` | Rate-limit window in ms (15 minutes) |
| `AUTH_RATE_LIMIT_MAX` | No | `10` | Max requests per window for each of signup and login |
| `API_RATE_LIMIT_MAX` | No | `100` | Max requests per window for all other `/api` routes |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Frontend address allowed to call the API (comma separated, `*` is not allowed) |
| `LOG_DIR` | No | `logs` | Folder for log files |
| `UPLOAD_DIR` | No | `uploads` | Folder for profile pictures |
| `MAX_UPLOAD_BYTES` | No | `2097152` | Maximum picture size (2 MB) |

The server will refuse to start if mongodb_uri or the jwt_secret is missing, or if the jwt_secret is shorter than 32 characters.

## 4. API

Base paths: `/api/v1/user` and `/api/v1/emp`. All request and response bodies are JSON.

| # | Method | Endpoint | Auth | Success |
| --- | --- | --- | --- | --- |
| 1 | POST | `/api/v1/user/signup` | No | `201` |
| 2 | POST | `/api/v1/user/login` | No | `200` |
| 3 | GET | `/api/v1/emp/employees` | Yes | `200` |
| 4 | POST | `/api/v1/emp/employees` | Yes | `201` |
| 5 | GET | `/api/v1/emp/employees/{eid}` | Yes | `200` |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | Yes | `200` |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | Yes | `204` (empty body) |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | Yes | `200` |
| – | GET | `/uploads/<file>` | No | image |
| – | GET | `/health` | No | `200` |

#### Signup
Rules:
- username 3–30 characters (letters, numbers, underscore)
- valid email
- password 8–72 characters with an uppercase letter, a lowercase letter and a number.
- Username and email are stored in lowercase and must be unique

```json
{ "username": "alice_01", "email": "alice@example.com", "password": "Passw0rdA1" }
```

#### Login
use (username or email) + password:

```json
{ "username": "alice_01", "password": "Passw0rdA1" }
{ "email": "alice@example.com", "password": "Passw0rdA1" }
```

#### Search
`GET /api/v1/emp/employees/search?department=IT&position=Developer` returns only the caller's employees that match. Either filter can be used alone or both together. Matching is not case sensitive and works on part of a word.

#### Employees
Create/Update fields (sent as JSON, or as `multipart/form-data` when a picture is included):

```json
{
  "first_name": "Ada",
  "last_name": "Lovelace",
  "email": "ada@example.com",
  "position": "Engineer",
  "salary": 85000,
  "date_of_joining": "2025-01-15",
  "department": "R&D"
}
```

#### Profile pictures
POST and PUT `/api/v1/emp/employees` accept `multipart/form-data` with an optional file field `profile_picture`.
- Allowed types: JPEG, PNG, WebP. A wrong type returns `400`.
- Maximum size is 2 MB. A larger file returns `413`.
- Files are saved with a random name, and the path (for example `/uploads/abc123.png`) is stored in `profile_picture`.
- Replacing a picture, or deleting the employee, removes the old file.

## 5. Authentication

#### Signup 
creates the user. The password is hashed with bcrypt before saving.

#### Login 
checks the password against the stored hash. On success the server returns a JWT signed with JWT_SECRET, containing only the user id (id) plus issued-at and expiry times. It expires after JWT_EXPIRES_IN (default 1 hour).

#### JWT
The client sends the token on every protected request: "Authorization: Bearer <jwt>"

#### Authorization Header
The authentication middleware (middleware/auth.js) verifies the signature and expiry, then loads the user from the database and attaches it as req.user.

#### Protected endpoints
all three-through-seven employee endpoints (/api/v1/emp/...). Signup, login and /health are public.
Wrong username and wrong password return the same 401 Invalid credentials. message, so an attacker cannot discover which usernames exist.

## 6. Authorization (users only access their own employees)

Each employee document has a user field: an ObjectId that references the users collection (ref: "User"). It answers "which user owns this employee?".

- On create, user is set from req.user._id, which comes from the verified JWT. The field is not accepted from the request body, and the validators discard any unexpected fields (such as user or isAdmin).

- On list, the query is Employee.find({ user: req.user._id }), so only the caller's employees come back.

- On get / update / delete, the query is Employee.findOne({ _id: eid, user: req.user._id }). The owner is part of the database query itself, so changing eid in the URL or query string can never load another user's document.

- If that query finds nothing, a second lookup only chooses the error: the employee exists but belongs to someone else → 403; it does not exist → 404.

- A compound unique index on { user, email } stops one owner from adding two employees with the same email, while different owners may use the same email.

## 7. Security

#### Password hashing:
Passwords are hashed with bcrypt (bcryptjs, cost 12, random salt) before saving. The password field is hidden from queries and removed from all JSON output.

#### JWT 
Tokens are signed and verified with HS256 using `JWT_SECRET` and contain only the user id. The user's identity always comes from the verified token, never from the request body or URL.

#### Helmet
Adds standard security headers to every response and removes the `X-Powered-By` header.

#### Rate limiting
Limits requests per IP address to slow brute-force logins and signup spam. When the limit is exceeded, the server returns `429` with `"Too many requests. Please try again later."`. Counters are in memory, so a restart resets them. Limits are set in `.env`.

#### CORS
Only the origins listed in `CORS_ORIGIN` may call the API from a browser.

#### File upload restrictions
Only JPEG, PNG and WebP, up to 2 MB, one file per request, saved with random file names.

#### Input validation
express-validator checks and sanitizes every request (required fields, types, lengths, email format, salary, dates, ObjectIds) before it reaches a controller. Invalid requests return `400` with the failing fields, and unexpected fields are discarded. `isString()` also blocks NoSQL-injection payloads like `{ "$gt": "" }`. JSON bodies are limited to 10 KB, and Mongoose schema rules add a second layer of checks.

#### Environment variables
 Secrets (`MONGODB_URI`, `JWT_SECRET`) come from `.env`, which is git-ignored. `.env.example` has placeholders only. The server exits at startup if required settings are missing.

#### Error handling
All errors go through one middleware that returns a consistent JSON response. For `500` errors the client sees a generic message, and the stack trace goes only to the log.

## 8. Logging

#### Where
logs/app.log (every event) and logs/error.log (errors only). Events are also printed to the console. Each line is one JSON object. The generated *.log files are excluded by .gitignore; logs/sample-app.log.example shows real example lines.

#### What is logged
- timestamp
- level
- event name
- HTTP method
- path
- response status
- duration
- client IP and user id (when logged in).

#### What is deliberately excluded
- passwords
- password hashes
- JWTs
- JWT_SECRET
- database credentials
- request bodies and request headers. (Validation failures log only the names of the failing fields, never their values)

## 9. Health check

GET http://localhost:3000/health (no authentication, not rate limited):

```json
{
  "status": "ok",
  "service": "comp3123-assignment2-api",
  "uptimeSeconds": 42,
  "timestamp": "2026-10-18T12:00:00.000Z",
  "database": "connected"
}
```

## Known Limitations

- Rate-limit counters are kept in memory, so they reset when the server restarts.
- Profile pictures are saved on the server's disk. When hosted, use a persistent disk or cloud storage, or the pictures are lost on redeploy.
- There is no refresh token. When the JWT expires, the user logs in again.

## Sample credentials for marking
 
| Username | Email | Password |
| --- | --- | --- |
| `alice_01` | `alice@example.com` | `Passw0rdA1` |
| `bob_02` | `bob@example.com` | `Passw0rdB2` |