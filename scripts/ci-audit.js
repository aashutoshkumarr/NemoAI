const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { computeFinancialSummary } = require('../backend/services/financeEngine');
const { generateNemoResponse } = require('../backend/services/geminiService');
const { extractTransactionsFromText } = require('../backend/services/pdfParser');

function walk(dir, acc = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, acc);
    else if (p.endsWith('.js')) acc.push(p);
  }
  return acc;
}

async function run() {
  // 1. Deterministic finance engine check
  const summary = computeFinancialSummary(
    { currency: 'INR', monthlyIncome: 75000, currentSavings: 145000, totalDebt: 18000 },
    [
      { amount: 75000, type: 'income' },
      { amount: 12000, type: 'income' },
      { amount: 33000, type: 'expense' },
    ],
    [{ category: 'Food', limit: 6000 }],
    [{ title: 'Emergency Fund', target: 200000, current: 145000 }]
  );
  assert.strictEqual(summary.netBalance, 54000, 'netBalance mismatch');
  assert.strictEqual(summary.safeToSpend, 36600, 'safeToSpend mismatch');

  // 2. Permission-first Hinglish AI action check
  const aiRes = await generateNemoResponse({
    message: 'Eating out ka budget ₹3,000 kar do',
    context: {
      profile: { currency: 'INR', monthlyIncome: 87000 },
      transactions: [],
      budgets: [{ category: 'Food', limit: 6000 }],
      goals: [],
    },
  });
  assert.strictEqual(aiRes.pendingAction.type, 'UPDATE_BUDGET', 'action type mismatch');
  assert.strictEqual(aiRes.pendingAction.requiresConfirmation, true, 'must require confirmation');

  // 3. PDF date & category parser check (US MM/DD and Indian DD/MM)
  const rows = extractTransactionsFromText(
    '12/25/2026 NETFLIX SUBSCRIPTION 649.00 DR\n28/12/2026 ZOMATO ORDER 780.00 DR'
  );
  assert.strictEqual(rows.length, 2, 'expected 2 parsed rows');
  assert.strictEqual(rows[0].date, '2026-12-25', 'MM/DD/YYYY parse mismatch');
  assert.strictEqual(rows[0].category, 'Subscriptions', 'Subscriptions category mismatch');
  assert.strictEqual(rows[1].date, '2026-12-28', 'DD/MM/YYYY parse mismatch');
  assert.strictEqual(rows[1].category, 'Food', 'Food category mismatch');

  // 4. Client source integrity, useApp export check, asset check & secret scan
  const files = [...walk('src'), 'App.js'];
  const ctxCode = fs.readFileSync('src/context/AppContext.js', 'utf8');
  const valSlice = ctxCode.slice(ctxCode.indexOf('const value = {'));
  const secretRegex = /AIza[0-9A-Za-z_-]{30,}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{30,}/;

  for (const file of files) {
    const code = fs.readFileSync(file, 'utf8');
    if (secretRegex.test(code)) {
      throw new Error(`Secret leak detected in ${file}`);
    }
    const matches = code.match(/const\s*\{([^}]+)\}\s*=\s*useApp\(\)/g) || [];
    for (const m of matches) {
      const keys = m
        .match(/\{([^}]+)\}/)[1]
        .split(',')
        .map((s) => s.trim().split(':')[0].trim())
        .filter(Boolean);
      for (const k of keys) {
        if (!new RegExp(`\\b${k}\\b`).test(valSlice)) {
          throw new Error(`${file} uses missing useApp key: ${k}`);
        }
      }
    }
    const reqs = code.match(/require\(['"](\.\.?\/[^'"]+)['"]\)/g) || [];
    for (const r of reqs) {
      const rel = r.match(/['"]([^'"]+)['"]/)[1];
      const resolved = path.resolve(path.dirname(file), rel);
      if (!fs.existsSync(resolved) && !fs.existsSync(`${resolved}.js`)) {
        throw new Error(`${file} missing require target: ${rel}`);
      }
    }
  }

  console.log(`ALL_CI_CHECKS_PASSED (${files.length} client files + backend engines verified)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
