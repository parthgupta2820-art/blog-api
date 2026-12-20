const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authenticate = require('../middleware/authenticate');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');

const router = express.Router();

router.get('/', asyncHandler(postController.list));
router.get('/:id', asyncHandler(postController.getOne));
router.post('/', authenticate, asyncHandler(postController.create));
router.put('/:id', authenticate, asyncHandler(postController.update));
router.delete('/:id', authenticate, asyncHandler(postController.remove));
router.get('/:postId/comments', asyncHandler(commentController.listForPost));
router.post('/:postId/comments', authenticate, asyncHandler(commentController.create));

module.exports = router;