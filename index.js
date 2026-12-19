require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const { z } = require('zod');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const SALT_ROUNDS = 10;

app.use(express.json());

// ---------- Validation ----------
const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(30),
  email: z.string().trim().toLowerCase().email('Must be a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

// ---------- Auth ----------
app.post('/auth/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { username, email, password } = parsed.data;

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username, email, passwordHash]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      const field = err.constraint === 'users_email_key' ? 'Email' : 'Username';
      return res.status(409).json({ error: `${field} is already in use` });
    }
    next(err);
  }
});

// ---------- Posts (read-only for now) ----------
app.get('/posts', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT p.id, p.title, p.body, p.created_at,
              u.id AS author_id, u.username AS author
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

app.get('/posts/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: 'Invalid post id' });
    }
    const result = await pool.query(
      `SELECT p.id, p.title, p.body, p.created_at,
              u.id AS author_id, u.username AS author
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// ---------- Error handler (must be last) ----------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});