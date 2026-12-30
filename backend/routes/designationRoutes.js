import { authenticate, authorize } from '../middleware/auth.js';
import { getDesignations, getDesignation, createDesignation, updateDesignation, deleteDesignation } from '../controllers/designationController.js';
import express from 'express';

const router = express.Router();

router.get('/', authenticate, getDesignations);
router.get('/:id', authenticate, getDesignation);
router.post('/', authenticate, authorize('admin'), createDesignation);
router.put('/:id', authenticate, authorize('admin'), updateDesignation);
router.delete('/:id', authenticate, authorize('admin'), deleteDesignation);

export default router;
