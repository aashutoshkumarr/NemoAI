/**
 * Single source of truth for financial calculations on the backend.
 * Mirrors src/services/financeService.js so local and backend math always agree.
 */
function computeFinancialSummary(profile = {}, transactions = [], budgets = [], goals = []) {
  const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const currency = profile.currency === 'USD' ? 'USD' : 'INR';
  const symbol = currency === 'USD' ? '$' : '₹';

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

  // Remaining monthly cash flow = income - recorded expenses
  const netBalance = monthlyIncome - recordedExpenses;
  // Safe-to-spend respects a healthy 20% savings target when positive income exists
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
      category: b.category,
      spent,
      limit,
      remaining: Math.max(0, limit - spent),
      percent,
      status: percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'good',
    };
  });

  const topCategories = Object.entries(categorySpend)
    .map(([category, amount]) => ({ category, amount: Math.round(amount) }))
    .sort((a, b) => b.amount - a.amount);

  const totalGoalTarget = goals.reduce((s, g) => s + safeNum(g.target), 0);
  const totalGoalCurrent = goals.reduce((s, g) => s + safeNum(g.current), 0);

  return {
    currency,
    symbol,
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
    totalGoalTarget: Math.round(totalGoalTarget),
    totalGoalCurrent: Math.round(totalGoalCurrent),
  };
}

function fmt(amount, currency = 'INR') {
  const sym = currency === 'USD' ? '$' : '₹';
  const locale = currency === 'USD' ? 'en-US' : 'en-IN';
  return `${sym}${Math.round(Number(amount) || 0).toLocaleString(locale)}`;
}

module.exports = { computeFinancialSummary, fmt };
