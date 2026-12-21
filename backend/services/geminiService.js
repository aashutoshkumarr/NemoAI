const { computeFinancialSummary, fmt } = require('./financeEngine');

function parseAmountFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  const lakhMatch = lower.match(/([\d.]+)\s*(?:lakh|lac|l\b)/);
  if (lakhMatch) return Number(lakhMatch[1]) * 100000;
  const kMatch = lower.match(/([\d.]+)\s*k\b/);
  if (kMatch) return Number(kMatch[1]) * 1000;
  const numMatch = lower.match(/(?:₹|\$|rs\.?|inr|usd)?\s*([\d,]+(?:\.\d{1,2})?)/);
  if (numMatch) {
    const val = Number(numMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? val : 0;
  }
  return 0;
}

function inferCategory(text = '') {
  const lower = text.toLowerCase();
  if (/(eating out|dining|coffee|cafe|food|dinner|lunch|breakfast|swiggy|zomato|restaurant|tea|chai|snack|pizza|burger|khana)/.test(lower)) return 'Food';
  if (/(grocer|supermarket|vegetables|milk|mart|bigbasket|blinkit|zepto|sabzi)/.test(lower)) return 'Groceries';
  if (/(uber|ola|metro|bus|train|flight|fuel|petrol|diesel|cab|auto|commute|transport|travel)/.test(lower)) return 'Transport';
  if (/(rent|bill|electric|water|wifi|internet|broadband|phone|recharge|utility|emi|kiraya)/.test(lower)) return 'Bills';
  if (/(shop|amazon|flipkart|myntra|clothes|shoes|gadget|electronics|mall)/.test(lower)) return 'Shopping';
  if (/(netflix|spotify|youtube|amazon prime|hotstar|icloud|subscription|recurring)/.test(lower)) return 'Subscriptions';
  if (/(movie|game|concert|entertainment|ott)/.test(lower)) return 'Entertainment';
  if (/(doctor|hospital|medicine|pharmacy|health|gym|fitness|dental)/.test(lower)) return 'Health';
  if (/(course|book|tuition|school|college|education|udemy)/.test(lower)) return 'Education';
  if (/(stock|mutual|sip|invest|crypto|gold|fd)/.test(lower)) return 'Investment';
  return 'Other';
}

/**
 * Builds a confirmation-required action proposal for English & Hinglish commands.
 * NEVER silently mutates user financial records without explicit approval.
 */
