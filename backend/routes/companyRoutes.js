import { authenticate, authorize } from '../middleware/auth.js';
import { getCompany, updateCompany, uploadLogo } from '../controllers/companyController.js';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const router = express.Router();

// Configure multer for logo upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = 'company-logo-' + Date.now() + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// Routes - company info is public (needed by login page for name/logo)
router.get('/', getCompany);

// Only admins can update company info
router.put('/', authenticate, authorize('admin'), updateCompany);
router.post('/logo', authenticate, authorize('admin'), upload.single('logo'), uploadLogo);

export default router;
