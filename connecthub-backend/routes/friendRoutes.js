import express from 'express';
import {
  sendRequest,
  getRequests,
  acceptRequest,
  rejectRequest,
  getFriends,
} from '../controllers/friendController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/send-request', auth, sendRequest);
router.get('/requests', auth, getRequests);
router.put('/accept-request', auth, acceptRequest);
router.put('/reject-request', auth, rejectRequest);
router.get('/', auth, getFriends);

export default router;