const express = require('express');
const multer = require('multer');
const { parseStatementBuffer } = require('../services/pdfParser');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

router.post('/parse', upload.single('statement'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a PDF file under field "statement".' });
    }

    const result = await parseStatementBuffer(req.file.buffer, req.file.originalname);
    return res.json(result);
  } catch (err) {
    console.error('Statement parse error:', err);
    return res.status(500).json({ error: 'Could not parse PDF statement. Ensure it is a text-based PDF.' });
  }
});

module.exports = router;
