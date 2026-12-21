const express = require('express');
const { generateNemoResponse } = require('../services/geminiService');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { message, context, history } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const result = await generateNemoResponse({
      message: String(message).trim(),
      context: context || {},
      history: Array.isArray(history) ? history : [],
    });

    return res.json(result);
  } catch (err) {
    console.error('Chat route error:', err);
    return res.status(500).json({ error: 'Failed to generate Nemo AI response.' });
  }
});

module.exports = router;
