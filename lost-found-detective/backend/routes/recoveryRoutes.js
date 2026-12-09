const express = require('express');
const router = express.Router();
const recoveryController = require('../controllers/recoveryController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/request', recoveryController.requestRecovery);
router.patch('/:id/status', recoveryController.updateRecoveryStatus);
router.get('/', recoveryController.getRecoveries);

module.exports = router;
