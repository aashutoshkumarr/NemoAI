// Nemo AI — Calm, Trustworthy, Warm Fintech Design System
// Background: warm off-white / cream | Primary: deep teal / ocean blue | Secondary: soft mint

export const COLORS = {
  // Brand — Deep Teal / Ocean Blue
  navy: '#0F4C5C',       // primary deep teal (kept key name `navy` for smooth component compatibility)
  tealDeep: '#0B3945',
  navyLight: '#1B6B7A',
  navyMuted: '#3B6E7C',

  // Secondary — Soft Mint & Muted Green
  teal: '#2A9D8F',
  tealDark: '#1E7A6F',
  tealSoft: '#E3F5F1',
  mint: '#D1F0E7',

  // Warm Accent (used sparingly for Nemo mascot energy / high-attention actions)
  coral: '#E07A5F',
  coralDark: '#C96146',
  coralSoft: '#FDEEE9',

  gold: '#D99B26',
  goldSoft: '#FDF5E2',

  // Semantic
  income: '#1D8F6E',
  incomeSoft: '#E3F5EE',
  expense: '#C9544D',
  expenseSoft: '#FCECEB',
  warning: '#C98A21',
  warningSoft: '#FDF4E1',
  info: '#2C6E91',
  infoSoft: '#E8F2F7',

  // Warm Cream Surfaces & Editorial Text
  bg: '#FBF9F4',
  bgWarm: '#F5F1E8',
  card: '#FFFFFF',
  cardMuted: '#F6F3EC',
  border: '#E9E4D8',
  borderStrong: '#D5CEBF',
  text: '#132A2E',
  textSecondary: '#4B6368',
  textMuted: '#7E9195',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(11, 57, 69, 0.52)',
};

export const GRADIENTS = {
  navy: ['#0F4C5C', '#186475'],
  navyTeal: ['#0B3945', '#1E7A6F'],
  coral: ['#E07A5F', '#D06247'],
  teal: ['#2A9D8F', '#1E7A6F'],
  splash: ['#0B3945', '#0F4C5C', '#1B6B7A'],
  cream: ['#FBF9F4', '#F3EFE4'],
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0F4C5C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F4C5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0B3945',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
  coral: {
    shadowColor: '#E07A5F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
};

export const RADIUS = {
  sm: 10,
  md: 15,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};
