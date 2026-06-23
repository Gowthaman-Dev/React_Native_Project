import express from 'express';
import {
  getMessages,
  editMessage,
  forwardMessage,
} from '../controllers/messageController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/:userId', auth, getMessages);
router.put('/:id', auth, editMessage);
router.post('/forward', auth, forwardMessage);

export default router;