const express = require('express');
const router = express.Router();
const lostController = require('../controllers/lostController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.use(protect);
router.post('/', upload.single('image'), lostController.createLostItem);
router.get('/', lostController.getLostItems);
router.get('/:id', lostController.getLostItemById);
router.put('/:id', lostController.updateLostItem);
router.delete('/:id', lostController.deleteLostItem);

module.exports = router;
