import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function makeStorage(subdir) {
  const dest = path.join(UPLOAD_ROOT, subdir);
  ensureDir(dest);
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safe = crypto.randomBytes(8).toString('hex');
      cb(null, `${Date.now()}-${safe}${ext}`);
    },
  });
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const DOCUMENT_TYPES = new Set([
  ...IMAGE_TYPES,
  'application/pdf',
]);

export const uploadProfilePhoto = multer({
  storage: makeStorage('profile-photos'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!IMAGE_TYPES.has(file.mimetype)) return cb(new Error('Only image files allowed'));
    cb(null, true);
  },
});

export const uploadRequestAttachments = multer({
  storage: makeStorage('requests'),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (!DOCUMENT_TYPES.has(file.mimetype)) return cb(new Error('Only images and PDFs allowed'));
    cb(null, true);
  },
});

export const uploadPermitDocuments = multer({
  storage: makeStorage('permits'),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!DOCUMENT_TYPES.has(file.mimetype)) return cb(new Error('Only images and PDFs allowed'));
    cb(null, true);
  },
});

export { UPLOAD_ROOT };
