/**
 * Client-side financial calculation engine (mirrors backend/services/financeEngine.js).
 * Strictly deterministic math — Nemo never invents numbers.
 */
export function computeFinancialSummary(profile = {}, transactions = [], budgets = [], goals = []) {
  const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const currency = profile.currency === 'USD' ? 'USD' : 'INR';
  const recordedIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + safeNum(t.amount), 0);

  const recordedExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + safeNum(t.amount), 0);

  const monthlyIncome = Math.max(safeNum(profile.monthlyIncome), recordedIncome);
  const fixedExpenses = safeNum(profile.fixedExpenses);
  const totalDebt = safeNum(profile.totalDebt);
  const currentSavings = safeNum(profile.currentSavings);

  const categorySpend = {};
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    const cat = tx.category || 'Other';
    categorySpend[cat] = (categorySpend[cat] || 0) + safeNum(tx.amount);
  }

  const totalBudgetLimit = budgets.reduce((sum, b) => sum + safeNum(b.limit), 0);
  const effectiveBudget = totalBudgetLimit > 0 ? totalBudgetLimit : Math.max(monthlyIncome - fixedExpenses, 0);

  const netBalance = monthlyIncome - recordedExpenses;
  const targetSavings = Math.round(monthlyIncome * 0.2);
  const safeToSpend = Math.max(0, Math.round(monthlyIncome - recordedExpenses - targetSavings));

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);
  const safeDailySpend = Math.round(safeToSpend / daysRemaining);

  const savingsRate = monthlyIncome > 0
    ? Math.max(0, Math.round(((monthlyIncome - recordedExpenses) / monthlyIncome) * 100))
    : 0;

  const debtToIncome = monthlyIncome > 0
    ? Math.round((totalDebt / monthlyIncome) * 100)
    : 0;

  const budgetStatuses = budgets.map((b) => {
    const spent = Math.round(categorySpend[b.category] || 0);
    const limit = safeNum(b.limit);
    const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    return {
      ...b,
      spent,
      limit,
      remaining: Math.max(0, limit - spent),
      percent,
      status: percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'good',
    };
  });

  const topCategories = Object.entries(categorySpend)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      share: recordedExpenses > 0 ? Math.round((amount / recordedExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const totalGoalTarget = goals.reduce((s, g) => s + safeNum(g.target), 0);
  const totalGoalCurrent = goals.reduce((s, g) => s + safeNum(g.current), 0);
  const goalsProgress = totalGoalTarget > 0 ? Math.min(100, Math.round((totalGoalCurrent / totalGoalTarget) * 100)) : 0;

  // Week-over-week comparison strictly from real recorded timestamps
  const MS_DAY = 86400000;
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const thisWeekByCat = {};
  const lastWeekByCat = {};

  for (const tx of transactions) {
    if (tx.type !== 'expense' || !tx.date) continue;
    const txTime = new Date(tx.date).getTime();
    if (Number.isNaN(txTime)) continue;
    const daysAgo = Math.floor((todayMs - txTime) / MS_DAY);
    const cat = tx.category || 'Other';
    if (daysAgo >= 0 && daysAgo < 7) {
      thisWeekByCat[cat] = (thisWeekByCat[cat] || 0) + safeNum(tx.amount);
    } else if (daysAgo >= 7 && daysAgo < 14) {
      lastWeekByCat[cat] = (lastWeekByCat[cat] || 0) + safeNum(tx.amount);
    }
  }

  const weeklyComparisons = [];
  const allCats = new Set([...Object.keys(thisWeekByCat), ...Object.keys(lastWeekByCat)]);
  for (const cat of allCats) {
    const curr = Math.round(thisWeekByCat[cat] || 0);
    const prev = Math.round(lastWeekByCat[cat] || 0);
    if (curr === 0 && prev === 0) continue;
    weeklyComparisons.push({
      category: cat,
      thisWeek: curr,
      lastWeek: prev,
      delta: curr - prev, // negative means saved more this week!
    });
  }
  weeklyComparisons.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const overBudgetCount = budgetStatuses.filter((b) => b.status === 'over').length;
  const warningBudgetCount = budgetStatuses.filter((b) => b.status === 'warning').length;

  const savingsPoints = Math.round(Math.min(25, savingsRate * 0.7));
  const debtPoints = debtToIncome < 30 ? 15 : debtToIncome < 60 ? 5 : -10;
  const budgetPoints = overBudgetCount > 0 ? -8 : 8;
  const healthScore = Math.max(25, Math.min(98, Math.round(50 + savingsPoints + debtPoints + budgetPoints)));
  const runwayBase = fixedExpenses > 0 ? fixedExpenses : recordedExpenses;
  const runwayMonths = runwayBase > 0 ? Number((currentSavings / runwayBase).toFixed(1)) : 0;

  const healthBreakdown = [
    {
      key: 'savings',
      label: 'Savings Rate',
      value: `${savingsRate}%`,
      points: savingsPoints,
      status: savingsRate >= 25 ? 'good' : savingsRate >= 10 ? 'warning' : 'over',
      tip: savingsRate >= 25 ? 'Strong cushion above 20% target' : 'Aim to keep 20%+ of monthly income',
    },
    {
      key: 'debt',
      label: 'Debt-to-Income',
      value: `${debtToIncome}%`,
      points: debtPoints,
      status: debtToIncome < 30 ? 'good' : debtToIncome < 60 ? 'warning' : 'over',
      tip: debtToIncome < 30 ? 'Healthy, manageable debt ratio' : 'Prioritize paying down high-interest debt',
    },
    {
      key: 'budgets',
      label: 'Budget Discipline',
      value: overBudgetCount === 0 ? 'All on track' : `${overBudgetCount} over limit`,
      points: budgetPoints,
      status: overBudgetCount === 0 ? 'good' : 'over',
      tip: overBudgetCount === 0 ? 'Every category stayed within budget' : 'Ask Nemo to rebalance over-limit categories',
    },
  ];

  // Mascot mood derived strictly from actual financial health
  let nemoMood = 'thoughtful';
  if (overBudgetCount > 0 || warningBudgetCount > 0) {
    nemoMood = 'encouraging';
  } else if (savingsRate >= 25 || goalsProgress >= 60) {
    nemoMood = 'happy';
  }

  return {
    currency,
    monthlyIncome: Math.round(monthlyIncome),
    recordedIncome: Math.round(recordedIncome),
    recordedExpenses: Math.round(recordedExpenses),
    fixedExpenses: Math.round(fixedExpenses),
    totalDebt: Math.round(totalDebt),
    currentSavings: Math.round(currentSavings),
    netBalance: Math.round(netBalance),
    effectiveBudget: Math.round(effectiveBudget),
    targetSavings,
    safeToSpend,
    daysRemaining,
    safeDailySpend,
    savingsRate,
    debtToIncome,
    budgetStatuses,
    topCategories,
    weeklyComparisons,
    totalGoalTarget: Math.round(totalGoalTarget),
    totalGoalCurrent: Math.round(totalGoalCurrent),
    goalsProgress,
    healthScore,
    healthBreakdown,
    runwayMonths,
    nemoMood,
  };
}

/**
 * Generates real data-backed Daily Money Pulse comparisons.
 * Never fabricates numbers — returns null if there isn't enough real history.
 */
export function buildDailyMoneyPulse(summary, formatMoney) {
  const bestSaving = summary.weeklyComparisons.find((w) => w.lastWeek > 0 && w.delta < 0);
  if (bestSaving) {
    return {
      tone: 'good',
      icon: 'trending-down',
      kicker: 'DAILY MONEY PULSE',
      title: `You spent ${formatMoney(Math.abs(bestSaving.delta))} less on ${bestSaving.category}`,
      body: `${formatMoney(bestSaving.thisWeek)} this week vs ${formatMoney(bestSaving.lastWeek)} last week — nice discipline!`,
    };
  }
  const rise = summary.weeklyComparisons.find((w) => w.delta > 0 && w.lastWeek > 0);
  if (rise) {
    return {
      tone: 'warning',
      icon: 'trending-up',
      kicker: 'SPENDING PATTERN ALERT',
      title: `${rise.category} rose by ${formatMoney(rise.delta)} this week`,
      body: `You logged ${formatMoney(rise.thisWeek)} this week compared with ${formatMoney(rise.lastWeek)} last week. Want to trim the budget together?`,
    };
  }
  if (summary.recordedExpenses > 0) {
    const top = summary.topCategories[0];
    return {
      tone: 'info',
      icon: 'pulse',
      kicker: 'DAILY MONEY PULSE',
      title: `${top?.category || 'Spending'} leads at ${top?.share || 0}% of outflow`,
      body: `Total recorded expenses: ${formatMoney(summary.recordedExpenses)}. Safe daily limit is ${formatMoney(summary.safeDailySpend)}/day.`,
    };
  }
  return null;
}

/**
 * Generates a proactive Spending Pattern Alert / coaching insight from live math.
 */
export function buildTopInsight(summary, formatMoney) {
  const overBudget = summary.budgetStatuses.find((b) => b.status === 'over');
  if (overBudget) {
    return {
      tone: 'warning',
      title: `${overBudget.category} limit crossed`,
      body: `${formatMoney(overBudget.spent)} spent against ${formatMoney(overBudget.limit)}. Ask Nemo to rebalance your budget safely.`,
    };
  }
  const nearLimit = summary.budgetStatuses.find((b) => b.status === 'warning');
  if (nearLimit) {
    return {
      tone: 'warning',
      title: `${nearLimit.category} is at ${nearLimit.percent}%`,
      body: `Only ${formatMoney(nearLimit.remaining)} left for ${nearLimit.category}. I'll help pace it calmly.`,
    };
  }
  if (summary.savingsRate >= 25) {
    return {
      tone: 'good',
      title: `Healthy ${summary.savingsRate}% savings rate`,
      body: `You can safely spend ${formatMoney(summary.safeDailySpend)}/day for the next ${summary.daysRemaining} days while saving 20%+.`,
    };
  }
  return {
    tone: 'info',
    title: `Safe daily spend: ${formatMoney(summary.safeDailySpend)}`,
    body: `${formatMoney(summary.safeToSpend)} available over ${summary.daysRemaining} days after reserving ${formatMoney(summary.targetSavings)} for savings.`,
  };
}

/**
 * Natural English/Hinglish parser for voice-first onboarding questions.
 */
export function parseOnboardingAnswer(fieldKey, rawText = '') {
  const text = String(rawText || '').trim();
  const lower = text.toLowerCase();

  if (fieldKey === 'name') {
    const m = text.match(/(?:name is|mera naam|i am|i'm|call me)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
    return m ? m[1].trim() : text.replace(/[.,!?]+$/, '').trim();
  }
  if (fieldKey === 'age') {
    const m = text.match(/(\d{2})/);
    return m ? m[1] : text;
  }
  if (fieldKey === 'employment') {
    if (/student|padh|college|study/.test(lower)) return 'Student';
    if (/freelanc|self|business|founder|entrepreneur/.test(lower)) return 'Self-Employed';
    if (/salar|job|employ|work/.test(lower)) return 'Salaried';
    return text;
  }
  if (fieldKey === 'occupation') {
    const m = text.match(/(?:as a|am a|work as|mein)\s+([a-zA-Z\s]{2,28})/i);
    return (m ? m[1] : text).replace(/[.,!?]+$/, '').trim();
  }
  if (['monthlyIncome', 'fixedExpenses', 'totalDebt', 'currentSavings'].includes(fieldKey)) {
    const parsed = parseAmountFromText(text);
    return parsed !== null ? String(Math.round(parsed)) : '';
  }
  return text;
}

export function parseAmountFromText(text = '') {
  const lower = String(text || '').toLowerCase();
  if (/(none|zero|no debt|kuch nahi|nahi hai|\b0\b)/.test(lower) && !/\d{2,}/.test(lower)) {
    return 0;
  }
  // Support "20k", "1.5 lakh", "75,000", "₹450"
  const lakhMatch = lower.match(/([\d.]+)\s*(?:lakh|lac|l\b)/);
  if (lakhMatch) return Number(lakhMatch[1]) * 100000;
  const kMatch = lower.match(/([\d.]+)\s*k\b/);
  if (kMatch) return Number(kMatch[1]) * 1000;
  const numMatch = lower.match(/(?:₹|\$|rs\.?|inr|usd)?\s*([\d,]+(?:\.\d{1,2})?)/);
  if (numMatch) {
    const val = Number(numMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

/**
 * Deterministic "Can I Afford This?" impulse-buy evaluator.
 * Calculates exact post-purchase safe-to-spend, daily allowance impact,
 * and how many days it offsets the user's primary savings goal.
 */
export function evaluateAffordability(rawAmount, summary = {}, primaryGoal = null) {
  const amount = Math.max(0, Number(rawAmount) || 0);
  const safe = Math.max(0, Number(summary.safeToSpend) || 0);
  const days = Math.max(1, Number(summary.daysRemaining) || 1);
  const dailyBefore = Math.round(safe / days);
  const safeAfter = Math.max(0, safe - amount);
  const dailyAfter = Math.round(safeAfter / days);
  const shareOfSafe = safe > 0 ? Math.round((amount / safe) * 100) : amount > 0 ? 999 : 0;

  const monthlySave = Math.max(1, Number(summary.targetSavings) || Math.round((summary.monthlyIncome || 0) * 0.2) || 5000);
  const goalDelayDays = Math.round((amount / monthlySave) * 30);

  let verdict = 'yes'; // 'yes' | 'caution' | 'wait'
  let label = 'Go for it';
  if (amount <= 0) {
    verdict = 'idle';
    label = 'Enter a price';
  } else if (amount > safe || shareOfSafe > 65) {
    verdict = 'wait';
    label = 'Better to wait';
  } else if (shareOfSafe > 25) {
    verdict = 'caution';
    label = 'Think twice';
  }

  return {
    amount,
    safeBefore: safe,
    safeAfter,
    dailyBefore,
    dailyAfter,
    shareOfSafe,
    goalDelayDays,
    goalTitle: primaryGoal?.title || null,
    verdict,
    label,
  };
}

/**
 * Legacy multi-field quick parser (still used if user pastes a full sentence at once).
 */
export function parseVoiceOnboarding(text = '') {
  const lower = String(text || '').toLowerCase();
  const pickNumber = (patterns) => {
    for (const pat of patterns) {
      const m = lower.match(pat);
      if (m && m[1]) {
        const cleaned = Number(m[1].replace(/,/g, ''));
        if (Number.isFinite(cleaned) && cleaned > 0) return String(Math.round(cleaned));
      }
    }
    return null;
  };

  const nameMatch = String(text || '').match(/(?:name is|mera naam|i am|i'm)\s+([a-zA-Z]{2,20})/i);
  const income = pickNumber([/(?:earn|income|salary|make|kamata|kamati)\s*(?:is|of|around|hai)?\s*(?:₹|\$|rs\.?)?\s*([\d,]+)/i]);
  const expenses = pickNumber([/(?:expenses?|spend|rent|bills?|kharch)\s*(?:is|are|of|around|hai)?\s*(?:₹|\$|rs\.?)?\s*([\d,]+)/i]);
  const debt = pickNumber([/(?:debt|loan|credit card|emi|karz)\s*(?:is|of|around|hai)?\s*(?:₹|\$|rs\.?)?\s*([\d,]+)/i]);
  const savings = pickNumber([/(?:savings?|saved|balance|bachat)\s*(?:is|are|of|around|hai)?\s*(?:₹|\$|rs\.?)?\s*([\d,]+)/i]);

  const result = {};
  if (nameMatch) result.name = nameMatch[1];
  if (income) result.monthlyIncome = income;
  if (expenses) result.fixedExpenses = expenses;
  if (debt) result.totalDebt = debt;
  if (savings) result.currentSavings = savings;
  if (/usd|dollar|\$/.test(lower)) result.currency = 'USD';
  if (/inr|rupee|₹/.test(lower)) result.currency = 'INR';
  return result;
}
