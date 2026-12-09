const express = require('express');
const router = express.Router();
const foundController = require('../controllers/foundController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

router.use(protect);
router.post('/', upload.single('image'), foundController.createFoundItem);
router.get('/', foundController.getFoundItems);
router.get('/:id', foundController.getFoundItemById);
router.put('/:id', foundController.updateFoundItem);
router.delete('/:id', foundController.deleteFoundItem);

module.exports = router;
