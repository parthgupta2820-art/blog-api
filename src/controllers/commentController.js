const commentService = require('../services/commentService');
const { commentSchema, parseId } = require('../validators/schemas');

async function listForPost(req, res) {
  const postId = parseId(req.params.postId, 'post id');
  res.json(await commentService.listComments(postId));
}

async function create(req, res) {
  const postId = parseId(req.params.postId, 'post id');
  const data = commentSchema.parse(req.body);
  const comment = await commentService.createComment(postId, req.user.id, data);
  res.status(201).json(comment);
}

async function remove(req, res) {
  const id = parseId(req.params.id, 'comment id');
  await commentService.deleteComment(id, req.user.id);
  res.status(204).send();
}

module.exports = { listForPost, create, remove };