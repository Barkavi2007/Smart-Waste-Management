const multer = require('multer');

const allowedTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 20, fieldSize: 64 * 1024 },
  fileFilter(req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error('Choose a JPG, JPEG, PNG, or WebP photo.');
      error.statusCode = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

function uploadReportPhoto(req, res, next) {
  upload.single('photo')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Report photos must be 5 MB or smaller.' });
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Upload one report photo at a time.' });
    }
    return res.status(error.statusCode || 400).json({ message: error.message || 'Could not process the uploaded photo.' });
  });
}

module.exports = uploadReportPhoto;
