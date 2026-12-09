const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validateMiddleware');
const { authenticateUser, requireAdmin } = require('../middleware/authMiddleware');
const { sendInvitations } = require('../controllers/invitationController');

router.use(authenticateUser, requireAdmin);

router.post(
  '/send',
  [
    body('quizId').notEmpty().withMessage('Quiz ID is required'),
    body('studentIds').isArray({ min: 1 }).withMessage('At least one student ID is required'),
  ],
  validate,
  sendInvitations
);

module.exports = router;
