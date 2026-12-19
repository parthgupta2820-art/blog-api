# Blog Platform API

A REST API for a blogging platform, built with Node.js, Express, and PostgreSQL. It currently supports secure user registration and reading blog posts. Login, post management, and comments are in progress.

**Status:** work in progress (Week 5 of 7 complete)

## Features

- User registration with validated input
- Passwords hashed with bcrypt (plain-text passwords are never stored)
- Relational schema: every post belongs to a user (foreign key with cascade delete)
- Read endpoints that join posts with their author's username
- Clear error responses (`400` invalid input, `404` not found, `409` duplicate username or email)
- Parameterized SQL queries to prevent SQL injection
- Configuration through environment variables

## Tech stack

- **Node.js** and **Express** for the server
- **PostgreSQL** with the `pg` driver (connection pool)
- **bcrypt** for password hashing
- **Zod** for request validation
- **dotenv** for environment configuration

## Getting started

### Prerequisites

- Node.js (LTS)
- PostgreSQL running locally

### Setup

```bash
git clone https://github.com/YOUR-USERNAME/blog-api.git
cd blog-api
npm install
```

Create the database:

```bash
psql -U postgres -h localhost -c "CREATE DATABASE blog_api;"
```

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Create the tables:

```bash
psql "$(grep '^DATABASE_URL=' .env | cut -d= -f2-)" -f schema.sql
```

Start the server:

```bash
npm run dev
```

The API runs at `http://localhost:3000`.

### Environment variables

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `DATABASE_URL` | `postgresql://postgres:YOUR_PASSWORD@localhost:5432/blog_api` | PostgreSQL connection string |

Use the port your PostgreSQL server actually listens on. The default is `5432`, but some installers choose another one, such as `5433`. Special characters in the password must be URL-encoded (for example `@` becomes `%40`).

## API

| Method | Route | Description | Success code |
|---|---|---|---|
| POST | `/auth/register` | Register a new user | 201 |
| GET | `/posts` | List all posts, newest first | 200 |
| GET | `/posts/:id` | Get one post with its author | 200 |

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

### List posts

```bash
curl http://localhost:3000/posts
```

Response:

```json
[
  {
    "id": 1,
    "title": "Hello",
    "body": "My first post",
    "created_at": "2026-12-19T18:45:00.000Z",
    "author_id": 1,
    "author": "asha"
  }
]
```

### Get one post

```bash
curl http://localhost:3000/posts/1
```

### Adding a test post

Creating posts through the API needs login, which is the next step. Until then, insert one directly:

```bash
psql "$(grep '^DATABASE_URL=' .env | cut -d= -f2-)" \
  -c "INSERT INTO posts (user_id, title, body) VALUES (1, 'Hello', 'My first post');"
```

### Error responses

| Code | Meaning |
|---|---|
| 400 | Invalid input (validation failed, or a non-numeric post id) |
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
├── index.js        # Express app, routes, error handler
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
- Debugging configuration problems: environment variable names are case-sensitive, and the server may listen on a non-default port

## Roadmap

- [x] PostgreSQL setup and `users` / `posts` tables
- [x] User registration with hashed passwords
- [x] Read-only post endpoints
- [ ] Login with JWT
- [ ] Auth middleware to protect routes
- [ ] Create, edit, and delete posts (only the author can change them)
- [ ] Comments on posts
- [ ] Refactor into routes, controllers, and services
- [ ] Automated tests
- [ ] Deployment with a hosted PostgreSQL database