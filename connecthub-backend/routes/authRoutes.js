import express from 'express';
import { register, login, getProfile } from '../controllers/authController.js';
import { updateProfile } from '../controllers/profileController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, updateProfile);   // ✅ new route

export default router;