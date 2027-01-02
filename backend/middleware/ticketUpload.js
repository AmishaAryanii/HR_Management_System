import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const TICKET_DIR = path.join(__dirname, '..', 'private_uploads', 'tickets');
fs.mkdirSync(TICKET_DIR, { recursive: true });

const TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'application/pdf': '.pdf' };

const upload = multer({
  storage: multer.diskStorage({
    destination: TICKET_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, Boolean(TYPES[file.mimetype])),
}).single('file');

export const ticketUpload = (req, res, next) =>
  upload(req, res, (err) => (err ? res.status(400).json({ success: false, message: err.message }) : next()));
