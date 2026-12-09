const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { aiLimiter } = require('../middleware/rateLimit');

router.use(protect);
router.post('/analyze-image', aiLimiter, upload.single('image'), aiController.analyzeImage);
router.post('/find-matches', aiLimiter, aiController.findMatches);
router.get('/matches', aiController.getMatches);
router.get('/matches/:id', aiController.getMatchById);
router.get('/agents/activity', aiController.getAgentActivity);

module.exports = router;
