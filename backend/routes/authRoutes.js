import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginRules, changePasswordRules, forgotPasswordRules, resetPasswordRules } from '../validators/authValidator.js';
import { login, refreshToken, logout, getMe, changePassword, forgotPassword, resetPassword } from '../controllers/authController.js';
import express from 'express';

const router = express.Router();

router.post('/login', validate(loginRules), login);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, validate(changePasswordRules), changePassword);
router.post('/forgot-password', validate(forgotPasswordRules), forgotPassword);
router.post('/reset-password/:token', validate(resetPasswordRules), resetPassword);

export default router;
