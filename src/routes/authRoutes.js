import express from 'express';
import {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    deactivateAccount
} from '../controllers/authController.js';
import {
    validateUserRegistration,
    validateUserLogin,
    validatePasswordReset,
    validateNewPassword
} from '../middlewares/validation.js';
import { verifyToken, authRateLimit } from '../middlewares/auth.js';

const router = express.Router();

// Public routes
router.post('/register', authRateLimit(500), registerUser);
router.post('/login', authRateLimit(500),loginUser);
router.post('/logout', logoutUser);
router.post('/forgot-password', authRateLimit(3),  forgotPassword);
router.put('/reset-password/:token',  resetPassword);

// Protected routes
router.use(verifyToken); // All routes below require authentication

router.get('/me', getCurrentUser);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);
router.delete('/deactivate', deactivateAccount);

export default router;