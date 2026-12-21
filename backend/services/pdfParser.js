const pdfParse = require('pdf-parse');
const { inferCategory } = require('./geminiService');

/**
 * Extracts likely bank transactions from raw PDF statement text.
 * Supports common Indian (DD/MM/YYYY, DD-MM-YYYY, DR/CR) and US (MM/DD/YYYY, YYYY-MM-DD) formats.
 */
function extractTransactionsFromText(rawText = '') {
  const lines = String(rawText)
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 6);

  const dateRegex = /^(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}[/-]\d{1,2}[/-]\d{1,2})\s+(.+?)\s+(?:₹|\$|INR|USD|Rs\.?)?\s*([\d,]+\.\d{2}|\d{3,})(?:\s*(DR|CR|DEBIT|CREDIT))?/i;
  const transactions = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    // Skip obvious header/summary lines
    if (/(opening balance|closing balance|statement summary|total debit|total credit|page \d)/i.test(lower)) {
      continue;
    }

    const match = line.match(dateRegex);
    if (!match) continue;

    const [, rawDate, rawDesc, rawAmount, drCr] = match;
    const amount = Number(String(rawAmount).replace(/,/g, ''));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) continue;

    const desc = rawDesc.replace(/\s+(DR|CR|DEBIT|CREDIT)$/i, '').trim();
    if (desc.length < 2) continue;

    const isCredit =
      /^(cr|credit)$/i.test(drCr || '') ||
      /(salary|refund|cashback|credit|deposit|interest|neft cr|upi\/cr)/i.test(lower);

    const normalizedDate = normalizeDate(rawDate);
    const category = isCredit
      ? (/salary/i.test(lower) ? 'Salary' : /freelance/i.test(lower) ? 'Freelance' : 'Other')
      : inferCategory(desc);

    transactions.push({
      id: `pdf_${transactions.length + 1}_${Date.now()}`,
      date: normalizedDate,
      title: desc.slice(0, 48),
      amount,
      type: isCredit ? 'income' : 'expense',
      category,
      selected: true,
    });

    if (transactions.length >= 60) break;
  }

  return transactions;
}

function normalizeDate(raw) {
  const parts = String(raw).split(/[/-]/);
  if (parts.length !== 3) return new Date().toISOString().split('T')[0];

  if (parts[0].length === 4) {
    // YYYY-MM-DD
    return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  }
  const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
  const p0 = Number(parts[0]) || 1;
  const p1 = Number(parts[1]) || 1;
  // Auto-detect DD/MM/YYYY vs MM/DD/YYYY when one segment exceeds 12
  let day = p0;
  let month = p1;
  if (p1 > 12 && p0 <= 12) {
    month = p0;
    day = p1;
  }
  const safeMonth = Math.min(12, Math.max(1, month));
  const safeDay = Math.min(31, Math.max(1, day));
  return `${year}-${String(safeMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

async function parseStatementBuffer(buffer, filename = 'statement.pdf') {
  const parsed = await pdfParse(buffer);
  const extracted = extractTransactionsFromText(parsed.text || '');

  return {
    filename,
    pages: parsed.numpages || 1,
    characterCount: (parsed.text || '').length,
    transactions: extracted,
    note:
      extracted.length > 0
        ? `Extracted ${extracted.length} transactions from ${filename}. Review before importing.`
        : 'No structured transaction rows matched this PDF (it may be scanned/image-based). You can edit or try our sample statement.',
  };
}

module.exports = { parseStatementBuffer, extractTransactionsFromText };
