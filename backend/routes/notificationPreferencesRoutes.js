import { authenticate } from '../middleware/auth.js';
import { getPreferences, updatePreferences } from '../controllers/notificationPreferencesController.js';
import express from 'express';

const router = express.Router();

router.get('/preferences', authenticate, getPreferences);
router.put('/preferences', authenticate, updatePreferences);

export default router;
