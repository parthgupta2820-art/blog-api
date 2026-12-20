# Blog Platform API

A REST API for a blogging platform, built with Node.js, Express, and PostgreSQL. Users can register, log in with a JWT, and create, edit, and delete their own posts. Anyone can read posts. Comments are in progress.

## Features

- User registration with validated input
- Passwords hashed with bcrypt (plain-text passwords are never stored)
- Login that returns a signed JWT with an expiry time
- Authentication middleware that protects routes
- Authorization rules: only a post's author can edit or delete it
- Login errors that do not reveal whether an email is registered
- Relational schema: every post belongs to a user (foreign key with cascade delete)
- Read endpoints that join posts with their author's username
- Clear error responses (`400`, `401`, `403`, `404`, `409`)
- Parameterized SQL queries to prevent SQL injection
- Configuration through environment variables

## Tech stack

- **Node.js** and **Express** for the server
- **PostgreSQL** with the `pg` driver (connection pool)
- **bcrypt** for password hashing
- **jsonwebtoken** for JWT creation and verification
- **Zod** for request validation
- **dotenv** for environment configuration

## Getting started

### Prerequisites

- Node.js (LTS)
- PostgreSQL running locally

### Setup

```bash
git clone https://github.com/parthgupta2820-art/blog-api.git
cd blog-api
npm install
```

Create the database:

```bash
psql -U postgres -h localhost -c "CREATE DATABASE blog_api;"
```

Copy the example environment file:

```bash
cp .env.example .env
```

Generate a random secret for signing tokens, and paste it into `.env` as `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Create the tables:

```bash
psql "$(grep '^DATABASE_URL=' .env | cut -d= -f2-)" -f schema.sql
```

Start the server:

```bash
npm run dev
```

The API runs at `http://localhost:3000`. The server refuses to start if `JWT_SECRET` is missing.

### Environment variables

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `DATABASE_URL` | `postgresql://postgres:YOUR_PASSWORD@localhost:5432/blog_api` | PostgreSQL connection string |
| `JWT_SECRET` | a long random string | Secret used to sign and verify tokens. Keep it private |
| `JWT_EXPIRES_IN` | `1h` | How long a token stays valid |

Use the port your PostgreSQL server actually listens on. The default is `5432`, but some installers choose another one, such as `5433`. Special characters in the password must be URL-encoded (for example `@` becomes `%40`). Restart the server after editing `.env`.

## API

| Method | Route | Description | Auth required | Success code |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new user | No | 201 |
| POST | `/auth/login` | Log in and receive a token | No | 200 |
| GET | `/auth/me` | Get the logged-in user | Yes | 200 |
| GET | `/posts` | List all posts, newest first | No | 200 |
| GET | `/posts/:id` | Get one post with its author | No | 200 |
| POST | `/posts` | Create a post | Yes | 201 |
| PUT | `/posts/:id` | Replace a post's title and body (author only) | Yes | 200 |
| DELETE | `/posts/:id` | Delete a post (author only) | Yes | 204 |

### Authentication

Log in to get a token, then send it in the `Authorization` header on protected routes:

```
Authorization: Bearer <token>
```

Tokens expire after the time set in `JWT_EXPIRES_IN`. After that, log in again.

### Register a user

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"asha","email":"asha@example.com","password":"supersecret1"}'
```

Response:

```json
{
  "id": 1,
  "username": "asha",
  "email": "asha@example.com",
  "created_at": "2026-12-19T18:30:00.000Z"
}
```

Validation rules:

- `username`: 3 to 30 characters
- `email`: a valid email address (stored in lowercase)
- `password`: 8 to 72 characters (bcrypt only uses the first 72 bytes)

The password hash is never returned in any response.

### Log in

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"asha@example.com","password":"supersecret1"}'
```

Response:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "username": "asha", "email": "asha@example.com" }
}
```

A wrong password and an unknown email return the same `401` message.

### Get the current user

```bash
curl http://localhost:3000/auth/me -H "Authorization: Bearer $TOKEN"
```

### Create a post

```bash
curl -X POST http://localhost:3000/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"My first post","body":"Created through the API"}'
```

Response:

```json
{
  "id": 1,
  "user_id": 1,
  "title": "My first post",
  "body": "Created through the API",
  "created_at": "2026-12-19T18:45:00.000Z",
  "updated_at": "2026-12-19T18:45:00.000Z"
}
```

The author is always the logged-in user, taken from the token.

### List posts

```bash
curl http://localhost:3000/posts
```

Response:

```json
[
  {
    "id": 1,
    "title": "My first post",
    "body": "Created through the API",
    "created_at": "2026-12-19T18:45:00.000Z",
    "updated_at": "2026-12-19T18:45:00.000Z",
    "author_id": 1,
    "author": "asha"
  }
]
```

### Get one post

```bash
curl http://localhost:3000/posts/1
```

### Edit a post

`PUT` replaces the post, so both fields are required:

```bash
curl -X PUT http://localhost:3000/posts/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Edited title","body":"Edited body"}'
```

Only the author can edit. Anyone else gets `403`.

### Delete a post

```bash
curl -i -X DELETE http://localhost:3000/posts/1 -H "Authorization: Bearer $TOKEN"
```

Returns `204 No Content`. Only the author can delete.

### Error responses

| Code | Meaning |
|---|---|
| 400 | Invalid input (validation failed, or a non-numeric post id) |
| 401 | Missing, invalid, or expired token, or wrong login credentials |
| 403 | Logged in, but not allowed (editing or deleting someone else's post) |
| 404 | Post not found |
| 409 | Username or email is already in use |
| 500 | Unexpected server error |

## Database schema

```sql
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts (user_id);
```

## Project structure

```
blog-api/
├── index.js        # Express app, routes, auth middleware, error handler
├── db.js           # PostgreSQL connection pool
├── schema.sql      # Table definitions
├── .env.example    # Template for environment variables
└── package.json
```

## What I learned

- Setting up PostgreSQL and connecting from Node.js with a connection pool
- Designing related tables with foreign keys, `ON DELETE CASCADE`, and indexes
- Hashing passwords with bcrypt (salt and cost factor) instead of storing them
- Using parameterized queries (`$1, $2`) and `RETURNING` with `pg`
- Joining tables to return a post together with its author
- Handling unique-constraint errors (Postgres code `23505`) and returning `409`
- Validating input with Zod, including trimming and lowercasing
- How JWTs work: a signed (not encrypted) token that the server verifies without storing sessions
- Writing Express middleware that verifies a token and attaches the user to the request
- The difference between authentication (`401`) and authorization (`403`)
- Taking the author from the verified token instead of the request body, so users cannot post as someone else
- Keeping login errors generic so attackers cannot discover which emails exist
- Debugging configuration problems: environment variable names are case-sensitive, and the server may listen on a non-default port

## Roadmap

- [x] PostgreSQL setup and `users` / `posts` tables
- [x] User registration with hashed passwords
- [x] Read-only post endpoints
- [x] Login with JWT
- [x] Auth middleware to protect routes
- [x] Create, edit, and delete posts (only the author can change them)
- [ ] Comments on posts
- [ ] Refactor into routes, controllers, and services
- [ ] Automated tests
- [ ] Deployment with a hosted PostgreSQL database