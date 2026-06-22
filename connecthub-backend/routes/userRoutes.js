import express from 'express';
import { searchUsers, getUserById, getAllUsers } from '../controllers/userController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/search', auth, searchUsers);
router.get('/all', auth, getAllUsers);   // ✅ new route
router.get('/:id', auth, getUserById);

export default router;