function detectAction(message = '', currency = 'INR', context = {}, summary = {}) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const amount = parseAmountFromText(text);
  const budgets = Array.isArray(context.budgets) ? context.budgets : [];
  const profile = context.profile || {};
  const goals = Array.isArray(context.goals) ? context.goals : [];

  if (/(budget|limit)/.test(lower) && /(set|update|change|reduce|lower|increase|make|kar do|kardo|rakh do|krdo)/.test(lower) && amount > 0) {
    const category = inferCategory(lower);
    const existing = budgets.find((b) => String(b.category).toLowerCase() === category.toLowerCase());
    const oldLimit = existing ? Number(existing.limit) : 0;
    const diff = oldLimit - amount;
    const impact =
      oldLimit > 0
        ? diff > 0
          ? `Frees up ${fmt(diff, currency)}/month from ${category} toward your savings.`
          : `Increases your ${category} cap by ${fmt(Math.abs(diff), currency)}/month.`
        : `Creates a new monthly cap of ${fmt(amount, currency)} for ${category}.`;

    return {
      type: 'UPDATE_BUDGET',
      requiresConfirmation: true,
      title: `Set ${category} Budget`,
      category,
      limit: amount,
      oldLimit,
      impact,
      beforeLabel: oldLimit > 0 ? fmt(oldLimit, currency) : 'Not set',
      afterLabel: fmt(amount, currency),
      summary: `Updated ${category} budget to ${fmt(amount, currency)}`,
    };
  }

  if (/(salary|paycheck|stipend)/.test(lower) && /(receive|received|aaj|aa gayi|aagayi|got|credit|mila|mili|credited)/.test(lower)) {
    const salaryAmt = amount > 0 ? amount : Number(profile.monthlyIncome) || 0;
    if (salaryAmt > 0) {
      return {
        type: 'ADD_TRANSACTION',
        requiresConfirmation: true,
        title: 'Log Monthly Salary Credit',
        transaction: {
          title: 'Monthly Salary Credit',
          amount: salaryAmt,
          type: 'income',
          category: 'Salary',
        },
        impact: `Adds +${fmt(salaryAmt, currency)} to your monthly inflow and updates safe-to-spend.`,
        beforeLabel: fmt(summary.recordedIncome || 0, currency),
        afterLabel: fmt((summary.recordedIncome || 0) + salaryAmt, currency),
        summary: `Logged salary credit (${fmt(salaryAmt, currency)})`,
      };
    }
  }

  if ((/(goal|target|plan)/.test(lower) || /save karne|bachane hain|want to save|help me save/.test(lower)) && amount > 0) {
    const forMatch = text.match(/for\s+([a-zA-Z0-9\s]{2,28})/i);
    const title = forMatch ? forMatch[1].trim().replace(/[.,!?]+$/, '') : `Save ${fmt(amount, currency)}`;
    const niceTitle = title.charAt(0).toUpperCase() + title.slice(1);
    return {
      type: 'ADD_GOAL',
      requiresConfirmation: true,
      title: 'Create Savings Goal',
      goalTitle: niceTitle,
      target: amount,
      deadline: 'Apr 2027',
      impact: `Save ${fmt(Math.round(amount / 3), currency)}/mo (3 mo) or ${fmt(Math.round(amount / 4), currency)}/mo (4 mo).`,
      beforeLabel: `${goals.length} active goals`,
      afterLabel: `${niceTitle} (${fmt(amount, currency)})`,
      summary: `Created savings goal "${niceTitle}" (${fmt(amount, currency)})`,
    };
  }

  if (/(update|set|change|kar do).*(income|salary)|my (income|salary) is/.test(lower) && amount > 0) {
    return {
      type: 'UPDATE_INCOME',
      requiresConfirmation: true,
      title: 'Update Monthly Income',
      amount,
      impact: `Recalculates your 20% savings target to ${fmt(Math.round(amount * 0.2), currency)}/month.`,
      beforeLabel: fmt(profile.monthlyIncome || 0, currency),
      afterLabel: fmt(amount, currency),
      summary: `Updated monthly income to ${fmt(amount, currency)}`,
    };
  }

  if (/(add|log|record|spent|paid|bought|earned|received|kharch|diya|liye|liya)/.test(lower) && amount > 0) {
    const isIncome = /(earned|received|salary|freelance|income|bonus|refund|mila|mili|aa gaya)/.test(lower);
    const category = isIncome
      ? (lower.includes('freelance') ? 'Freelance' : lower.includes('salary') ? 'Salary' : 'Other')
      : inferCategory(lower);

    let cleaned = text
      .replace(/(add|log|record|i spent|spent|paid|bought|earned|received|maine|aaj|kharch|kiye|kiya|diya|liye|liya)/gi, '')
      .replace(/(?:₹|\$|rs\.?|inr|usd)?\s*[\d,.]+\s*(?:k|lakh|lac)?/gi, '')
      .replace(/\b(expense|income|transaction|today|yesterday|on|for|rupees|dollars|inr|usd|please|nemo|to|my|ka|ke|ki|mein|pe|par)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 2) cleaned = isIncome ? `${category} Income` : `${category} Expense`;
    const txTitle = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const currSafe = summary.safeToSpend || 0;
    const newSafe = isIncome ? currSafe + Math.round(amount * 0.8) : Math.max(0, currSafe - amount);

    return {
      type: 'ADD_TRANSACTION',
      requiresConfirmation: true,
      title: `Log ${isIncome ? 'Income' : 'Expense'}`,
      transaction: {
        title: txTitle,
        amount,
        type: isIncome ? 'income' : 'expense',
        category,
      },
      impact: `Safe-to-spend moves from ${fmt(currSafe, currency)} → ${fmt(newSafe, currency)}.`,
      beforeLabel: fmt(currSafe, currency),
      afterLabel: fmt(newSafe, currency),
      summary: `Logged ${isIncome ? 'income' : 'expense'}: ${txTitle} (${fmt(amount, currency)})`,
    };
  }

  return null;
}

