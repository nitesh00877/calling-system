const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(path.join(uploadDir, 'contacts'))) fs.mkdirSync(path.join(uploadDir, 'contacts'), { recursive: true });
if (!fs.existsSync(path.join(uploadDir, 'audio'))) fs.mkdirSync(path.join(uploadDir, 'audio'), { recursive: true });
if (!fs.existsSync(path.join(uploadDir, 'recordings'))) fs.mkdirSync(path.join(uploadDir, 'recordings'), { recursive: true });

const contactStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(uploadDir, 'contacts')),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const audioStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(uploadDir, 'audio')),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const contactFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (['.xlsx', '.xls', '.csv'].includes(ext)) cb(null, true);
  else cb(new Error('Only Excel (.xlsx, .xls) and CSV files allowed'), false);
};

const audioFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (['.wav', '.mp3', '.ogg', '.gsm'].includes(ext)) cb(null, true);
  else cb(new Error('Only audio files allowed (wav, mp3, ogg, gsm)'), false);
};

module.exports = {
  uploadContacts: multer({ storage: contactStorage, fileFilter: contactFilter, limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 } }),
  uploadAudio: multer({ storage: audioStorage, fileFilter: audioFilter, limits: { fileSize: 52428800 } }),
};
