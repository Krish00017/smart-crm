const express = require('express');
const { auth } = require('../middleware/auth');
const { upload, setUploadDir } = require('../middleware/upload');

const router = express.Router();

/**
 * @route   POST /api/upload
 * @desc    Generic file upload
 */
router.post('/', auth, setUploadDir('general'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    res.json({
      file: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/${req.uploadSubDir}/${req.file.filename}`
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/upload/multiple
 * @desc    Upload multiple files
 */
router.post('/multiple', auth, setUploadDir('general'), upload.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const files = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      mimeType: file.mimetype,
      size: file.size,
      url: `/uploads/${req.uploadSubDir}/${file.filename}`
    }));

    res.json({ files });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
