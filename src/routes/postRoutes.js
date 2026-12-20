const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authenticate = require('../middleware/authenticate');
const postController = require('../controllers/postController');

const router = express.Router();

router.get('/', asyncHandler(postController.list));
router.get('/:id', asyncHandler(postController.getOne));
router.post('/', authenticate, asyncHandler(postController.create));
router.put('/:id', authenticate, asyncHandler(postController.update));
router.delete('/:id', authenticate, asyncHandler(postController.remove));

module.exports = router;