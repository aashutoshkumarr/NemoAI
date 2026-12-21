const express = require('express');
const { computeFinancialSummary } = require('../services/financeEngine');

const router = express.Router();

router.post('/summary', (req, res) => {
  const { profile, transactions, budgets, goals } = req.body || {};
  const summary = computeFinancialSummary(
    profile || {},
    Array.isArray(transactions) ? transactions : [],
    Array.isArray(budgets) ? budgets : [],
    Array.isArray(goals) ? goals : []
  );
  return res.json(summary);
});

module.exports = router;
