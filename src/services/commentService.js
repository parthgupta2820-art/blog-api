const pool = require('../db');
const AppError = require('../errors');

async function assertPostExists(postId) {
  const result = await pool.query('SELECT 1 FROM posts WHERE id = $1', [postId]);
  if (result.rows.length === 0) {
    throw new AppError(404, 'Post not found');
  }
}

async function listComments(postId) {
  await assertPostExists(postId);
  const result = await pool.query(
    `SELECT c.id, c.post_id, c.body, c.created_at,
            u.id AS author_id, u.username AS author
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.post_id = $1
     ORDER BY c.created_at ASC`,
    [postId]
  );
  return result.rows;
}

async function createComment(postId, userId, { body }) {
  await assertPostExists(postId);
  const result = await pool.query(
    `INSERT INTO comments (post_id, user_id, body)
     VALUES ($1, $2, $3)
     RETURNING id, post_id, user_id, body, created_at`,
    [postId, userId, body]
  );
  return result.rows[0];
}

async function deleteComment(commentId, userId) {
  const result = await pool.query(
    `SELECT c.user_id AS comment_author_id, p.user_id AS post_author_id
     FROM comments c
     JOIN posts p ON p.id = c.post_id
     WHERE c.id = $1`,
    [commentId]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, 'Comment not found');
  }
  const { comment_author_id, post_author_id } = result.rows[0];
  if (userId !== comment_author_id && userId !== post_author_id) {
    throw new AppError(
      403,
      'You can only delete your own comments or comments on your own posts'
    );
  }
  await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);
}

module.exports = { listComments, createComment, deleteComment };