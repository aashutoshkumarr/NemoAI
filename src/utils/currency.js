export const CURRENCIES = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
  },
};

/**
 * Formats a number in INR (with Indian lakh/crore grouping) or USD.
 */
export function formatCurrency(amount, currencyCode = 'INR', options = {}) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  const currency = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const abs = Math.abs(safe);
  const showDecimals = options.decimals ?? (abs % 1 !== 0 && abs < 1000);
  const sign = safe < 0 ? '-' : options.showPlus && safe > 0 ? '+' : '';

  try {
    const formatted = abs.toLocaleString(currency.locale, {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    });
    return `${sign}${currency.symbol}${formatted}`;
  } catch {
    return `${sign}${currency.symbol}${Math.round(abs)}`;
  }
}

export function formatCompactCurrency(amount, currencyCode = 'INR') {
  const num = Number(amount) || 0;
  const currency = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (currencyCode === 'INR') {
    if (abs >= 10000000) return `${sign}${currency.symbol}${(abs / 10000000).toFixed(1)}Cr`;
    if (abs >= 100000) return `${sign}${currency.symbol}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${currency.symbol}${(abs / 1000).toFixed(1)}k`;
  } else {
    if (abs >= 1000000) return `${sign}${currency.symbol}${(abs / 1000000).toFixed(1)}M`;
    if (abs >= 1000) return `${sign}${currency.symbol}${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}${currency.symbol}${Math.round(abs)}`;
}

export function getCurrencySymbol(currencyCode = 'INR') {
  return (CURRENCIES[currencyCode] || CURRENCIES.INR).symbol;
}

export const CATEGORIES = [
  { id: 'Food', label: 'Food & Dining', icon: 'restaurant', color: '#F97316', bg: '#FFF7ED' },
  { id: 'Groceries', label: 'Groceries', icon: 'cart', color: '#10B981', bg: '#ECFDF5' },
  { id: 'Transport', label: 'Transport', icon: 'car', color: '#3B82F6', bg: '#EFF6FF' },
  { id: 'Bills', label: 'Bills & Rent', icon: 'receipt', color: '#6366F1', bg: '#EEF2FF' },
  { id: 'Shopping', label: 'Shopping', icon: 'bag-handle', color: '#EC4899', bg: '#FDF2F8' },
  { id: 'Entertainment', label: 'Entertainment', icon: 'film', color: '#8B5CF6', bg: '#F5F3FF' },
  { id: 'Subscriptions', label: 'Subscriptions', icon: 'repeat', color: '#0EA5E9', bg: '#E0F2FE' },
  { id: 'Health', label: 'Health', icon: 'medkit', color: '#2A9D8F', bg: '#E3F5F1' },
  { id: 'Education', label: 'Education', icon: 'school', color: '#0EA5E9', bg: '#F0F9FF' },
  { id: 'Salary', label: 'Salary', icon: 'cash', color: '#059669', bg: '#ECFDF5' },
  { id: 'Freelance', label: 'Freelance', icon: 'laptop', color: '#0D9488', bg: '#F0FDFA' },
  { id: 'Investment', label: 'Investment', icon: 'trending-up', color: '#F59E0B', bg: '#FFFBEB' },
  { id: 'Other', label: 'Other', icon: 'ellipse', color: '#64748B', bg: '#F1F5F9' },
];

export const EXPENSE_CATEGORIES = CATEGORIES.filter(
  (c) => !['Salary', 'Freelance'].includes(c.id)
);

export const INCOME_CATEGORIES = CATEGORIES.filter((c) =>
  ['Salary', 'Freelance', 'Investment', 'Other'].includes(c.id)
);

export function getCategoryMeta(categoryId) {
  return CATEGORIES.find((c) => c.id.toLowerCase() === String(categoryId || '').toLowerCase()) || CATEGORIES[CATEGORIES.length - 1];
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  try {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return String(isoDate);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return String(isoDate);
  }
}

export function todayISO() {
  return new Date().toISOString().split('T')[0];
}

export function daysAgoISO(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
}

export function makeId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export const PAY_FREQUENCIES = ['Monthly', 'Bi-weekly', 'Weekly', 'One-time'];

export const FINANCIAL_GOALS_LIST = [
  'Build savings',
  'Reduce unnecessary spending',
  'Manage monthly expenses',
  'Reduce debt',
  'Save for a major purchase',
  'Improve financial wellness',
];

export const FINANCIAL_CHALLENGES_LIST = [
  'Difficulty saving money',
  'Spending more than planned',
  'Not knowing how to allocate paycheck',
  'Difficulty managing expenses',
  'No clear financial plan',
];
