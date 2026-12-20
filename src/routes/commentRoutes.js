const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authenticate = require('../middleware/authenticate');
const commentController = require('../controllers/commentController');

const router = express.Router();

router.delete('/:id', authenticate, asyncHandler(commentController.remove));

module.exports = router;