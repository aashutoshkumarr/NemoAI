import { formatCurrency } from '../utils/currency';
import { computeFinancialSummary, parseAmountFromText } from './financeService';

const DEFAULT_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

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
  if (/(stock|mutual|sip|invest|gold|fd)/.test(lower)) return 'Investment';
  return 'Other';
}

/**
 * Looks at recent conversation turns to resolve follow-ups like
 * "Set that budget to 1000" or "Reduce it to 3000" after discussing a category.
 */
function resolveFollowUpCategory(history = []) {
  const recent = (Array.isArray(history) ? history : []).slice(-4).reverse();
  for (const msg of recent) {
    const inferred = inferCategory(String(msg.text || ''));
    if (inferred !== 'Other') return inferred;
  }
  return 'Other';
}

/**
 * Detects actionable user intents in English & Hinglish and builds a
 * CONFIRMATION-REQUIRED Action Proposal (never silently mutates user data!).
 */
function detectProposedAction(message, context, summary, history = []) {
  const text = String(message || '').trim();
  const lower = text.toLowerCase();
  const c = summary.currency;
  const amount = parseAmountFromText(text);
  const budgets = context.budgets || [];
  const profile = context.profile || {};

  // 1. "Eating out ka budget ₹3,000 kar do" / "Reduce my shopping budget to ₹4,000" / "Lower that to ₹1,000"
  const isBudgetCommand =
    (/(budget|limit)/.test(lower) || /\b(that|it|this)\b/.test(lower)) &&
    /(set|update|change|reduce|lower|increase|make|kar do|kardo|rakh do|krdo)/.test(lower) &&
    amount > 0;
  if (isBudgetCommand) {
    let category = inferCategory(lower);
    if (category === 'Other') {
      category = resolveFollowUpCategory(history);
    }
    const existing = budgets.find((b) => b.category.toLowerCase() === category.toLowerCase());
    const oldLimit = existing ? Number(existing.limit) : 0;
    const diff = oldLimit - amount;
    const impact =
      oldLimit > 0
        ? diff > 0
          ? `Frees up ${formatCurrency(diff, c)}/month from ${category} toward your savings.`
          : `Increases your ${category} cap by ${formatCurrency(Math.abs(diff), c)}/month.`
        : `Creates a new monthly cap of ${formatCurrency(amount, c)} for ${category}.`;

    return {
      type: 'UPDATE_BUDGET',
      requiresConfirmation: true,
      title: `Set ${category} Budget`,
      category,
      limit: amount,
      oldLimit,
      impact,
      beforeLabel: oldLimit > 0 ? formatCurrency(oldLimit, c) : 'Not set',
      afterLabel: formatCurrency(amount, c),
      summary: `Updated ${category} budget to ${formatCurrency(amount, c)}`,
    };
  }

  // 2. "Nemo, meri salary aaj receive hui hai" (even without saying the number!)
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
        impact: `Adds +${formatCurrency(salaryAmt, c)} to your monthly inflow and updates your safe-to-spend plan.`,
        beforeLabel: formatCurrency(summary.recordedIncome, c),
        afterLabel: formatCurrency(summary.recordedIncome + salaryAmt, c),
        summary: `Logged salary credit (${formatCurrency(salaryAmt, c)})`,
      };
    }
  }

  // 3. "Mujhe ₹20,000 save karne hain" / "Set goal 50000 for laptop"
  if ((/(goal|target|plan)/.test(lower) || /save karne|bachane hain|want to save|help me save/.test(lower)) && amount > 0) {
    const forMatch = text.match(/for\s+([a-zA-Z0-9\s]{2,28})/i);
    const title = forMatch
      ? forMatch[1].trim().replace(/[.,!?]+$/, '').replace(/^./, (ch) => ch.toUpperCase())
      : `Save ${formatCurrency(amount, c)}`;
    const monthly = Math.round(amount / 4);
    const threeMonth = Math.round(amount / 3);
    return {
      type: 'ADD_GOAL',
      requiresConfirmation: true,
      title: `Create Savings Goal`,
      goalTitle: title,
      target: amount,
      deadline: 'Apr 2027',
      impact: `Realistic plan: save ${formatCurrency(threeMonth, c)}/mo for 3 months, or ${formatCurrency(monthly, c)}/mo for 4 months.`,
      beforeLabel: `${(context.goals || []).length} active goals`,
      afterLabel: `${title} (${formatCurrency(amount, c)})`,
      summary: `Created goal "${title}" (${formatCurrency(amount, c)})`,
    };
  }

  // 4. Update monthly income
  if (/(update|set|change|kar do).*(income|salary)|my (income|salary) is/.test(lower) && amount > 0) {
    const newTarget = Math.round(amount * 0.2);
    return {
      type: 'UPDATE_INCOME',
      requiresConfirmation: true,
      title: 'Update Monthly Income',
      amount,
      impact: `Recalculates your 20% savings target to ${formatCurrency(newTarget, c)}/month.`,
      beforeLabel: formatCurrency(profile.monthlyIncome || 0, c),
      afterLabel: formatCurrency(amount, c),
      summary: `Updated monthly income to ${formatCurrency(amount, c)}`,
    };
  }

  // 5. Add expense / income transaction (English & Hinglish)
  if (/(add|log|record|spent|paid|bought|earned|received|kharch|diya|liye|liya)/.test(lower) && amount > 0) {
    const isIncome = /(earned|received|salary|freelance|income|bonus|refund|mila|mili|aa gaya)/.test(lower);
    const category = isIncome
      ? lower.includes('freelance') ? 'Freelance' : lower.includes('salary') ? 'Salary' : 'Other'
      : inferCategory(lower);

    let cleaned = text
      .replace(/(add|log|record|i spent|spent|paid|bought|earned|received|maine|aaj|kharch|kiye|kiya|diya|liye|liya)/gi, '')
      .replace(/(?:₹|\$|rs\.?|inr|usd)?\s*[\d,.]+\s*(?:k|lakh|lac)?/gi, '')
      .replace(/\b(expense|income|transaction|today|yesterday|on|for|rupees|dollars|inr|usd|please|nemo|to|my|ka|ke|ki|mein|pe|par)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 2) {
      cleaned = isIncome ? `${category} Income` : `${category} Expense`;
    }
    const txTitle = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    const newSafe = isIncome
      ? summary.safeToSpend + Math.round(amount * 0.8)
      : Math.max(0, summary.safeToSpend - amount);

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
      impact: `Safe-to-spend moves from ${formatCurrency(summary.safeToSpend, c)} → ${formatCurrency(newSafe, c)}.`,
      beforeLabel: formatCurrency(summary.safeToSpend, c),
      afterLabel: formatCurrency(newSafe, c),
      summary: `Logged ${isIncome ? 'income' : 'expense'}: ${txTitle} (${formatCurrency(amount, c)})`,
    };
  }

  return null;
}

