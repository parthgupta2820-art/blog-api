const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const config = require('../config');
const AppError = require('../errors');

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.saltRounds);

async function register({ username, email, password }) {
  const passwordHash = await bcrypt.hash(password, config.saltRounds);
  try {
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username, email, passwordHash]
    );
    return result.rows[0];
  } catch (err) {
    if (err.code === '23505') {
      const field = err.constraint === 'users_email_key' ? 'Email' : 'Username';
      throw new AppError(409, `${field} is already in use`);
    }
    throw err;
  }
}

async function login({ email, password }) {
  const result = await pool.query(
    'SELECT id, username, email, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = result.rows[0];

  const passwordMatches = await bcrypt.compare(
    password,
    user ? user.password_hash : DUMMY_HASH
  );
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = jwt.sign({ sub: String(user.id) }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: config.jwtExpiresIn,
  });

  return { token, user: { id: user.id, username: user.username, email: user.email } };
}

async function getUserById(id) {
  const result = await pool.query(
    'SELECT id, username, email, created_at FROM users WHERE id = $1',
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError(401, 'User no longer exists');
  }
  return result.rows[0];
}

module.exports = { register, login, getUserById };