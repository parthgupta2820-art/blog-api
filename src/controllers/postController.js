const postService = require('../services/postService');
const { postSchema, parseId } = require('../validators/schemas');

async function list(req, res) {
  res.json(await postService.listPosts());
}

async function getOne(req, res) {
  const id = parseId(req.params.id, 'post id');
  res.json(await postService.getPost(id));
}

async function create(req, res) {
  const data = postSchema.parse(req.body);
  const post = await postService.createPost(req.user.id, data);
  res.status(201).json(post);
}

async function update(req, res) {
  const id = parseId(req.params.id, 'post id');
  const data = postSchema.parse(req.body);
  res.json(await postService.updatePost(id, req.user.id, data));
}

async function remove(req, res) {
  const id = parseId(req.params.id, 'post id');
  await postService.deletePost(id, req.user.id);
  res.status(204).send();
}

module.exports = { list, getOne, create, update, remove };