const pool = require('../db');
const AppError = require('../errors');

const POST_SELECT = `
  SELECT p.id, p.title, p.body, p.created_at, p.updated_at,
         u.id AS author_id, u.username AS author
  FROM posts p
  JOIN users u ON u.id = p.user_id`;

async function listPosts() {
  const result = await pool.query(`${POST_SELECT} ORDER BY p.created_at DESC`);
  return result.rows;
}

async function getPost(id) {
  const result = await pool.query(`${POST_SELECT} WHERE p.id = $1`, [id]);
  if (result.rows.length === 0) {
    throw new AppError(404, 'Post not found');
  }
  return result.rows[0];
}

async function createPost(userId, { title, body }) {
  try {
    const result = await pool.query(
      `INSERT INTO posts (user_id, title, body)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, title, body, created_at, updated_at`,
      [userId, title, body]
    );
    return result.rows[0];
  } catch (err) {
    if (err.code === '23503') {
      throw new AppError(401, 'User no longer exists');
    }
    throw err;
  }
}

async function assertAuthor(postId, userId, action) {
  const result = await pool.query('SELECT user_id FROM posts WHERE id = $1', [postId]);
  if (result.rows.length === 0) {
    throw new AppError(404, 'Post not found');
  }
  if (result.rows[0].user_id !== userId) {
    throw new AppError(403, `You can only ${action} your own posts`);
  }
}

async function updatePost(postId, userId, { title, body }) {
  await assertAuthor(postId, userId, 'edit');
  const result = await pool.query(
    `UPDATE posts
     SET title = $1, body = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id, user_id, title, body, created_at, updated_at`,
    [title, body, postId]
  );
  return result.rows[0];
}

async function deletePost(postId, userId) {
  await assertAuthor(postId, userId, 'delete');
  await pool.query('DELETE FROM posts WHERE id = $1', [postId]);
}

module.exports = { listPosts, getPost, createPost, updatePost, deletePost };