function buildLocalReply(message, context, history = []) {
  const { profile = {}, transactions = [], budgets = [], goals = [] } = context;
  const summary = computeFinancialSummary(profile, transactions, budgets, goals);
  const c = summary.currency;
  const pendingAction = detectProposedAction(message, context, summary, history);
  const lower = String(message || '').toLowerCase();

  if (pendingAction) {
    let reply = '';
    if (pendingAction.type === 'UPDATE_BUDGET') {
      reply = `Great move! I can update your **${pendingAction.category}** budget to **${pendingAction.afterLabel}**.\n\n${pendingAction.impact}\n\nPlease tap **Confirm** below before I apply this change.`;
    } else if (pendingAction.type === 'ADD_TRANSACTION') {
      const tx = pendingAction.transaction;
      reply = `Got it! I prepared this ${tx.type === 'income' ? 'income' : 'expense'} entry: **${tx.title}** (**${formatCurrency(tx.amount, c)}**) under ${tx.category}.\n\n${pendingAction.impact}\n\nTap **Confirm** to save it to your live ledger.`;
    } else if (pendingAction.type === 'ADD_GOAL') {
      reply = `Love that target! Let's plan **${pendingAction.goalTitle}** (${formatCurrency(pendingAction.target, c)}).\n\nWith your current safe-to-spend of **${formatCurrency(summary.safeToSpend, c)}**, ${pendingAction.impact}\n\nTap **Confirm** to add this goal to Plans.`;
    } else {
      reply = `I'm ready to apply **${pendingAction.title}**: ${pendingAction.beforeLabel} → **${pendingAction.afterLabel}**.\n\n${pendingAction.impact}\n\nPlease confirm below.`;
    }
    return {
      reply,
      pendingAction,
      mood: 'thoughtful',
      source: 'local-engine',
    };
  }

  // Ask for clarification when financial profile is empty
  if (summary.monthlyIncome <= 0 && !/(add|set|update)/.test(lower)) {
    return {
      reply: `I don't have your monthly income yet, so I won't guess your numbers!\n\nTell me your income (e.g. *"My income is 75000"*) or update it inside **Profile**, and I'll calculate exact safe-to-spend and savings targets for you.`,
      pendingAction: null,
      mood: 'thoughtful',
      source: 'local-engine',
    };
  }

  // "How much am I spending on subscriptions?"
  if (/(subscription|recurring|netflix|spotify|ott|membership)/.test(lower)) {
    const subs = transactions.filter(
      (t) => t.type === 'expense' && (t.category === 'Subscriptions' || /netflix|spotify|prime|youtube|icloud/i.test(t.title || ''))
    );
    const total = subs.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const lines = subs.map((s) => `• ${s.title}: **${formatCurrency(s.amount, c)}**`).join('\n');
    return {
      reply: subs.length
        ? `You have **${subs.length} recurring subscription${subs.length > 1 ? 's' : ''}** totaling **${formatCurrency(total, c)}/month** (${formatCurrency(total * 12, c)}/year):\n\n${lines}\n\nWant me to set a tighter monthly Subscriptions budget?`
        : `I don't see any recurring subscriptions recorded yet. Add them under **Activity → Subscriptions** and I'll track them for you!`,
      pendingAction: null,
      mood: subs.length >= 3 ? 'encouraging' : 'thoughtful',
      source: 'local-engine',
    };
  }

  // "Am I spending more than I earn?"
  if (/(more than i earn|overspending my income|deficit|living beyond|negative balance)/.test(lower)) {
    const diff = summary.monthlyIncome - summary.recordedExpenses;
    return {
      reply: diff >= 0
        ? `No — you're in the **positive**! You've earned **${formatCurrency(summary.monthlyIncome, c)}** and spent **${formatCurrency(summary.recordedExpenses, c)}**, leaving **${formatCurrency(diff, c)}** (**${summary.savingsRate}%** savings rate).`
        : `Heads up — right now recorded expenses (**${formatCurrency(summary.recordedExpenses, c)}**) exceed income (**${formatCurrency(summary.monthlyIncome, c)}**) by **${formatCurrency(Math.abs(diff), c)}**.\n\nLet's review your top category (**${summary.topCategories[0]?.category || 'Bills'}**) together to get back on track.`,
      pendingAction: null,
      mood: diff >= 0 ? 'happy' : 'encouraging',
      source: 'local-engine',
    };
  }

  // "What are my biggest financial commitments?"
  if (/(commitment|biggest bill|fixed expense|emi|repayment|obligation)/.test(lower)) {
    const debtLine = profile.monthlyDebtRepayment ? `\n• Monthly debt repayment: **${formatCurrency(profile.monthlyDebtRepayment, c)}**` : '';
    const commitText = profile.commitments ? `\n• Noted commitments: **${profile.commitments}**` : '';
    return {
      reply: `Your biggest financial commitments right now:\n\n• Largest category: **${summary.topCategories[0]?.category || 'Bills'}** (${formatCurrency(summary.topCategories[0]?.amount || summary.fixedExpenses, c)})\n• Fixed monthly estimate: **${formatCurrency(summary.fixedExpenses, c)}**${debtLine}${commitText}`,
      pendingAction: null,
      mood: 'thoughtful',
      source: 'local-engine',
    };
  }

  // "How much should I save from my paycheck?"
  if (/(should i save|from my paycheck|how much.*save|50\/30\/20|allocate)/.test(lower)) {
    const needs = Math.round(summary.monthlyIncome * 0.5);
    const wants = Math.round(summary.monthlyIncome * 0.3);
    const save20 = Math.round(summary.monthlyIncome * 0.2);
    return {
      reply: `Using the **50 / 30 / 20 rule** on your **${formatCurrency(summary.monthlyIncome, c)}** income:\n\n• **50% Needs** (rent, bills, groceries): **${formatCurrency(needs, c)}**\n• **30% Wants** (dining, shopping, fun): **${formatCurrency(wants, c)}**\n• **20% Savings** (goals & emergency): **${formatCurrency(save20, c)}**\n\nRight now your recorded savings rate is **${summary.savingsRate}%**!`,
      pendingAction: null,
      mood: 'happy',
      source: 'local-engine',
    };
  }

  // "How can I reduce my monthly expenses?"
  if (/(reduce|cut|lower|trim).*(expense|spend|cost|kharch)|how can i save more/.test(lower)) {
    const disc = summary.topCategories
      .filter((t) => ['Food', 'Shopping', 'Subscriptions', 'Entertainment'].includes(t.category))
      .slice(0, 3);
    const totalDisc = disc.reduce((s, t) => s + t.amount, 0);
    const suggestedCut = Math.round(totalDisc * 0.2);
    const lines = disc.map((t) => `• ${t.category}: **${formatCurrency(t.amount, c)}**`).join('\n');
    return {
      reply: disc.length
        ? `Your biggest flexible spending areas are:\n\n${lines}\n\nTrimming just **20%** saves **${formatCurrency(suggestedCut, c)}/month** (${formatCurrency(suggestedCut * 12, c)}/year).\n\nWant to start? Say *"Reduce my ${disc[0].category.toLowerCase()} budget to ${Math.round(disc[0].amount * 0.85)}"*!`
        : `Your recorded spending looks lean already! Keep logging daily entries and I'll spot savings opportunities automatically.`,
      pendingAction: null,
      mood: 'encouraging',
      source: 'local-engine',
    };
  }

  // "Is month main kitna spend kar chuka hoon?" / "How much have I spent?"
  if (/(kitna spend|spent this month|total spend|kharch|expenses? so far|how much.*spent)/.test(lower)) {
    const top = summary.topCategories.slice(0, 3)
      .map((t) => `• ${t.category}: **${formatCurrency(t.amount, c)}** (${t.share}%)`)
      .join('\n');
    return {
      reply: `This month you have spent **${formatCurrency(summary.recordedExpenses, c)}** out of **${formatCurrency(summary.monthlyIncome, c)}** income.\n\n${top || 'No expenses recorded yet.'}\n\nYou still have **${formatCurrency(summary.netBalance, c)}** left before savings reserve.`,
      pendingAction: null,
      mood: summary.savingsRate >= 25 ? 'happy' : 'encouraging',
      source: 'local-engine',
    };
  }

  if (/(safe|afford|left|remaining|bache|kitna bacha)/.test(lower)) {
    return {
      reply: `Based on your real figures (${c}):\n\n• Income: **${formatCurrency(summary.monthlyIncome, c)}**\n• Expenses: **${formatCurrency(summary.recordedExpenses, c)}**\n• 20% savings reserve: **${formatCurrency(summary.targetSavings, c)}**\n\nYou can safely spend **${formatCurrency(summary.safeToSpend, c)}** over the next ${summary.daysRemaining} days (~**${formatCurrency(summary.safeDailySpend, c)}/day**).`,
      pendingAction: null,
      mood: 'happy',
      source: 'local-engine',
    };
  }

  if (/(overspend|top|most|where|category|breakdown|budget|zyada)/.test(lower)) {
    const top = summary.topCategories.slice(0, 3);
    const alerts = summary.budgetStatuses.filter((b) => b.status === 'over' || b.status === 'warning');
    const topList = top.map((t, idx) => `${idx + 1}. ${t.category}: **${formatCurrency(t.amount, c)}** (${t.share}%)`).join('\n');
    const alertLine = alerts.length
      ? `\n\nHeads up: ${alerts.map((b) => `${b.category} is at ${b.percent}%`).join(', ')}. Say "Reduce my ${alerts[0].category.toLowerCase()} budget to ..." to adjust it!`
      : '\n\nEvery budget category is currently on track!';
    return {
      reply: `Here's where your money is going:\n\n${topList || 'No expenses yet.'}${alertLine}`,
      pendingAction: null,
      mood: alerts.length ? 'encouraging' : 'happy',
      source: 'local-engine',
    };
  }

  if (/(save|saving|goal|emergency|target|bachat)/.test(lower)) {
    const goalLines = goals.slice(0, 3).map((g) => {
      const pct = g.target > 0 ? Math.round((g.current / g.target) * 100) : 0;
      return `• ${g.title}: **${formatCurrency(g.current, c)}** / ${formatCurrency(g.target, c)} (${pct}%)`;
    }).join('\n');
    return {
      reply: `Your savings rate is **${summary.savingsRate}%** with **${formatCurrency(summary.currentSavings, c)}** saved.\n\n${goalLines || 'No goals yet — say "Mujhe ₹20,000 save karne hain"!'}\n\nWant me to create a realistic savings plan? Just tell me your target amount.`,
      pendingAction: null,
      mood: 'happy',
      source: 'local-engine',
    };
  }

  if (/(debt|loan|credit|emi|karz)/.test(lower)) {
    return {
      reply: `Your recorded debt is **${formatCurrency(summary.totalDebt, c)}** (${summary.debtToIncome}% of monthly income).\n\n${summary.debtToIncome > 40 ? 'Let’s prioritize clearing high-interest balances step by step.' : 'Your debt load looks manageable! Keep paying on time.'}`,
      pendingAction: null,
      mood: summary.debtToIncome > 40 ? 'encouraging' : 'thoughtful',
      source: 'local-engine',
    };
  }

  return {
    reply: `Hi ${profile.name || 'friend'}! Here's your live snapshot:\n\n• Balance: **${formatCurrency(summary.netBalance, c)}**\n• Safe to spend: **${formatCurrency(summary.safeToSpend, c)}** (${formatCurrency(summary.safeDailySpend, c)}/day)\n• Savings rate: **${summary.savingsRate}%**\n\nTry:\n• *"Is month main kitna spend kar chuka hoon?"*\n• *"Eating out ka budget ₹3,000 kar do"*\n• *"Nemo, meri salary aaj receive hui hai"*`,
    pendingAction: null,
    mood: 'thoughtful',
    source: 'local-engine',
  };
}

export async function askNemoAI({ message, context, history, backendUrl }) {
  const base = (backendUrl || DEFAULT_BACKEND_URL || '').trim().replace(/\/+$/, '');
  const localResult = buildLocalReply(message, context, history);

  if (base) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(`${base}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context, history }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        return {
          reply: data.reply || localResult.reply,
          pendingAction: data.pendingAction || localResult.pendingAction || null,
          mood: data.mood || localResult.mood || 'thoughtful',
          source: data.source || 'gemini',
        };
      }
    } catch (err) {
      console.warn('Backend unreachable, using local grounded AI engine:', err.message);
    }
  }

  return localResult;
}

export async function checkBackendHealth(backendUrl) {
  const base = (backendUrl || DEFAULT_BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (!base) return { ok: false, message: 'No backend URL configured. Using local grounded engine.' };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${base}/api/health`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return { ok: false, message: `Server responded with ${res.status}` };
    const data = await res.json();
    return { ok: true, message: `Connected (${data.aiMode || 'backend'})`, data };
  } catch (err) {
    return { ok: false, message: `Could not reach ${base}: ${err.message}` };
  }
}
