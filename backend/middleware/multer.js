import multer from 'multer';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      const err = new Error('Only JPEG, PNG, WebP, or AVIF images are allowed');
      err.statusCode = 400;
      callback(err);
      return;
    }
    callback(null, true);
  },
});

export default upload;
