import multer from 'multer';
import path from 'path';
import fs from 'fs';

const base = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
for (const folder of ['audio', 'video', 'images']) fs.mkdirSync(path.join(base, folder), { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const isVideo = file.mimetype.startsWith('video/');
    const isAudio = file.mimetype.startsWith('audio/');
    cb(null, path.join(base, isVideo ? 'video' : isAudio ? 'audio' : 'images'));
  },
  filename(req, file, cb) {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safe}`);
  }
});
const allowed = /^(audio\/|video\/|image\/)/;
export const upload = multer({
  storage,
  limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 500) * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!allowed.test(file.mimetype)) return cb(new Error('Only audio, video and image files are allowed'));
    cb(null, true);
  }
});
