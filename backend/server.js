require('dotenv').config();
const express = require('express');
const cors = require('cors');

const chatRoutes = require('./routes/chat');
const statementRoutes = require('./routes/statements');
const financeRoutes = require('./routes/finance');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'nemoai-backend',
    aiMode: process.env.GEMINI_API_KEY ? `gemini (${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})` : 'smart-fallback',
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/chat', chatRoutes);
app.use('/api/statements', statementRoutes);
app.use('/api/finance', financeRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled backend error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🐠 Nemo AI backend running on http://localhost:${PORT}`);
  console.log(`   AI Mode: ${process.env.GEMINI_API_KEY ? 'Gemini API' : 'Smart Fallback (add GEMINI_API_KEY in backend/.env)'}`);
  console.log(`   Health : http://localhost:${PORT}/api/health\n`);
});