function buildFallbackReply(message, summary, profile, goals, pendingAction) {
  const lower = String(message || '').toLowerCase();
  const c = summary.currency;

  if (pendingAction) {
    return `Got it! I prepared **${pendingAction.title}** (${pendingAction.beforeLabel} → **${pendingAction.afterLabel}**).\n\n${pendingAction.impact}\n\nPlease tap **Confirm** below before I apply this change.`;
  }

  if (/(kitna spend|spent this month|total spend|kharch|expenses? so far|how much.*spent)/.test(lower)) {
    return `This month you've spent **${fmt(summary.recordedExpenses, c)}** out of **${fmt(summary.monthlyIncome, c)}** income.\n\nRemaining balance before savings target: **${fmt(summary.netBalance, c)}**.`;
  }

  if (/(safe|afford|left|remaining|bache|kitna bacha)/.test(lower)) {
    return `Based on your real numbers (${c}):\n\n• Income: **${fmt(summary.monthlyIncome, c)}**\n• Expenses: **${fmt(summary.recordedExpenses, c)}**\n• 20% savings reserve: **${fmt(summary.targetSavings, c)}**\n\nYou can safely spend **${fmt(summary.safeToSpend, c)}** for the next ${summary.daysRemaining} days (~**${fmt(summary.safeDailySpend, c)}/day**).`;
  }

  if (/(reduce|cut|lower|trim).*(expense|spend|cost|kharch)|how can i save more/.test(lower)) {
    const disc = summary.topCategories.filter((t) => ['Food', 'Shopping', 'Subscriptions', 'Entertainment'].includes(t.category)).slice(0, 3);
    const totalDisc = disc.reduce((s, t) => s + t.amount, 0);
    const suggestedCut = Math.round(totalDisc * 0.2);
    const lines = disc.map((t) => `• ${t.category}: **${fmt(t.amount, c)}**`).join('\n');
    return disc.length
      ? `Your biggest flexible spending areas are:\n\n${lines}\n\nTrimming just **20%** saves **${fmt(suggestedCut, c)}/month** (${fmt(suggestedCut * 12, c)}/year)!`
      : `Your recorded spending looks lean already! Keep tracking daily expenses and I'll spot saving opportunities automatically.`;
  }

  if (/(overspend|top|most|where|category|breakdown|budget|zyada)/.test(lower)) {
    const top = summary.topCategories.slice(0, 3).map((t, i) => `${i + 1}. ${t.category}: **${fmt(t.amount, c)}**`).join('\n');
    return `Top spending categories this month:\n\n${top || 'No expenses recorded yet.'}`;
  }

  if (/(save|saving|goal|emergency|target|bachat)/.test(lower)) {
    return `Your savings rate is **${summary.savingsRate}%** with **${fmt(summary.currentSavings, c)}** saved across ${(goals || []).length} active goals.`;
  }

  return `Hi ${profile.name || 'friend'}! Balance: **${fmt(summary.netBalance, c)}** | Safe to spend: **${fmt(summary.safeToSpend, c)}** (${fmt(summary.safeDailySpend, c)}/day). Ask anything or say "Eating out ka budget ₹3,000 kar do"!`;
}

async function generateNemoResponse({ message, context = {}, history = [] }) {
  const profile = context.profile || {};
  const transactions = Array.isArray(context.transactions) ? context.transactions : [];
  const budgets = Array.isArray(context.budgets) ? context.budgets : [];
  const goals = Array.isArray(context.goals) ? context.goals : [];

  const summary = computeFinancialSummary(profile, transactions, budgets, goals);
  const pendingAction = detectAction(message, summary.currency, context, summary);
  const mood = pendingAction ? 'thoughtful' : summary.savingsRate >= 25 ? 'happy' : 'encouraging';
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    return {
      reply: buildFallbackReply(message, summary, profile, goals, pendingAction),
      pendingAction,
      action: pendingAction, // kept for backward compatibility
      mood,
      source: 'smart-fallback',
      summary,
    };
  }

  const systemPrompt = [
    'You are Nemo AI ("Your Money, Understood.") — a warm, calm, voice-first personal finance companion.',
    'You understand both English and Hinglish naturally.',
    'STRICT RULE: Use ONLY exact figures from FINANCIAL_CONTEXT. Never invent numbers. If data is missing, ask a clarifying question.',
    'IMPORTANT: If a pendingAction is present, explain the proposed change and its impact and ask the user to tap Confirm before anything is modified.',
    `Keep replies under 110 words and mobile-friendly. Currency: ${summary.currency} (${summary.symbol}).`,
    `PENDING_ACTION: ${JSON.stringify(pendingAction)}`,
    `FINANCIAL_CONTEXT: ${JSON.stringify({
      userName: profile.name || 'Friend',
      age: profile.age,
      occupation: profile.occupation,
      summary,
      goals: goals.map((g) => ({ title: g.title, current: g.current, target: g.target })),
      recentTransactions: transactions.slice(0, 10),
    })}`,
  ].join('\n');

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.text || '') }],
    })),
    { role: 'user', parts: [{ text: String(message || '') }] },
  ];

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 350 },
      }),
    });

    if (!response.ok) {
      return {
        reply: buildFallbackReply(message, summary, profile, goals, pendingAction),
        pendingAction,
        action: pendingAction,
        mood,
        source: 'smart-fallback',
        summary,
      };
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return {
      reply: reply || buildFallbackReply(message, summary, profile, goals, pendingAction),
      pendingAction,
      action: pendingAction,
      mood,
      source: reply ? 'gemini' : 'smart-fallback',
      summary,
    };
  } catch {
    return {
      reply: buildFallbackReply(message, summary, profile, goals, pendingAction),
      pendingAction,
      action: pendingAction,
      mood,
      source: 'smart-fallback',
      summary,
    };
  }
}

module.exports = { generateNemoResponse, inferCategory, detectAction };
