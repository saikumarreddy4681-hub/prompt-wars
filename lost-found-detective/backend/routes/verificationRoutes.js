const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/:matchId/questions', verificationController.generateQuestions);
router.post('/:matchId/submit', verificationController.submitAnswers);
router.get('/:matchId', verificationController.getVerification);

module.exports = router;
